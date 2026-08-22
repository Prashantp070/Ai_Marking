"""Plagiarism detection service for evaluating peer-to-peer similarity and pattern copying."""
import logging
import re
from datetime import datetime
from typing import Any, Dict, List
from beanie import Document
from bson import ObjectId

from ..models.evaluation import EvaluationResult
from ..models.plagiarism_report import PlagiarismReport
from ..services.ai_evaluation_service import calculate_semantic_similarity

logger = logging.getLogger(__name__)


def calculate_ngram_overlap(text1: str, text2: str, n: int = 3) -> float:
    """Calculate token n-gram overlap (default 3-grams) to detect verbatim copied phrases."""
    if not text1 or not text2:
        return 0.0
    
    words1 = [w.lower() for w in re.findall(r"\w+", text1)]
    words2 = [w.lower() for w in re.findall(r"\w+", text2)]
    
    if len(words1) < n or len(words2) < n:
        return 0.0
        
    ngrams1 = set(tuple(words1[i : i + n]) for i in range(len(words1) - n + 1))
    ngrams2 = set(tuple(words2[i : i + n]) for i in range(len(words2) - n + 1))
    
    if not ngrams1 or not ngrams2:
        return 0.0
        
    overlap = ngrams1 & ngrams2
    return round(len(overlap) / max(len(ngrams1), len(ngrams2)), 4)


class PlagiarismDetectionService:
    """Service to run peer plagiarism checks and generate reports."""

    @staticmethod
    async def build_report(evaluation_id: str, student_id: str, exam_id: str) -> Dict[str, Any]:
        """
        Compares a student's evaluation against all other student evaluations for the same exam.
        Calculates semantic and n-gram similarity, flags copycats, and saves a PlagiarismReport document.
        """
        # 1. Fetch source evaluation
        evaluation = await EvaluationResult.get(evaluation_id)
        if not evaluation:
            raise ValueError(f"EvaluationResult {evaluation_id} not found.")

        # 2. Fetch peer evaluations for the same exam
        peer_evals = await EvaluationResult.find(
            {"paper_id": evaluation.paper_id, "_id": {"$ne": ObjectId(evaluation_id)}}
        ).to_list()

        exclude_quotes = True
        min_words = 0
        try:
            from ..models.system_config import SystemConfig
            SystemConfig.get_settings()
            config = await SystemConfig.find_one()
            if config:
                exclude_quotes = getattr(config, "plagiarism_exclude_quotes", True)
                min_words = getattr(config, "plagiarism_min_words", 10)
        except Exception:
            pass

        def preprocess_plag(text: str) -> str:
            if not text:
                return ""
            if exclude_quotes:
                text = re.sub(r'"[^"]*"', '', text)
                text = re.sub(r"\'[^\']*\'", '', text)
            words = re.findall(r"\w+", text)
            if len(words) < min_words:
                return ""
            return text

        peer_matches = []
        overall_similarity = 0.0
        is_flagged = False

        # 3. Perform pairwise comparison
        for peer in peer_evals:
            # We compare answers question-by-question
            question_similarities = []
            question_ngram_overlaps = []
            
            common_keys = set(evaluation.answers.keys()) & set(peer.answers.keys())
            if not common_keys:
                continue

            for q_id in common_keys:
                ans1 = preprocess_plag(evaluation.answers.get(q_id, ""))
                ans2 = preprocess_plag(peer.answers.get(q_id, ""))
                
                if not ans1.strip() or not ans2.strip():
                    continue
                
                # Semantic similarity
                sem_sim = calculate_semantic_similarity(ans1, ans2)
                # Structure/Phrase copying
                gram_sim = calculate_ngram_overlap(ans1, ans2, n=3)
                
                question_similarities.append(sem_sim)
                question_ngram_overlaps.append(gram_sim)

            if not question_similarities:
                continue

            avg_semantic = sum(question_similarities) / len(question_similarities)
            avg_ngram = sum(question_ngram_overlaps) / len(question_ngram_overlaps)

            # Combined score (70% semantic, 30% structural copying)
            combined_match = 0.70 * avg_semantic + 0.30 * avg_ngram
            combined_match = max(0.0, min(1.0, combined_match))

            # Determine severity
            if combined_match >= 0.85:
                severity = "high"
            elif combined_match >= 0.50:
                severity = "medium"
            else:
                severity = "low"

            peer_matches.append({
                "peer_evaluation_id": str(peer.id),
                "student_name": peer.student_name,
                "student_roll": getattr(peer, "student_roll", None),
                "similarity_score": round(combined_match, 4),
                "severity": severity,
                "flagged": combined_match >= 0.85
            })

            if combined_match > overall_similarity:
                overall_similarity = combined_match

        # 4. Check if flagged
        is_flagged = overall_similarity >= 0.85
        severity_level = "low"
        if overall_similarity >= 0.85:
            severity_level = "high"
        elif overall_similarity >= 0.50:
            severity_level = "medium"

        # 5. Create / Update PlagiarismReport record in MongoDB
        # Check if report already exists
        report = await PlagiarismReport.find_one({"evaluation_id": evaluation_id})
        if report:
            report.overall_similarity = round(overall_similarity, 4)
            report.is_flagged = is_flagged
            report.peer_matches = sorted(peer_matches, key=lambda x: x["similarity_score"], reverse=True)
            report.created_at = datetime.utcnow()
            await report.save()
        else:
            report = PlagiarismReport(
                evaluation_id=evaluation_id,
                student_id=student_id,
                exam_id=exam_id,
                overall_similarity=round(overall_similarity, 4),
                is_flagged=is_flagged,
                peer_matches=sorted(peer_matches, key=lambda x: x["similarity_score"], reverse=True),
                web_matches=[]
            )
            await report.insert()

        return {
            "id": str(report.id),
            "evaluation_id": evaluation_id,
            "overall_similarity": round(overall_similarity, 4),
            "severity_level": severity_level,
            "is_flagged": is_flagged,
            "peer_matches": report.peer_matches
        }

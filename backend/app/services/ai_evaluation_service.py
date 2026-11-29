"""AI Evaluation Service incorporating Sentence-Transformers and Gemini 2.5 Flash."""
import json
import logging
import re
from typing import Any, Dict, List, Tuple
from ..config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Global SentenceTransformer model caching
_model_cache = None
_has_model = False
_model_load_error = None


def _load_sentence_transformer() -> Tuple[bool, Any]:
    """Lazy load the sentence-transformers model."""
    global _model_cache, _has_model, _model_load_error
    if _model_cache is not None or _has_model:
        return _has_model, _model_cache

    try:
        from sentence_transformers import SentenceTransformer
        logger.info("Loading sentence-transformers model paraphrase-MiniLM-L6-v2...")
        _model_cache = SentenceTransformer("paraphrase-MiniLM-L6-v2")
        _has_model = True
        return True, _model_cache
    except Exception as e:
        _model_load_error = e
        logger.warning(f"Sentence-transformers loading failed: {e}. Falling back to keyword heuristics.")
        return False, None


def calculate_keyword_similarity(student_answer: str, reference_answer: str) -> float:
    """Calculate token overlap between student answer and reference answer."""
    if not student_answer or not reference_answer:
        return 0.0

    s_tokens = set(re.findall(r"\w+", student_answer.lower()))
    r_tokens = set(re.findall(r"\w+", reference_answer.lower()))

    if not r_tokens:
        return 0.0

    overlap = s_tokens & r_tokens
    return round(len(overlap) / len(r_tokens), 4)


def calculate_semantic_similarity(student_answer: str, reference_answer: str) -> float:
    """Calculate semantic similarity using sentence-transformers cosine similarity."""
    has_model, model = _load_sentence_transformer()
    if not has_model or model is None:
        return calculate_keyword_similarity(student_answer, reference_answer)

    try:
        from sentence_transformers import util
        emb1 = model.encode(student_answer, convert_to_tensor=True)
        emb2 = model.encode(reference_answer, convert_to_tensor=True)
        cos_sim = util.cos_sim(emb1, emb2)
        return float(cos_sim[0][0])
    except Exception as e:
        logger.error(f"Semantic similarity calculation failed: {e}")
        return calculate_keyword_similarity(student_answer, reference_answer)


def calculate_grade(percentage: float) -> str:
    """Assign letter grade based on percentage (0-100)."""
    if percentage >= 85.0:
        return "A"
    elif percentage >= 70.0:
        return "B"
    elif percentage >= 55.0:
        return "C"
    elif percentage >= 40.0:
        return "D"
    else:
        return "F"


class AIEvaluationService:
    """Service to handle student answer evaluations."""

    @staticmethod
    async def evaluate_answer(
        student_answer: str,
        reference_answer: str,
        max_marks: float,
        grading_mode: str = "medium",
        reference_notes_text: str = None,
        acceptable_variations: List[str] = None,
        question_text: str = "",
    ) -> Tuple[float, float, str, List[str], Dict[str, Any]]:
        """
        Evaluate a single student answer against a reference answer.

        Returns:
            Tuple: (hybrid_score, marks_obtained, feedback_text, suggestions_list, metadata)
        """
        student_answer = student_answer.strip() if student_answer else ""
        reference_answer = reference_answer.strip() if reference_answer else ""

        if not student_answer or not reference_answer:
            return (
                0.0,
                0.0,
                "No answer was provided or empty response.",
                ["Please attempt the question."],
                {"keyword_similarity": 0.0, "semantic_similarity": 0.0, "hybrid_score": 0.0, "confidence_level": "low", "flagged_for_review": True}
            )

        # 1. Calculate similarity metrics
        # For reference answer:
        ref_keyword_sim = calculate_keyword_similarity(student_answer, reference_answer)
        ref_semantic_sim = calculate_semantic_similarity(student_answer, reference_answer)
        
        best_keyword_sim = ref_keyword_sim
        best_semantic_sim = ref_semantic_sim
        
        if acceptable_variations:
            for variation in acceptable_variations:
                if variation and variation.strip():
                    v_key = calculate_keyword_similarity(student_answer, variation.strip())
                    v_sem = calculate_semantic_similarity(student_answer, variation.strip())
                    best_keyword_sim = max(best_keyword_sim, v_key)
                    best_semantic_sim = max(best_semantic_sim, v_sem)
                    
        keyword_sim = best_keyword_sim
        semantic_sim = best_semantic_sim

        # 2. Hybrid evaluation (40% keyword, 60% semantic)
        hybrid_score = 0.40 * keyword_sim + 0.60 * semantic_sim
        hybrid_score = max(0.0, min(1.0, hybrid_score))

        # 3. Marks calculation logic by grading mode
        mode = grading_mode.lower()
        marks_obtained = 0.0

        if mode == "strict":
            threshold = 0.90
            if hybrid_score >= threshold:
                marks_obtained = float(max_marks)
            else:
                marks_obtained = 0.0
        elif mode == "lenient":
            threshold = 0.60
            if hybrid_score >= threshold:
                marks_obtained = float(max_marks)
            elif hybrid_score >= 0.20:
                # Scaled partial credit (max 50% marks)
                scaled = (hybrid_score - 0.20) / (threshold - 0.20)
                marks_obtained = round(scaled * max_marks * 0.50, 2)
            else:
                marks_obtained = 0.0
        else:  # MEDIUM
            threshold = 0.75
            if hybrid_score >= threshold:
                marks_obtained = float(max_marks)
            elif hybrid_score >= 0.20:
                # Scaled partial credit (max 70% marks)
                scaled = (hybrid_score - 0.20) / (threshold - 0.20)
                marks_obtained = round(scaled * max_marks * 0.70, 2)
            else:
                marks_obtained = 0.0

        marks_obtained = max(0.0, min(float(max_marks), marks_obtained))

        # 4. Conceptual AI Grading & Feedback (rewards correct answers even with different wording)
        feedback = ""
        suggestions = []
        provider_used = "local_fallback"
        ai_graded = False

        try:
            from .ai_provider_service import AIProviderService
            ai_score, ai_fb, ai_sug, ai_provider = await AIProviderService.grade_and_feedback_with_ai(
                question_text=question_text,
                student_answer=student_answer,
                reference_answer=reference_answer,
                max_marks=max_marks,
                mode=mode,
                reference_notes_text=reference_notes_text,
                acceptable_variations=acceptable_variations,
            )
            if ai_score is not None:
                marks_obtained = ai_score
                feedback = ai_fb or ""
                suggestions = ai_sug or []
                provider_used = ai_provider or "gemini"
                ai_graded = True
                if max_marks > 0:
                    hybrid_score = max(hybrid_score, min(1.0, marks_obtained / float(max_marks)))
        except Exception as e:
            logger.error(f"Error calling AI conceptual grader: {e}")

        if not ai_graded:
            try:
                from .ai_provider_service import AIProviderService
                fb, sug, provider = await AIProviderService.generate_feedback_with_fallback(
                    student_answer=student_answer,
                    reference_answer=reference_answer,
                    max_marks=max_marks,
                    marks_obtained=marks_obtained,
                    mode=mode,
                    reference_notes_text=reference_notes_text,
                    acceptable_variations=acceptable_variations
                )
                if fb:
                    feedback = fb
                    suggestions = sug or []
                    provider_used = provider
            except Exception as e:
                logger.error(f"Error calling AIProviderService: {e}")

        # Fallback if AI providers failed, timed out, or are not configured
        if not feedback:
            provider_used = "local_fallback"
            if marks_obtained == max_marks:
                feedback = f"Excellent! The response matches the reference answer and receives full marks under {mode} grading mode."
                suggestions = ["Continue maintaining this level of depth and accuracy in your answers."]
            elif marks_obtained > 0:
                feedback = f"AI feedback temporarily unavailable — scored using similarity analysis (awarded partial credit {marks_obtained}/{max_marks})."
                suggestions = ["Elaborate on the key concepts mentioned in the reference answer."]
            else:
                feedback = "AI feedback temporarily unavailable — scored using similarity analysis (insufficient matching for credit)."
                suggestions = ["Review the core definitions and concepts.", "Consult the reference answer for the exact structure and details required."]

        # Compute confidence level: high (>90% similarity), medium (60-90%), low (<60%)
        if hybrid_score > 0.90:
            confidence_level = "high"
        elif hybrid_score >= 0.60:
            confidence_level = "medium"
        else:
            confidence_level = "low"

        flagged_for_review = (confidence_level == "low")

        metadata = {
            "keyword_similarity": round(keyword_sim, 4),
            "semantic_similarity": round(semantic_sim, 4),
            "hybrid_score": round(hybrid_score, 4),
            "grading_mode": mode,
            "threshold": threshold,
            "ai_provider": provider_used,
            "confidence_level": confidence_level,
            "flagged_for_review": flagged_for_review
        }

        return hybrid_score, marks_obtained, feedback, suggestions, metadata

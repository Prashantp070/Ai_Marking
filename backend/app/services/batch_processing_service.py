"""Batch processing service running as Celery tasks."""
import asyncio
import logging
import os
from datetime import datetime
from pathlib import Path
from typing import Any, List, Dict

from ..core.celery_app import celery
from ..database import init_db
from ..models.batch import Batch
from ..models.evaluation import EvaluationResult
from ..models.question_paper import Question, QuestionPaper
from ..utils.file_utils import get_student_name_from_filename
from ..services.file_processing_service import FileProcessingService
from ..services.ai_evaluation_service import AIEvaluationService, calculate_grade
from ..services.student_answer_parser import extract_student_answers

logger = logging.getLogger(__name__)


def run_async(coro):
    """Run an async coroutine synchronously, handling running loop context if needed."""
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    if loop.is_running():
        # Running inside another loop (e.g. tests or custom server)
        import nest_asyncio
        nest_asyncio.apply()
        return loop.run_until_complete(coro)
    else:
        return loop.run_until_complete(coro)


@celery.task(name="app.services.batch_processing_service.process_answer_sheet_batch_task", bind=True, max_retries=3)
def process_answer_sheet_batch_task(self, batch_id: str, files_data: List[Dict[str, str]], exam_id: str, grading_level: str):
    """Celery task to run async batch processing pipeline."""
    logger.info(f"Starting Celery batch task: batch_id={batch_id}, exam_id={exam_id}, files_count={len(files_data)}")
    try:
        run_async(_process_batch_async(batch_id, files_data, exam_id, grading_level))
    except Exception as e:
        logger.error(f"Error processing batch {batch_id}: {e}")
        # Update batch database status to failed
        run_async(_mark_batch_failed(batch_id, str(e)))
        raise self.retry(exc=e, countdown=10)


async def _mark_batch_failed(batch_id: str, error_msg: str):
    """Mark batch status as failed in database."""
    await init_db()
    batch = await Batch.get(batch_id)
    if batch:
        batch.status = "failed"
        batch.current_step = "failed"
        batch.error_message = error_msg
        batch.updated_at = datetime.utcnow()
        await batch.save()


async def _process_batch_async(batch_id: str, files_data: List[Dict[str, str]], exam_id: str, grading_level: str):
    """Internal async processing implementation for the batch task."""
    await init_db()

    batch = await Batch.get(batch_id)
    if not batch:
        logger.error(f"Batch record {batch_id} not found.")
        return

    batch.status = "processing"
    batch.current_step = "ocr"
    batch.in_progress_count = len(files_data)
    await batch.save()

    paper = await QuestionPaper.get(exam_id)
    if not paper:
        raise ValueError(f"Exam paper {exam_id} not found.")

    questions = await Question.find(Question.paper_id == paper.id).to_list()
    if not questions:
        raise ValueError(f"No questions found for exam paper {exam_id}.")

    evaluations_created = []

    for file_info in files_data:
        local_path = file_info["local_path"]
        filename = file_info["filename"]
        student_name = file_info.get("student_name") or get_student_name_from_filename(filename)
        student_roll = file_info.get("student_roll")

        try:
            # 1. OCR / Text Extraction
            logger.info(f"Extracting text from {filename}...")
            extracted_text = ""
            ext = Path(local_path).suffix.lower()
            if ext == ".pdf":
                extracted_text = FileProcessingService.extract_text_from_pdf(local_path)
            elif ext in {".jpg", ".jpeg", ".png", ".webp"}:
                extracted_text = await FileProcessingService.extract_text_from_image(local_path)

            if not extracted_text.strip():
                raise ValueError("Extracted text is empty or file could not be read.")

            # 2. Evaluation & Grading
            logger.info(f"Evaluating student {student_name}...")
            parsed_answers = extract_student_answers(extracted_text)
            similarity_scores = {}
            marks_obtained = {}
            question_feedbacks = {}
            total_obtained = 0.0
            total_possible = sum(q.marks for q in questions)
            filtered_answers = {}
            
            flagged = False
            confidence_levels = []

            for idx, q in enumerate(questions):
                q_idx_str = str(idx + 1)
                # Fallback to empty if student did not answer this specific question index
                s_ans = parsed_answers.get(q_idx_str, "")

                sim, q_mark, feedback, suggestions, metadata = await AIEvaluationService.evaluate_answer(
                    s_ans,
                    q.reference_answer or "",
                    q.marks,
                    grading_mode=grading_level,
                    reference_notes_text=getattr(q, "reference_notes_text", None),
                    acceptable_variations=getattr(q, "acceptable_variations", None),
                )

                q_id_str = str(q.id)
                similarity_scores[q_id_str] = sim
                marks_obtained[q_id_str] = q_mark
                question_feedbacks[q_id_str] = f"Feedback: {feedback}\nSuggestions: {', '.join(suggestions)}"
                total_obtained += q_mark
                filtered_answers[q_id_str] = s_ans

                q_conf = metadata.get("confidence_level", "high")
                confidence_levels.append(q_conf)
                if metadata.get("flagged_for_review", False):
                    flagged = True

            percentage = (total_obtained / total_possible * 100.0) if total_possible > 0 else 0.0
            grade = calculate_grade(percentage)

            if "low" in confidence_levels:
                overall_confidence = "low"
            elif "medium" in confidence_levels:
                overall_confidence = "medium"
            else:
                overall_confidence = "high"

            # Store the evaluation result document
            evaluation = EvaluationResult(
                student_name=student_name,
                student_roll=student_roll,
                paper_id=paper.id,
                exam_id=str(paper.id),
                answers=filtered_answers,
                similarity_scores=similarity_scores,
                marks=marks_obtained,
                obtained_marks=total_obtained,
                total_marks=total_possible,
                percentage=percentage,
                grade=grade,
                plagiarism_score=0.0,
                flagged_for_review=flagged,
                status="completed",
                question_feedbacks=question_feedbacks,
                confidence_level=overall_confidence
            )
            await evaluation.insert()
            evaluations_created.append(evaluation)

            batch.processed_count += 1
            batch.in_progress_count -= 1
            await batch.save()

        except Exception as e:
            logger.error(f"Error processing sheet {filename}: {e}")
            batch.failed_count += 1
            batch.in_progress_count -= 1
            await batch.save()

    # 3. Plagiarism Check (Peer-to-Peer comparison)
    if evaluations_created:
        batch.current_step = "plagiarism"
        await batch.save()

        from app.services.plagiarism_detection_service import PlagiarismDetectionService
        for eval_res in evaluations_created:
            try:
                report = await PlagiarismDetectionService.build_report(
                    evaluation_id=str(eval_res.id),
                    student_id=eval_res.student_roll or "unknown",
                    exam_id=str(paper.id)
                )
                eval_res.plagiarism_score = report.get("overall_similarity", 0.0)
                eval_res.flagged_for_review = report.get("is_flagged", False)
                await eval_res.save()
            except Exception as pe:
                logger.error(f"Plagiarism check failed for evaluation {eval_res.id}: {pe}")

    # Mark batch completed
    batch.status = "completed"
    batch.current_step = "completed"
    batch.updated_at = datetime.utcnow()
    await batch.save()
    logger.info(f"Celery batch task completed: batch_id={batch_id}")

    # Cleanup temporary local files
    for file_info in files_data:
        local_path = file_info["local_path"]
        if os.path.exists(local_path):
            try:
                os.remove(local_path)
            except Exception as err:
                logger.warning(f"Could not clean up temp file {local_path}: {err}")

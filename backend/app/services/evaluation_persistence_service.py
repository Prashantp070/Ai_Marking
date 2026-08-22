"""Service for persisting evaluation results and plagiarism reports with MongoDB transaction support."""
import logging
from typing import Optional
from beanie import Document
from ..database import client
from ..models.evaluation import EvaluationResult
from ..models.plagiarism_report import PlagiarismReport
from ..models.batch import Batch

logger = logging.getLogger(__name__)


class EvaluationPersistenceService:
    """Handles saving of evaluations and plagiarism reports, utilizing transactions if supported."""

    @staticmethod
    async def save_evaluation_with_report(
        evaluation: EvaluationResult,
        report: Optional[PlagiarismReport] = None,
        batch_id: Optional[str] = None
    ) -> None:
        """
        Saves evaluation result and optional plagiarism report to MongoDB.
        Uses a session transaction if MongoDB is running a replica set,
        and falls back to individual saves if transactions are unsupported.
        """
        # 1. Try with MongoDB Transaction Session
        if client is not None:
            try:
                async with await client.start_session() as session:
                    async with session.start_transaction():
                        await evaluation.insert(session=session)
                        
                        if report:
                            # Link the newly generated evaluation ID to the report
                            report.evaluation_id = str(evaluation.id)
                            await report.insert(session=session)
                            
                            # Link the report metrics back to evaluation
                            evaluation.plagiarism_score = report.overall_similarity
                            evaluation.flagged_for_review = report.is_flagged
                            await evaluation.save(session=session)

                        if batch_id:
                            batch = await Batch.get(batch_id, session=session)
                            if batch:
                                batch.processed_count += 1
                                if batch.in_progress_count > 0:
                                    batch.in_progress_count -= 1
                                await batch.save(session=session)
                
                logger.info(f"Evaluation {evaluation.id} and report successfully saved in transaction.")
                return
            except Exception as e:
                logger.warning(f"Transaction failed or not supported by MongoDB server ({e}). Falling back to standalone writes.")

        # 2. Fallback to normal writes if transaction failed/unsupported
        await evaluation.insert()
        
        if report:
            report.evaluation_id = str(evaluation.id)
            await report.insert()
            
            evaluation.plagiarism_score = report.overall_similarity
            evaluation.flagged_for_review = report.is_flagged
            await evaluation.save()

        if batch_id:
            batch = await Batch.get(batch_id)
            if batch:
                batch.processed_count += 1
                if batch.in_progress_count > 0:
                    batch.in_progress_count -= 1
                await batch.save()

        logger.info(f"Evaluation {evaluation.id} and report saved successfully (fallback non-transactional).")

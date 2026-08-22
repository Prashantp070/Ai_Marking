"""Service for evaluating student answers using semantic similarity and grading modes."""
import logging
from typing import Any

logger = logging.getLogger(__name__)

model = None
HAS_MODEL = False
MODEL_LOAD_ERROR: Exception | None = None


def _load_model_if_available() -> tuple[bool, Any | None]:
    """Load the sentence-transformers model lazily when scoring is requested."""
    global model, HAS_MODEL, MODEL_LOAD_ERROR
    if model is not None or HAS_MODEL:
        return HAS_MODEL, model

    try:
        from sentence_transformers import SentenceTransformer
    except Exception as exc:  # pragma: no cover - environment dependent
        MODEL_LOAD_ERROR = exc
        logger.warning("sentence-transformers is not installed or could not be imported. Similarity evaluation will fall back to heuristics.")
        return False, None

    try:
        logger.info("Loading sentence-transformers model...")
        model = SentenceTransformer("paraphrase-MiniLM-L6-v2")
        HAS_MODEL = True
        return True, model
    except Exception as exc:  # pragma: no cover - environment dependent
        MODEL_LOAD_ERROR = exc
        logger.warning("sentence-transformers model could not be loaded. Similarity evaluation will fall back to heuristics.")
        return False, None


def _fallback_similarity(student_answer: str, reference_answer: str) -> float:
    """Return a simple keyword-based similarity proxy when the model is unavailable."""
    if not student_answer or not reference_answer:
        return 0.0
    student_tokens = set(student_answer.lower().split())
    reference_tokens = set(reference_answer.lower().split())
    if not reference_tokens:
        return 0.0
    overlap = student_tokens & reference_tokens
    return round(len(overlap) / max(1, len(reference_tokens)), 2)


def evaluate_answer(
    student_answer: str,
    reference_answer: str,
    max_marks: float,
    grading_mode: str = "medium",
) -> tuple[float, float, str, dict[str, Any]]:
    """Evaluate an answer using semantic similarity and a grading mode.

    Returns a tuple of (similarity_score, marks_obtained, feedback, metadata).
    """
    if not student_answer or not reference_answer:
        return 0.0, 0.0, "No answer provided.", {"allow_partial_credit": False, "grading_mode": grading_mode}

    has_model, active_model = _load_model_if_available()
    if has_model and active_model is not None:
        try:
            from sentence_transformers import util

            embeddings1 = active_model.encode(student_answer, convert_to_tensor=True)
            embeddings2 = active_model.encode(reference_answer, convert_to_tensor=True)
            cosine_scores = util.cos_sim(embeddings1, embeddings2)
            similarity = float(cosine_scores[0][0])
        except Exception as exc:  # pragma: no cover - environment dependent
            logger.warning("Sentence-transformers scoring failed, falling back to heuristics: %s", exc)
            similarity = _fallback_similarity(student_answer, reference_answer)
    else:
        similarity = _fallback_similarity(student_answer, reference_answer)

    similarity = max(0.0, min(1.0, similarity))

    mode_config = {
        "strict": {"threshold": 0.90, "allow_partial_credit": False},
        "medium": {"threshold": 0.75, "allow_partial_credit": True},
        "lenient": {"threshold": 0.60, "allow_partial_credit": True},
    }
    config = mode_config.get(grading_mode.lower(), mode_config["medium"])

    if similarity < 0.2:
        marks = 0.0
        feedback = "The answer does not match the expected response."
    elif similarity >= config["threshold"]:
        marks = float(max_marks)
        feedback = "The answer is strongly aligned with the expected response."
    elif config["allow_partial_credit"]:
        normalized_sim = (similarity - 0.2) / (config["threshold"] - 0.2)
        marks = round(max(0.0, normalized_sim) * max_marks, 2)
        feedback = "The answer shows partial alignment and receives partial credit."
    else:
        marks = 0.0
        feedback = "The response is below the threshold for full credit in strict mode."

    metadata = {
        "grading_mode": grading_mode,
        "allow_partial_credit": config["allow_partial_credit"],
        "similarity_threshold": config["threshold"],
    }
    return similarity, marks, feedback, metadata

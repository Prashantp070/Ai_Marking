from app.services.evaluation_service import evaluate_answer


def test_strict_mode_rejects_partial_credit():
    similarity, marks, feedback, metadata = evaluate_answer(
        "The answer is partly correct",
        "The complete answer is fully correct",
        10,
        grading_mode="strict",
    )

    assert similarity >= 0.0
    assert metadata["allow_partial_credit"] is False
    assert marks == 0.0
    assert "feedback" in feedback.lower() or feedback


def test_lenient_mode_allows_partial_credit():
    similarity, marks, feedback, metadata = evaluate_answer(
        "The answer is partly correct",
        "The complete answer is fully correct",
        10,
        grading_mode="lenient",
    )

    assert metadata["allow_partial_credit"] is True
    assert marks >= 0.0
    assert feedback

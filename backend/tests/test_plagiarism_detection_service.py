import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from bson import ObjectId
from app.services.plagiarism_detection_service import PlagiarismDetectionService, calculate_ngram_overlap


def test_calculate_ngram_overlap():
    text1 = "A process is an instance of a program in execution."
    text2 = "A process is an instance of a program in execution."
    assert calculate_ngram_overlap(text1, text2) == 1.0

    text3 = "Operating systems manage deadlocks and resources."
    text4 = "Something completely unrelated."
    assert calculate_ngram_overlap(text3, text4) == 0.0


@pytest.mark.asyncio
@patch("app.models.evaluation.EvaluationResult.get", new_callable=AsyncMock)
@patch("app.models.evaluation.EvaluationResult.find")
@patch("app.services.plagiarism_detection_service.PlagiarismReport")
async def test_build_plagiarism_report(mock_plagiarism_report_class, mock_find, mock_get):
    # Mock evaluation source
    eval_source = MagicMock()
    eval_source.id = ObjectId("65c589a19d2a0158a1e263ab")
    eval_source.paper_id = ObjectId("65c589a19d2a0158a1e263ac")
    eval_source.student_name = "Alice"
    eval_source.student_roll = "A101"
    eval_source.answers = {"q1": "A deadlock is circular waiting."}
    mock_get.return_value = eval_source

    # Mock peer evaluation
    eval_peer = MagicMock()
    eval_peer.id = ObjectId("65c589a19d2a0158a1e263ad")
    eval_peer.paper_id = ObjectId("65c589a19d2a0158a1e263ac")
    eval_peer.student_name = "Bob"
    eval_peer.student_roll = "B102"
    eval_peer.answers = {"q1": "A deadlock is circular waiting."}

    # Mock Beanie list finder
    mock_find_result = MagicMock()
    mock_find_result.to_list = AsyncMock(return_value=[eval_peer])
    mock_find.return_value = mock_find_result

    # Mock PlagiarismReport class methods
    mock_plagiarism_report_class.find_one = AsyncMock(return_value=None)
    
    # Use side_effect to mimic constructor copying kwargs
    def make_mock_report(**kwargs):
        instance = MagicMock()
        for k, v in kwargs.items():
            setattr(instance, k, v)
        instance.insert = AsyncMock()
        instance.save = AsyncMock()
        instance.id = ObjectId("65c589a19d2a0158a1e263ae")
        return instance
        
    mock_plagiarism_report_class.side_effect = make_mock_report

    report = await PlagiarismDetectionService.build_report(
        evaluation_id=str(eval_source.id),
        student_id="A101",
        exam_id=str(eval_source.paper_id)
    )
    
    assert report["overall_similarity"] > 0.85
    assert report["is_flagged"] is True
    assert report["severity_level"] == "high"
    assert len(report["peer_matches"]) == 1
    assert report["peer_matches"][0]["student_name"] == "Bob"

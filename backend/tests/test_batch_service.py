import pytest
from app.services.batch_service import BatchProcessingService


@pytest.mark.asyncio
async def test_batch_service_processes_multiple_items():
    service = BatchProcessingService()
    result = await service.process_batch([
        {
            "student_name": "Asha",
            "student_answer": "Paris is the capital.",
            "reference_answer": "Paris is the capital of France.",
            "max_marks": 10,
            "grading_mode": "medium",
        },
        {
            "student_name": "Ravi",
            "student_answer": "",
            "reference_answer": "The answer is correct.",
            "max_marks": 10,
            "grading_mode": "strict",
        },
    ])

    assert result["status"] == "completed"
    assert result["processed"] == 2
    assert len(result["results"]) == 2
    assert result["results"][0]["student_name"] == "Asha"

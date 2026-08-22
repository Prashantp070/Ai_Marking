import pytest
from app.services.evaluation_service import evaluate_answer


def test_hindi_semantic_evaluation():
    # Reference answer in Hindi (Photosynthesis definition)
    ref_ans = "प्रकाश संश्लेषण वह प्रक्रिया है जिसके द्वारा हरे पौधे सूर्य के प्रकाश का उपयोग करके भोजन बनाते हैं।"
    
    # Student answer in Hindi (slightly different phrasing but same meaning)
    student_ans = "पौधे सूर्य के प्रकाश की मदद से अपना भोजन बनाते हैं, जिसे प्रकाश संश्लेषण कहते हैं।"
    
    # Max marks
    max_marks = 10.0

    # Run evaluation
    sim, marks, match_source, reason = evaluate_answer(student_ans, ref_ans, max_marks)

    print(f"Hindi Semantic evaluation: similarity={sim}, marks={marks}, match_source={match_source}, reason={reason}")

    # Verify that similarity score is reasonably high for correct semantic meaning
    assert sim >= 0.5
    assert marks >= 5.0

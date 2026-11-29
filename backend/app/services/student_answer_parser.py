"""Service for extracting student answers from raw text."""
import json
import logging
import re
from typing import Any, Dict, List

logger = logging.getLogger(__name__)

def extract_student_answers(text: str) -> Dict[str, str]:
    """
    Extracts answers based on regex patterns like Q1, Q2, etc.
    Returns a dictionary mapping Question identifier (e.g. '1', '2') to the answer string.
    """
    answers = {}

    # Pattern looks for Q1., Q1:, Question 1, etc.
    pattern = re.compile(r'(?:^|\n)\s*(?:Q|Question)\s*\.?\s*(\d+)\s*[\.\:\-\)]*\s*', re.IGNORECASE)

    matches = list(pattern.finditer(text))

    if not matches:
        return {"1": text.strip()} if text.strip() else {}

    for i, match in enumerate(matches):
        q_num = str(int(match.group(1)))
        start_idx = match.end()
        end_idx = matches[i + 1].start() if i + 1 < len(matches) else len(text)

        answer_text = text[start_idx:end_idx].strip()
        # Strip trailing SECTION headers if present
        answer_text = re.sub(r'\n\s*SECTION\s+[A-Z0-9]+\s*$', '', answer_text, flags=re.IGNORECASE).strip()
        if q_num in answers:
            answers[q_num] += "\n" + answer_text
        else:
            answers[q_num] = answer_text

    return answers


def _split_subparts(answer_text: str) -> list[str]:
    """Split an answer block into subparts: (a)/(b) or 1./2. if multiple subparts exist."""
    # 1. Try lettered subparts: (a) ... (b) ...
    sub_pattern = re.compile(r'(?:^|\n)\s*\(([a-z])\)\s+', re.IGNORECASE)
    matches = list(sub_pattern.finditer(answer_text))
    if len(matches) >= 2 and matches[0].group(1).lower() == 'a':
        parts = []
        for i, m in enumerate(matches):
            start = m.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(answer_text)
            parts.append(answer_text[start:end].strip())
        return parts

    # 2. Try numbered subparts: 1. ... 2. ... (or 1) ... 2) ...)
    num_pattern = re.compile(r'(?:^|\n)\s*(\d+)\s*[\.\)]\s*')
    num_matches = list(num_pattern.finditer(answer_text))
    if len(num_matches) >= 2 and int(num_matches[0].group(1)) == 1:
        parts = []
        for i, m in enumerate(num_matches):
            start = m.end()
            end = num_matches[i + 1].start() if i + 1 < len(num_matches) else len(answer_text)
            parts.append(answer_text[start:end].strip())
        return parts

    return [answer_text]


def map_answers_to_questions(text: str, total_questions: int) -> Dict[str, str]:
    """Map extracted student answers to 1-based question indices, expanding subparts when needed."""
    raw = extract_student_answers(text)
    if total_questions <= len(raw):
        return raw

    ordered_keys = sorted(raw.keys(), key=lambda k: int(k))
    expanded: list[str] = []
    for k in ordered_keys:
        expanded.extend(_split_subparts(raw[k]))

    if len(expanded) > len(raw):
        return {str(i + 1): ans for i, ans in enumerate(expanded)}
    return raw


async def map_answers_to_questions_smart(text: str, questions: List[Any]) -> Dict[str, str]:
    """
    Use Gemini REST to accurately align student answer sheet text with the question paper's
    question list (handling grouped sections like Q1 -> 1., 2., out-of-order answers, or
    skipped questions). Falls back to regex-based map_answers_to_questions if AI is unavailable.
    """
    if not text or not text.strip() or not questions:
        return {}

    try:
        from .ai_provider_service import AIProviderService

        q_lines = []
        for idx, q in enumerate(questions, start=1):
            q_text = getattr(q, "question_text", "") or ""
            q_lines.append(f"{idx}. {q_text.strip()}")
        questions_block = "\n".join(q_lines)

        prompt = f"""You are an expert exam evaluator. Map each question from the Question Paper to the corresponding answer written by the student in the Student Answer Sheet OCR text.

Question Paper ({len(questions)} questions):
{questions_block}

Student Answer Sheet Text:
\"\"\"
{text.strip()}
\"\"\"

Instructions:
1. Return a JSON object with string keys "1" through "{len(questions)}".
2. Each value must be the exact answer text (including steps/calculations if any) written by the student for that specific question.
3. Note: The student sheet may group sub-questions under section headers (e.g., Q1 has 1. and 2., or (a) and (b)), or use different numbering, or skip questions. Match each question by BOTH numbering/structure and topic/content.
4. Do NOT include unrelated answers from other questions in a question's value.
5. If the student did not answer a question, set its value to "".
6. Return ONLY valid JSON (no markdown fences)."""

        content, _ = await AIProviderService._call_gemini_rest(
            prompt, response_mime_type="application/json", timeout=25
        )
        if content:
            clean = content.strip()
            if clean.startswith("```json"):
                clean = clean[7:-3].strip()
            elif clean.startswith("```"):
                clean = clean[3:-3].strip()
            parsed = json.loads(clean)
            if isinstance(parsed, dict):
                mapped = {
                    str(i): str(parsed.get(str(i), "") or "").strip()
                    for i in range(1, len(questions) + 1)
                }
                if any(mapped.values()):
                    logger.info(f"AI question-answer mapping succeeded for {len(questions)} questions.")
                    return mapped
    except Exception as e:
        logger.warning(f"AI question-answer mapping failed, falling back to regex: {e}")

    return map_answers_to_questions(text, len(questions))

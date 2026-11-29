"""Service for extracting questions from raw text using AI."""
import json
from ..config import get_settings
from typing import Dict, Any

settings = get_settings()

async def extract_questions_from_text(text: str) -> Dict[str, Any]:
    """Uses AI to extract questions and marks from the raw text."""
    prompt = f"""Extract all questions and marks from the following exam paper.
Return JSON format:

{{
"questions":[
{{"question":"...","marks":10}}
]
}}

Exam Paper Text:
{text}
"""
    
    from .ai_provider_service import AIProviderService
    content = await AIProviderService.run_prompt_with_fallback(prompt)
    
    if not content:
        raise ValueError("All AI providers failed to process the request")
        
    # Strip markdown code blocks if any
    content = content.strip()
    if content.startswith("```json"):
        content = content[7:]
    if content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
    content = content.strip()

    # Locate outermost JSON object
    start = content.find('{')
    end = content.rfind('}')
    if start != -1 and end != -1:
        content = content[start:end+1]

    try:
        return json.loads(content)
    except Exception as e:
        print(f"Failed to parse JSON: {content}")
        raise ValueError(f"Failed to parse AI response into JSON. Response: {content[:100]}...")

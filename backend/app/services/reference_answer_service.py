"""Service for generating reference answers using AI."""
from ..config import get_settings

settings = get_settings()

async def generate_reference_answer(question_text: str) -> str:
    """Uses AI to generate a reference answer for a question."""
    prompt = f"""Generate a concise exam-style reference answer for the following question suitable for full marks.

Question: {question_text}
"""
    
    from .ai_provider_service import AIProviderService
    content = await AIProviderService.run_prompt_with_fallback(prompt)
    
    if not content:
        raise ValueError("All AI providers failed to process the request")
        
    return content

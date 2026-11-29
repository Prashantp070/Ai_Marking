import re

with open('app/services/ai_provider_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Add OpenAI, Anthropic, DeepSeek to generate_feedback_with_fallback
fallback_block = """
        # 3. Anthropic (Claude)
        if getattr(settings, "ANTHROPIC_API_KEY", None):
            try:
                import anthropic
                client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
                async def _call_anthropic():
                    message = await client.messages.create(
                        model="claude-3-5-sonnet-20240620",
                        max_tokens=1024,
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return message.content[0].text
                
                content_resp = await asyncio.wait_for(_call_anthropic(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("anthropic")
                    return feedback, suggestions, "anthropic"
            except Exception as e:
                logger.warning(f"Anthropic AI request failed: {e}")

        # 4. OpenAI
        if getattr(settings, "OPENAI_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
                async def _call_openai():
                    response = await client.chat.completions.create(
                        model="gpt-4o",
                        messages=[{"role": "user", "content": prompt}],
                        response_format={ "type": "json_object" }
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_openai(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("openai")
                    return feedback, suggestions, "openai"
            except Exception as e:
                logger.warning(f"OpenAI request failed: {e}")

        # 5. DeepSeek
        if getattr(settings, "DEEPSEEK_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.DEEPSEEK_API_KEY, base_url="https://api.deepseek.com")
                async def _call_deepseek():
                    response = await client.chat.completions.create(
                        model="deepseek-chat",
                        messages=[{"role": "user", "content": prompt}],
                        response_format={ "type": "json_object" }
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_deepseek(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("deepseek")
                    return feedback, suggestions, "deepseek"
            except Exception as e:
                logger.warning(f"DeepSeek request failed: {e}")
"""

content = content.replace("        # 3. Local Heuristic Fallback", fallback_block + "\n        # 6. Local Heuristic Fallback")

prompt_fallback_block = """
        if getattr(settings, "ANTHROPIC_API_KEY", None):
            try:
                import anthropic
                client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
                async def _call_anthropic():
                    message = await client.messages.create(
                        model="claude-3-5-sonnet-20240620",
                        max_tokens=1024,
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return message.content[0].text
                
                content_resp = await asyncio.wait_for(_call_anthropic(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("anthropic")
                    return content_resp
            except Exception as e:
                pass

        if getattr(settings, "OPENAI_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
                async def _call_openai():
                    response = await client.chat.completions.create(
                        model="gpt-4o",
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_openai(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("openai")
                    return content_resp
            except Exception as e:
                pass

        if getattr(settings, "DEEPSEEK_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.DEEPSEEK_API_KEY, base_url="https://api.deepseek.com")
                async def _call_deepseek():
                    response = await client.chat.completions.create(
                        model="deepseek-chat",
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_deepseek(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("deepseek")
                    return content_resp
            except Exception as e:
                pass
"""

content = content.replace("        return None", prompt_fallback_block + "\n        return None", 1)

with open('app/services/ai_provider_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated ai_provider_service.py")

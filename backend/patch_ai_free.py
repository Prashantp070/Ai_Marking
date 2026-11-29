import re

with open('app/services/ai_provider_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

# We need to remove the previous Anthropic/OpenAI/DeepSeek blocks and replace them with OpenRouter/Cerebras

# Since we injected them previously, they are blocks between "# 3. Anthropic (Claude)" and "# 6. Local Heuristic Fallback"
start_str = "        # 3. Anthropic (Claude)"
end_str = "        # 6. Local Heuristic Fallback"

if start_str in content and end_str in content:
    start_idx = content.find(start_str)
    end_idx = content.find(end_str)
    
    fallback_block = """        # 3. OpenRouter (Free Tier)
        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENROUTER_API_KEY, base_url="https://openrouter.ai/api/v1")
                async def _call_openrouter():
                    response = await client.chat.completions.create(
                        model="meta-llama/llama-3.1-8b-instruct:free",
                        messages=[{"role": "user", "content": prompt}],
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_openrouter(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("openrouter")
                    return feedback, suggestions, "openrouter"
            except Exception as e:
                logger.warning(f"OpenRouter request failed: {e}")

        # 4. Cerebras (Free Tier)
        if getattr(settings, "CEREBRAS_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.CEREBRAS_API_KEY, base_url="https://api.cerebras.ai/v1")
                async def _call_cerebras():
                    response = await client.chat.completions.create(
                        model="llama3.1-8b",
                        messages=[{"role": "user", "content": prompt}],
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_cerebras(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("cerebras")
                    return feedback, suggestions, "cerebras"
            except Exception as e:
                logger.warning(f"Cerebras request failed: {e}")

"""
    
    content = content[:start_idx] + fallback_block + content[end_idx:]

# Now replace the prompt fallbacks
start_str2 = "        if getattr(settings, \"ANTHROPIC_API_KEY\", None):"
end_str2 = "        return None"

if start_str2 in content and end_str2 in content:
    start_idx2 = content.find(start_str2)
    end_idx2 = content.find(end_str2, start_idx2)
    
    prompt_fallback_block = """        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENROUTER_API_KEY, base_url="https://openrouter.ai/api/v1")
                async def _call_openrouter():
                    response = await client.chat.completions.create(
                        model="meta-llama/llama-3.1-8b-instruct:free",
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_openrouter(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("openrouter")
                    return content_resp
            except Exception as e:
                pass

        if getattr(settings, "CEREBRAS_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.CEREBRAS_API_KEY, base_url="https://api.cerebras.ai/v1")
                async def _call_cerebras():
                    response = await client.chat.completions.create(
                        model="llama3.1-8b",
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_cerebras(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("cerebras")
                    return content_resp
            except Exception as e:
                pass

"""
    content = content[:start_idx2] + prompt_fallback_block + content[end_idx2:]

with open('app/services/ai_provider_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated ai_provider_service.py with free tiers")

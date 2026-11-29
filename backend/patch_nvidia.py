import re

with open('app/services/ai_provider_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

# For json response logic
nvidia_json_block = """        # 4.5. NVIDIA API
        if getattr(settings, "NVIDIA_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.NVIDIA_API_KEY, base_url="https://integrate.api.nvidia.com/v1")
                async def _call_nvidia():
                    response = await client.chat.completions.create(
                        model="meta/llama-3.1-70b-instruct",
                        messages=[{"role": "user", "content": prompt}],
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_nvidia(), timeout=15.0)
                feedback, suggestions = AIProviderService._parse_json_response(content_resp)
                if feedback:
                    await AIProviderService.log_provider_call("nvidia")
                    return feedback, suggestions, "nvidia"
            except Exception as e:
                logger.warning(f"NVIDIA request failed: {e}")

"""

# For text response logic
nvidia_text_block = """        if getattr(settings, "NVIDIA_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.NVIDIA_API_KEY, base_url="https://integrate.api.nvidia.com/v1")
                async def _call_nvidia():
                    response = await client.chat.completions.create(
                        model="meta/llama-3.1-70b-instruct",
                        messages=[{"role": "user", "content": prompt}]
                    )
                    return response.choices[0].message.content
                
                content_resp = await asyncio.wait_for(_call_nvidia(), timeout=15.0)
                if content_resp:
                    await AIProviderService.log_provider_call("nvidia")
                    return content_resp
            except Exception as e:
                pass

"""

# Insert JSON block after Cerebras block
cerebras_end_json = "logger.warning(f\"Cerebras request failed: {e}\")"

if cerebras_end_json in content:
    idx = content.find(cerebras_end_json) + len(cerebras_end_json)
    # find next blank line
    idx = content.find("\n", idx) + 1
    content = content[:idx] + "\n" + nvidia_json_block + content[idx:]

# Insert Text block after Cerebras text block
cerebras_text_end = "logger.warning(f\"Cerebras request failed: {e}\")" # Wait, earlier I used `pass`
# Let's search for the exact text block
cerebras_pass = "await AIProviderService.log_provider_call(\"cerebras\")\n                    return content_resp\n            except Exception as e:\n                pass"

if cerebras_pass in content:
    idx2 = content.find(cerebras_pass) + len(cerebras_pass)
    idx2 = content.find("\n", idx2) + 1
    content = content[:idx2] + "\n" + nvidia_text_block + content[idx2:]

with open('app/services/ai_provider_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
print("Added NVIDIA API support")

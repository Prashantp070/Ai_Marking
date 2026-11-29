import json
import logging
import asyncio
from typing import Any, Dict, List, Tuple, Optional
from ..config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class AIProviderService:
    """Abstraction layer managing multiple cloud-based AI providers with automatic retry failover."""

    GEMINI_MODELS = ("gemini-3.1-flash-lite-preview", "gemini-flash-latest")

    @staticmethod
    async def _call_gemini_rest(
        prompt: str,
        response_mime_type: Optional[str] = None,
        timeout: int = 20,
    ) -> Tuple[Optional[str], Optional[str]]:
        """Invoke Gemini via REST without requiring the google-generativeai SDK."""
        api_key = getattr(settings, "GEMINI_API_KEY", None)
        if not api_key:
            return None, None

        import urllib.request

        body: Dict[str, Any] = {"contents": [{"parts": [{"text": prompt}]}]}
        if response_mime_type:
            body["generationConfig"] = {"responseMimeType": response_mime_type}
        payload = json.dumps(body).encode("utf-8")

        def _call_sync(model_name: str) -> Optional[str]:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
            req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            return "\n".join(p.get("text", "") for p in parts if p.get("text")).strip()

        loop = asyncio.get_running_loop()
        for model_name in AIProviderService.GEMINI_MODELS:
            try:
                content = await loop.run_in_executor(None, _call_sync, model_name)
                if content:
                    return content, model_name
            except Exception as e:
                logger.warning(f"Gemini REST call ({model_name}) failed: {e}")
        return None, None

    @staticmethod
    async def grade_and_feedback_with_ai(
        question_text: str,
        student_answer: str,
        reference_answer: str,
        max_marks: float,
        mode: str,
        reference_notes_text: str = None,
        acceptable_variations: List[str] = None,
    ) -> Tuple[Optional[float], Optional[str], Optional[List[str]], Optional[str]]:
        """
        Grade a student answer conceptually (not just by word/embedding similarity)
        using Gemini REST API, rewarding correct meaning even with different wording.
        Returns (score, feedback, suggestions, provider_used).
        """
        student_answer = student_answer.strip() if student_answer else ""
        reference_answer = reference_answer.strip() if reference_answer else ""
        if not student_answer or not reference_answer:
            return None, None, None, None

        api_key = getattr(settings, "GEMINI_API_KEY", None)
        if not api_key:
            return None, None, None, None

        prompt = f"""You are an expert, fair academic examiner. Grade the student's answer based on CONCEPTUAL CORRECTNESS and whether it satisfies the question — NOT on exact wording or verbatim similarity to the reference answer.

Question: "{question_text or 'N/A'}"
Reference Answer: "{reference_answer}"
Student's Answer: "{student_answer}"
Max Marks: {max_marks}
Grading Rigidity: {mode.upper()}
"""
        if reference_notes_text:
            prompt += f'Teacher Notes: "{reference_notes_text}"\n'
        if acceptable_variations:
            vars_str = ", ".join(f'"{v}"' for v in acceptable_variations if v and v.strip())
            if vars_str:
                prompt += f"Acceptable Alternative Answers: [{vars_str}]\n"

        prompt += f"""
Rules:
1. If the student's answer is factually/conceptually correct and satisfies the question using DIFFERENT words, synonyms, simpler phrasing, or valid alternative examples/equations, award FULL marks (or high marks proportional to completeness).
2. Do NOT deduct marks just because the student wrote a concise correct answer while the reference answer is long/detailed.
3. For MCQ/short-answer questions, if the student's option/key answer is correct (or if only option letter like "(b)" is given when the reference doesn't show options, evaluate fairly based on the content if present, or note if options are missing).
4. Grading mode:
   - LENIENT: Generous partial credit; award full marks if the core concept is right.
   - MEDIUM: Balanced; award full marks for correct core answer, proportional partial credit for partially complete answers.
   - STRICT: Require all key points/conditions and accurate terminology/equations for full marks.
5. Return ONLY valid JSON (no markdown fences):
{{
  "score": <number between 0 and {max_marks}>,
  "feedback": "<2-3 concise sentences explaining the grade>",
  "suggestions": ["<specific actionable suggestion>"]
}}"""

        content, model_name = await AIProviderService._call_gemini_rest(
            prompt, response_mime_type="application/json", timeout=20
        )
        if content:
            try:
                clean = content.strip()
                if clean.startswith("```json"):
                    clean = clean[7:-3].strip()
                elif clean.startswith("```"):
                    clean = clean[3:-3].strip()
                parsed = json.loads(clean)
                raw_score = parsed.get("score")
                if raw_score is not None:
                    score = round(max(0.0, min(float(max_marks), float(raw_score))), 2)
                    feedback = str(parsed.get("feedback", "")).strip()
                    suggestions = parsed.get("suggestions", [])
                    if isinstance(suggestions, str):
                        suggestions = [suggestions]
                    await AIProviderService.log_provider_call("gemini")
                    return score, feedback, suggestions, f"gemini:{model_name}"
            except Exception as e:
                logger.warning(f"AI conceptual grading parse ({model_name}) failed: {e}")

        return None, None, None, None

    @staticmethod
    async def generate_feedback_with_fallback(
        student_answer: str,
        reference_answer: str,
        max_marks: float,
        marks_obtained: float,
        mode: str,
        reference_notes_text: str = None,
        acceptable_variations: List[str] = None
    ) -> Tuple[Optional[str], Optional[List[str]], Optional[str]]:
        """
        Generates feedback and suggestions using the primary AI provider (Gemini).
        Automatically falls back to Groq on failure, rate limit, or 15s timeout.
        If both fail, returns (None, None, "local_fallback").

        Returns:
            Tuple[Optional[str], Optional[List[str]], Optional[str]]: (feedback, suggestions, provider_used)
        """
        student_answer = student_answer.strip() if student_answer else ""
        reference_answer = reference_answer.strip() if reference_answer else ""

        if not student_answer or not reference_answer:
            return "No answer was provided or empty response.", ["Please attempt the question."], "local_fallback"

        # Fast-path: skip all AI calls if no API keys are configured at all
        has_any_key = any([
            getattr(settings, "GROQ_API_KEY", None),
            getattr(settings, "GEMINI_API_KEY", None),
            getattr(settings, "OPENROUTER_API_KEY", None),
            getattr(settings, "CEREBRAS_API_KEY", None),
        ])
        if not has_any_key:
            return None, None, "local_fallback"

        # Build prompt incorporating teacher notes and acceptable variations
        prompt = f"""You are an expert academic evaluator. Evaluate the student's answer against the reference answer.
        Student's Answer: "{student_answer}"
        Reference Answer: "{reference_answer}"
"""
        if reference_notes_text:
            prompt += f'        Additional context from teacher: "{reference_notes_text}"\n'
            
        if acceptable_variations:
            vars_str = ", ".join([f'"{v}"' for v in acceptable_variations if v.strip()])
            if vars_str:
                prompt += f"        Acceptable alternative answers/methods: [{vars_str}]\n"

        prompt += f"""        Max Marks: {max_marks}
        Awarded Marks: {marks_obtained}
        Grading Mode: {mode.upper()}

        Provide structured JSON output containing:
        1. "feedback": A brief explanation (2-3 sentences) of why this grade/mark was awarded. Tailor the tone to the grading mode ({'critical/harsh' if mode == 'strict' else 'balanced/constructive' if mode == 'medium' else 'supportive/encouraging'}). Instruction: Grade the student's answer against the reference answer AND the teacher's additional context. Accept any answer that aligns with the teacher's notes or listed acceptable variations, even if it differs in wording or method from the exact reference answer.
        2. "suggestions": A list of specific actionable suggestions to improve the answer.

        Output format:
        {{
          "feedback": "...",
          "suggestions": ["...", "..."]
        }}
        """

        # 1. Primary Provider: Groq API
        if getattr(settings, "GROQ_API_KEY", None):
            try:
                logger.info("Attempting AI feedback generation via Groq API...")
                from groq import AsyncGroq
                client = AsyncGroq(api_key=settings.GROQ_API_KEY)

                async def _call_groq():
                    chat_completion = await client.chat.completions.create(
                        messages=[
                            {
                                "role": "user",
                                "content": prompt,
                            }
                        ],
                        model="openai/gpt-oss-120b",
                    )
                    return chat_completion.choices[0].message.content.strip()

                content = await asyncio.wait_for(_call_groq(), timeout=20.0)
                feedback, suggestions = AIProviderService._parse_json_response(content)
                if feedback:
                    logger.info("Groq feedback generation succeeded.")
                    await AIProviderService.log_provider_call("groq")
                    return feedback, suggestions, "groq"
            except asyncio.TimeoutError:
                logger.warning("Groq AI request timed out (20s limit).")
            except Exception as e:
                logger.warning(f"Groq AI request failed: {e}")

        # 2. Fallback Provider: Google Gemini (REST)
        if getattr(settings, "GEMINI_API_KEY", None):
            try:
                logger.info("Attempting AI feedback generation via Google Gemini...")
                content, _ = await AIProviderService._call_gemini_rest(prompt, timeout=15)
                if content:
                    feedback, suggestions = AIProviderService._parse_json_response(content)
                    if feedback:
                        logger.info("Gemini feedback generation succeeded.")
                        await AIProviderService.log_provider_call("gemini")
                        return feedback, suggestions, "gemini"
            except Exception as e:
                logger.warning(f"Gemini AI request failed: {e}. Falling back...")


        # 3. OpenRouter (Free Tier)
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

        # 4.5. NVIDIA API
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


        # 6. Local Heuristic Fallback
        logger.info("AI providers unavailable or failed. Using local heuristic fallback.")
        await AIProviderService.log_provider_call("local_fallback")

        if getattr(settings, "OPENROUTER_API_KEY", None):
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

        if getattr(settings, "NVIDIA_API_KEY", None):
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


        return None, None, "local_fallback"

    @staticmethod
    async def run_prompt_with_fallback(prompt: str) -> Optional[str]:
        """Runs a general prompt via Groq, falling back to Gemini and OpenRouter."""
        # 1. Try Groq
        if getattr(settings, "GROQ_API_KEY", None):
            try:
                from groq import AsyncGroq
                client = AsyncGroq(api_key=settings.GROQ_API_KEY)

                async def _call_groq():
                    chat_completion = await client.chat.completions.create(
                        messages=[{"role": "user", "content": prompt}],
                        model="openai/gpt-oss-120b",
                    )
                    return chat_completion.choices[0].message.content.strip()

                content = await asyncio.wait_for(_call_groq(), timeout=20.0)
                if content:
                    await AIProviderService.log_provider_call("groq")
                    return content
            except Exception as e:
                logger.warning(f"Groq prompt failed: {e}. Trying next fallback...")

        # 2. Try Gemini (REST)
        if getattr(settings, "GEMINI_API_KEY", None):
            try:
                content, _ = await AIProviderService._call_gemini_rest(prompt, timeout=20)
                if content:
                    await AIProviderService.log_provider_call("gemini")
                    return content
            except Exception as e:
                logger.warning(f"Gemini prompt failed: {e}. Trying next fallback...")

        # 3. Try OpenRouter
        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENROUTER_API_KEY, base_url="https://openrouter.ai/api/v1")
                async def _call_openrouter():
                    response = await client.chat.completions.create(
                        model="meta-llama/llama-3.1-8b-instruct:free",
                        messages=[{"role": "user", "content": prompt}],
                    )
                    return response.choices[0].message.content.strip()

                content = await asyncio.wait_for(_call_openrouter(), timeout=15.0)
                if content:
                    await AIProviderService.log_provider_call("openrouter")
                    return content
            except Exception as e:
                logger.warning(f"OpenRouter prompt failed: {e}")
                
        return None

    @staticmethod
    async def log_provider_call(provider_name: str, feature: str = "evaluation"):
        """Log provider call metrics to daily usage schema."""
        from app.models.ai_usage import AIProviderUsage
        from datetime import date
        today_str = date.today().isoformat()
        try:
            usage = await AIProviderUsage.find_one({"date": today_str})
            if not usage:
                usage = AIProviderUsage(
                    date=today_str,
                    feature_gemini={},
                    feature_groq={},
                    feature_local={}
                )
                await usage.insert()
            
            # Safe defaults
            if not hasattr(usage, "feature_gemini") or usage.feature_gemini is None:
                usage.feature_gemini = {}
            if not hasattr(usage, "feature_groq") or usage.feature_groq is None:
                usage.feature_groq = {}
            if not hasattr(usage, "feature_local") or usage.feature_local is None:
                usage.feature_local = {}

            if provider_name == "gemini":
                usage.gemini_calls += 1
                usage.feature_gemini[feature] = usage.feature_gemini.get(feature, 0) + 1
            elif provider_name == "groq":
                usage.groq_calls += 1
                usage.feature_groq[feature] = usage.feature_groq.get(feature, 0) + 1
            else:
                usage.local_calls += 1
                usage.feature_local[feature] = usage.feature_local.get(feature, 0) + 1
            await usage.save()

            # Threshold Warning Check (80% usage alert)
            gemini_limit = getattr(settings, "DAILY_GEMINI_LIMIT", 100)
            groq_limit = getattr(settings, "DAILY_GROQ_LIMIT", 50)

            if provider_name == "gemini" and usage.gemini_calls == int(gemini_limit * 0.8):
                await AIProviderService.trigger_usage_alert("Gemini", usage.gemini_calls, gemini_limit)
            elif provider_name == "groq" and usage.groq_calls == int(groq_limit * 0.8):
                await AIProviderService.trigger_usage_alert("Groq", usage.groq_calls, groq_limit)
        except Exception as e:
            logger.error(f"Failed to log provider call: {e}")

    @staticmethod
    async def trigger_usage_alert(provider_name: str, current: int, limit: int):
        """Dispatches email and in-app alerts when AI usage crosses 80%."""
        from app.services.notification_service import NotificationService
        from app.models.user import User
        message = f"AI Provider Warning: {provider_name} usage has crossed 80% of daily limit ({current}/{limit} calls)."
        try:
            admin = await User.find_one({"role": "admin"})
            admin_id = str(admin.id) if admin else "system"
            
            await NotificationService.create_notification(
                user_id=admin_id,
                title=f"AI Usage Threshold Alert ({provider_name})",
                message=message,
                notify_type="warning"
            )
            if admin and admin.email:
                await NotificationService.send_email(
                    to_email=admin.email,
                    subject=f"AI Usage Threshold Warning: {provider_name}",
                    body=message
                )
        except Exception as e:
            logger.error(f"Failed to trigger usage alert: {e}")

    @staticmethod
    def _parse_json_response(content: str) -> Tuple[Optional[str], List[str]]:
        """Helpers to parse JSON structured responses, cleaning markdown formatting wrapper."""
        try:
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:-3].strip()
            elif content.startswith("```"):
                content = content[3:-3].strip()

            data = json.loads(content)
            feedback = data.get("feedback", "")
            suggestions = data.get("suggestions", [])
            if isinstance(suggestions, str):
                suggestions = [suggestions]
            return feedback, suggestions
        except Exception as e:
            logger.error(f"Failed to parse AI JSON response: {e}. Content: {content}")
            return None, []

    @staticmethod
    async def get_clarification_response(
        student_question: str,
        evaluation_detail: str,
        chat_history: List[Tuple[str, str]]
    ) -> str:
        """
        Generates a clarification response from the AI about the grade/marks.
        """
        history_str = ""
        for role, text in chat_history:
            history_str += f"{'Student' if role == 'student' else 'AI'}: {text}\n"

        prompt = f"""You are an expert academic evaluator. A student is asking for clarification about their graded answer sheet.
        Evaluation Context:
        {evaluation_detail}

        Conversation History:
        {history_str}
        Student's New Query: "{student_question}"

        Please respond directly, explaining the grading criteria, suggestions, or correcting misunderstanding contextually.
        Be encouraging but objective. Output the answer in plain text.
        """
        if getattr(settings, "GEMINI_API_KEY", None):
            try:
                content, _ = await AIProviderService._call_gemini_rest(prompt, timeout=15)
                if content:
                    await AIProviderService.log_provider_call("gemini", "clarification_chat")
                    return content
            except Exception:
                pass
        
        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from groq import AsyncGroq
                client = AsyncGroq(api_key=settings.GROQ_API_KEY)
                async def _call_groq():
                    chat_completion = await client.chat.completions.create(
                        messages=[{"role": "user", "content": prompt}],
                        model="mixtral-8x7b-32768"
                    )
                    await AIProviderService.log_provider_call("groq", "clarification_chat")
                    return chat_completion.choices[0].message.content.strip()
                return await asyncio.wait_for(_call_groq(), timeout=15.0)
            except Exception:
                pass

        return "I apologize, but I am currently unable to process clarification requests due to service unavailability."

    @staticmethod
    async def generate_study_roadmap(
        subject_id: str,
        weak_areas: List[str]
    ) -> str:
        """
        Generates a personalized study planner roadmap in Markdown format.
        """
        prompt = f"""You are an expert academic counselor and tutor.
        A student is struggling in the subject "{subject_id}" and needs an actionable study planner / remedial roadmap.
        The student scored poorly in the following exam blocks / categories:
        {", ".join(weak_areas) if weak_areas else "General revision needed"}

        Please provide a detailed study plan in clean markdown format:
        1. Actionable Roadmap (weekly steps to improve).
        2. Core concepts to focus on.
        3. Study tips and strategy to excel.
        Be encouraging, positive, and direct. Output only the markdown roadmap text.
        """
        if getattr(settings, "GEMINI_API_KEY", None):
            try:
                content, _ = await AIProviderService._call_gemini_rest(prompt, timeout=15)
                if content:
                    await AIProviderService.log_provider_call("gemini", "study_planner")
                    return content
            except Exception:
                pass
        
        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from groq import AsyncGroq
                client = AsyncGroq(api_key=settings.GROQ_API_KEY)
                async def _call_groq():
                    chat_completion = await client.chat.completions.create(
                        messages=[{"role": "user", "content": prompt}],
                        model="mixtral-8x7b-32768"
                    )
                    await AIProviderService.log_provider_call("groq", "study_planner")
                    return chat_completion.choices[0].message.content.strip()
                return await asyncio.wait_for(_call_groq(), timeout=15.0)
            except Exception:
                pass

        return f"""### Study Planner for {subject_id}
        
*   **Identify gaps**: Review low-scoring questions in sessional tests.
*   **Focus Areas**: Study weak topics: {", ".join(weak_areas) if weak_areas else "General revision"}.
*   **Practice**: Solve assignments, practice reference answers daily.
*   **Ask for help**: Schedule a clarification review with your teacher.
"""

    @staticmethod
    async def generate_adaptive_quiz(
        subject_id: str,
        weak_topic: str
    ) -> List[Dict[str, Any]]:
        """
        Generates 5 multiple choice questions on weak topics in JSON format.
        """
        prompt = f"""You are an expert academic evaluator.
        Generate a multiple choice revision quiz with exactly 5 questions on the subject "{subject_id}" targeting the concept "{weak_topic}".
        Each question must have:
        1. "question": the question text.
        2. "options": a list of 4 options.
        3. "correct_idx": the 0-based integer index of the correct option.

        Return structured JSON format:
        {{
          "questions": [
             {{
               "question": "...",
               "options": ["A", "B", "C", "D"],
               "correct_idx": 0
             }}
          ]
        }}
        Output ONLY the clean JSON content.
        """
        if getattr(settings, "GEMINI_API_KEY", None):
            try:
                content, _ = await AIProviderService._call_gemini_rest(
                    prompt, response_mime_type="application/json", timeout=15
                )
                if content:
                    await AIProviderService.log_provider_call("gemini", "quiz_generation")
                    if content.startswith("```json"):
                        content = content[7:-3].strip()
                    elif content.startswith("```"):
                        content = content[3:-3].strip()
                    return json.loads(content).get("questions", [])
            except Exception:
                pass
        
        if getattr(settings, "OPENROUTER_API_KEY", None):
            try:
                from groq import AsyncGroq
                client = AsyncGroq(api_key=settings.GROQ_API_KEY)
                async def _call_groq():
                    chat_completion = await client.chat.completions.create(
                        messages=[{"role": "user", "content": prompt}],
                        model="mixtral-8x7b-32768",
                        response_format={"type": "json_object"}
                    )
                    await AIProviderService.log_provider_call("groq", "quiz_generation")
                    return chat_completion.choices[0].message.content.strip()
                content = await asyncio.wait_for(_call_groq(), timeout=15.0)
                return json.loads(content).get("questions", [])
            except Exception:
                pass

        # Fallback dummy questions
        return [
            {
                "question": f"What is a core fundamental of {weak_topic} in {subject_id}?",
                "options": ["Option A", "Option B", "Option C", "Option D"],
                "correct_idx": 0
            },
            {
                "question": f"Which of the following is true about {weak_topic}?",
                "options": ["Option A", "Option B", "Option C", "Option D"],
                "correct_idx": 1
            }
        ]




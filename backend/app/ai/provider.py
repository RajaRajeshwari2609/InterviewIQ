from abc import ABC, abstractmethod
import asyncio
import json
import re
from typing import Type, TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from app.core.config import get_settings

T = TypeVar("T", bound=BaseModel)


class AIServiceError(Exception):
    def __init__(self, message: str, status_code: int = 502, code: str = "AI_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


class AINotConfiguredError(AIServiceError):
    def __init__(self):
        super().__init__(
            message=(
                "AI provider is not configured. Please set AI_API_KEY (and AI_PROVIDER / AI_MODEL) "
                "in your backend .env file to enable AI resume analysis and mock interviews."
            ),
            status_code=503,
            code="AI_NOT_CONFIGURED",
        )


def _extract_json_object(raw_text: str) -> str:
    text = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence_match:
        text = fence_match.group(1).strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        return text[first_brace : last_brace + 1]
    return text


class BaseLLMProvider(ABC):
    @abstractmethod
    async def generate_raw_json(self, system_prompt: str, user_prompt: str) -> str:
        raise NotImplementedError

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        schema: Type[T],
    ) -> T:
        settings = get_settings()
        last_error: Exception | None = None

        for attempt in range(settings.AI_MAX_RETRIES + 1):
            try:
                raw_text = await self.generate_raw_json(system_prompt, user_prompt)
                json_str = _extract_json_object(raw_text)
                parsed = json.loads(json_str)
                return schema.model_validate(parsed)
            except (json.JSONDecodeError, ValidationError) as err:
                last_error = err
                if attempt < settings.AI_MAX_RETRIES:
                    user_prompt = (
                        f"{user_prompt}\n\nIMPORTANT: Your previous response could not be validated "
                        f"against the required JSON schema ({err}). Return ONLY valid JSON matching the exact schema."
                    )
                    continue
                raise AIServiceError(
                    "The AI model returned an unexpected response format. Please retry.",
                    status_code=502,
                    code="AI_INVALID_RESPONSE",
                ) from err

        raise AIServiceError("AI generation failed.", status_code=502) from last_error


class OpenAICompatibleProvider(BaseLLMProvider):
    def __init__(self, api_key: str, model: str, base_url: str, timeout: int):
        self.api_key = api_key
        self.model = model
        self.base_url = (base_url or "https://api.openai.com/v1").rstrip("/")
        self.timeout = timeout

    async def generate_raw_json(self, system_prompt: str, user_prompt: str) -> str:
        settings = get_settings()
        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.model,
            "temperature": 0.3,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(settings.AI_MAX_RETRIES + 1):
                try:
                    resp = await client.post(url, headers=headers, json=payload)
                except httpx.TimeoutException as err:
                    if attempt < settings.AI_MAX_RETRIES:
                        await asyncio.sleep(1.0 * (attempt + 1))
                        continue
                    raise AIServiceError(
                        "The AI service timed out. Please try again.",
                        status_code=504,
                        code="AI_TIMEOUT",
                    ) from err
                except httpx.RequestError as err:
                    raise AIServiceError(
                        f"Could not connect to AI provider: {err}",
                        status_code=502,
                        code="AI_CONNECTION_ERROR",
                    ) from err

                if resp.status_code == 429:
                    if attempt < settings.AI_MAX_RETRIES:
                        await asyncio.sleep(2.0 * (attempt + 1))
                        continue
                    raise AIServiceError(
                        "AI provider rate limit reached. Please wait a moment and retry.",
                        status_code=429,
                        code="AI_RATE_LIMIT",
                    )

                if resp.status_code >= 500 and attempt < settings.AI_MAX_RETRIES:
                    await asyncio.sleep(1.5 * (attempt + 1))
                    continue

                if resp.status_code >= 400:
                    raise AIServiceError(
                        f"AI provider error ({resp.status_code}). Check your AI_API_KEY and AI_MODEL configuration.",
                        status_code=502,
                        code="AI_PROVIDER_ERROR",
                    )

                data = resp.json()
                return data["choices"][0]["message"]["content"]

        raise AIServiceError("AI provider request exhausted retries.", status_code=502)


class GeminiProvider(BaseLLMProvider):
    def __init__(self, api_key: str, model: str, timeout: int):
        self.api_key = api_key
        self.model = model or "gemini-2.0-flash"
        self.timeout = timeout

    async def generate_raw_json(self, system_prompt: str, user_prompt: str) -> str:
        settings = get_settings()
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "responseMimeType": "application/json",
            },
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(settings.AI_MAX_RETRIES + 1):
                try:
                    resp = await client.post(url, json=payload)
                except httpx.TimeoutException as err:
                    if attempt < settings.AI_MAX_RETRIES:
                        await asyncio.sleep(1.0 * (attempt + 1))
                        continue
                    raise AIServiceError(
                        "The Gemini AI request timed out. Please retry.",
                        status_code=504,
                        code="AI_TIMEOUT",
                    ) from err
                except httpx.RequestError as err:
                    raise AIServiceError(
                        f"Could not connect to Gemini API: {err}",
                        status_code=502,
                        code="AI_CONNECTION_ERROR",
                    ) from err

                if resp.status_code == 429:
                    if attempt < settings.AI_MAX_RETRIES:
                        await asyncio.sleep(2.0 * (attempt + 1))
                        continue
                    raise AIServiceError(
                        "Gemini API rate limit reached. Please retry shortly.",
                        status_code=429,
                        code="AI_RATE_LIMIT",
                    )

                if resp.status_code >= 500 and attempt < settings.AI_MAX_RETRIES:
                    await asyncio.sleep(1.5 * (attempt + 1))
                    continue

                if resp.status_code >= 400:
                    error_detail = resp.text[:1000]
                    raise AIServiceError(
                            f"Gemini API error ({resp.status_code}): {error_detail}",
                            status_code=502,
                            code="AI_PROVIDER_ERROR",
                    )

                data = resp.json()
                candidates = data.get("candidates") or []
                if not candidates:
                    raise AIServiceError("Gemini returned no candidates.", status_code=502)
                return candidates[0]["content"]["parts"][0]["text"]

        raise AIServiceError("Gemini request exhausted retries.", status_code=502)


def get_ai_provider() -> BaseLLMProvider:
    settings = get_settings()
    api_key = settings.AI_API_KEY.strip()
    if not api_key:
        raise AINotConfiguredError()

    provider_name = settings.AI_PROVIDER.strip().lower()
    if provider_name == "gemini":
        return GeminiProvider(
            api_key=api_key,
            model=settings.AI_MODEL,
            timeout=settings.AI_TIMEOUT_SECONDS,
        )

    return OpenAICompatibleProvider(
        api_key=api_key,
        model=settings.AI_MODEL,
        base_url=settings.AI_BASE_URL,
        timeout=settings.AI_TIMEOUT_SECONDS,
    )

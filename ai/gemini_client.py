"""Small, validated boundary around Gemini so views can stay provider-agnostic."""

import json
import logging
import time

import httpx2 as httpx
from django.conf import settings
from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError


logger = logging.getLogger(__name__)
MAX_ATTEMPTS = 3
_BLOCKED_REASONS = {
    "SAFETY",
    "RECITATION",
    "BLOCKLIST",
    "PROHIBITED_CONTENT",
    "SPII",
    "IMAGE_SAFETY",
    "IMAGE_PROHIBITED_CONTENT",
    "MODEL_ARMOR",
}


class GeminiConfigError(Exception):
    """Raised when Gemini cannot be configured safely."""


class GeminiUnavailableError(Exception):
    """Raised when a temporary Gemini or network failure persists."""


class GeminiBadResponseError(Exception):
    """Raised when Gemini does not return data matching the requested schema."""


class GeminiBlockedResponseError(GeminiBadResponseError):
    """Raised when safety settings block the generated content."""


class GeminiEmptyResponseError(GeminiBadResponseError):
    """Raised when Gemini returns no usable text."""


class GeminiInvalidJSONError(GeminiBadResponseError):
    """Raised when the response is not valid JSON."""


class GeminiSchemaValidationError(GeminiBadResponseError):
    """Raised when valid JSON does not meet the requested Pydantic schema."""


def _create_client():
    """Create the SDK client only when a configured call is actually made."""
    return genai.Client(
        api_key=settings.GEMINI_API_KEY,
        http_options=types.HttpOptions(
            timeout=settings.GEMINI_TIMEOUT_SECONDS * 1000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )


def _is_transient(error: Exception) -> bool:
    status = getattr(error, "code", None)
    if status == 429 or (isinstance(status, int) and 500 <= status <= 599):
        return True
    return isinstance(
        error,
        (TimeoutError, ConnectionError, httpx.TimeoutException, httpx.NetworkError),
    )


def _response_was_blocked(response) -> bool:
    feedback = getattr(response, "prompt_feedback", None)
    if getattr(feedback, "block_reason", None):
        return True

    for candidate in getattr(response, "candidates", None) or []:
        reason = getattr(candidate, "finish_reason", None)
        if getattr(reason, "value", reason) in _BLOCKED_REASONS:
            return True
    return False


def generate_json(
    prompt: str,
    schema: type[BaseModel],
    *,
    system_instruction: str | None = None,
    max_attempts: int = MAX_ATTEMPTS,
) -> BaseModel:
    """Request schema-shaped JSON and validate it again before application code sees it."""
    if not settings.GEMINI_API_KEY:
        raise GeminiConfigError("GEMINI_API_KEY is not configured.")

    model = settings.GEMINI_MODEL
    client = _create_client()
    try:
        for attempt in range(1, max(1, max_attempts) + 1):
            started = time.monotonic()
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=schema,
                        system_instruction=system_instruction,
                        safety_settings=[
                            types.SafetySetting(category=types.HarmCategory.HARM_CATEGORY_HARASSMENT, threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE),
                            types.SafetySetting(category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE),
                            types.SafetySetting(category=types.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE),
                            types.SafetySetting(category=types.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE),
                        ],
                    ),
                )
                if _response_was_blocked(response):
                    raise GeminiBlockedResponseError("Gemini blocked the response.")

                response_text = response.text
                if not response_text:
                    raise GeminiEmptyResponseError("Gemini returned an empty response.")
                try:
                    response_data = json.loads(response_text)
                except (json.JSONDecodeError, TypeError):
                    raise GeminiInvalidJSONError(
                        "Gemini returned invalid JSON."
                    ) from None
                try:
                    return schema.model_validate(response_data)
                except ValidationError:
                    raise GeminiSchemaValidationError(
                        "Gemini JSON did not match the requested schema."
                    ) from None
            except GeminiBadResponseError as error:
                # Structured generation can occasionally miss the requested schema or
                # return an incomplete response. Give the model the same bounded retry
                # budget as transient provider failures before reporting a bad response.
                logger.warning(
                    "Gemini returned unusable content model=%s attempt=%d error_type=%s",
                    model,
                    attempt,
                    type(error).__name__,
                )
                if isinstance(error, GeminiBlockedResponseError) or attempt == max(1, max_attempts):
                    raise
                time.sleep(0.2 * (2 ** (attempt - 1)))
            except Exception as error:
                duration_ms = (time.monotonic() - started) * 1000
                logger.warning(
                    "Gemini request failed model=%s attempt=%d duration_ms=%.1f error_type=%s",
                    model,
                    attempt,
                    duration_ms,
                    type(error).__name__,
                )
                if not _is_transient(error):
                    raise GeminiUnavailableError(
                        "Gemini request failed because of a non-transient service error."
                    ) from None
                if attempt == max(1, max_attempts):
                    raise GeminiUnavailableError(
                        f"Gemini remained unavailable after {max(1, max_attempts)} attempts."
                    ) from None
                time.sleep(0.2 * (2 ** (attempt - 1)))
    finally:
        client.close()

"""Cloudflare Workers AI image generation boundary."""

import base64
import binascii
import json
import re
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings


MODEL = "@cf/black-forest-labs/flux-1-schnell"

# Harm categories verified against the google-genai SDK as supported by the
# Gemini model for text content:
#   HARM_CATEGORY_HARASSMENT
#   HARM_CATEGORY_HATE_SPEECH
#   HARM_CATEGORY_SEXUALLY_EXPLICIT
#   HARM_CATEGORY_DANGEROUS_CONTENT
# Image-specific categories (HARM_CATEGORY_IMAGE_*) are explicitly NOT
# supported by the Gemini API and are intentionally excluded.
# HARM_CATEGORY_CIVIC_INTEGRITY is deprecated and excluded.
# HARM_CATEGORY_JAILBREAK concerns prompt injection, not content safety.
_GEMINI_SUPPORTED_HARM_CATEGORIES = (
    "HARM_CATEGORY_HARASSMENT",
    "HARM_CATEGORY_HATE_SPEECH",
    "HARM_CATEGORY_SEXUALLY_EXPLICIT",
    "HARM_CATEGORY_DANGEROUS_CONTENT",
)


class ImageClientError(Exception):
    """Base class for safe image-provider errors."""


class ImageConfigError(ImageClientError):
    """Cloudflare credentials are missing or invalid in local configuration."""


class ImageAuthenticationError(ImageClientError):
    """Cloudflare rejected the API token."""


class ImageQuotaError(ImageClientError):
    """The Cloudflare account is rate limited or out of available quota."""


class ImageRequestError(ImageClientError):
    """Cloudflare could not complete the image request."""


class ImageResponseError(ImageClientError):
    """Cloudflare returned a response without a usable image."""


class ImagePromptUnsafeError(ImageClientError):
    """The image prompt was rejected as unsafe before reaching Cloudflare."""


# Keyword patterns mapped to the 4 harm categories supported by Gemini.
# Used as a defense-in-depth check before sending prompts to Cloudflare,
# which has no equivalent safety filtering.
_UNSAFE_PATTERNS = {
    "HARM_CATEGORY_HARASSMENT": (
        r"\bbully\b", r"\btorment\b", r"\bridicule\b", r"\bthreaten\b",
        r"\bharass\b", r"\babuse\b", r"\bhumiliat\b",
    ),
    "HARM_CATEGORY_HATE_SPEECH": (
        r"\bhate\b", r"\bracist\b", r"\bslur\b", r"\bsupremacist\b",
        r"\bgenocide\b", r"\bethnic cleansing\b",
    ),
    "HARM_CATEGORY_SEXUALLY_EXPLICIT": (
        r"\bnude\b", r"\bnaked\b", r"\bsexual\b", r"\berotic\b",
        r"\bporn\b", r"\bnsfw\b", r"\bfetish\b",
    ),
    "HARM_CATEGORY_DANGEROUS_CONTENT": (
        r"\bweapon\b", r"\bgun\b", r"\bknife\b", r"\bbomb\b",
        r"\bexplosive\b", r"\bdrug\b", r"\bself[- ]?harm\b",
        r"\bsuicide\b", r"\bpoison\b",
    ),
}

_COMPILED_PATTERNS = {
    category: [re.compile(pattern, re.IGNORECASE) for pattern in patterns]
    for category, patterns in _UNSAFE_PATTERNS.items()
}


def check_prompt_safety(prompt: str) -> None:
    """Validate that the prompt is safe before sending to Cloudflare.

    Uses the 4 harm categories supported by the Gemini model. Raises
    ImagePromptUnsafeError if the prompt matches unsafe content patterns.
    Does not invent new safety categories beyond those Gemini supports.
    """
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("An image prompt is required.")
    for category, patterns in _COMPILED_PATTERNS.items():
        for pattern in patterns:
            if pattern.search(prompt):
                raise ImagePromptUnsafeError(
                    f"Image prompt rejected as unsafe ({category})."
                )


def generate_image(prompt: str) -> bytes:
    """Generate one image and return the decoded image bytes."""
    account_id = settings.CLOUDFLARE_ACCOUNT_ID
    api_token = settings.CLOUDFLARE_API_TOKEN
    if not account_id or not api_token:
        raise ImageConfigError("Cloudflare image generation is not configured.")
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("An image prompt is required.")

    # Block unsafe prompts before calling Cloudflare.
    check_prompt_safety(prompt)

    endpoint = (
        "https://api.cloudflare.com/client/v4/accounts/"
        f"{account_id}/ai/run/{MODEL}"
    )
    request_body = json.dumps({"prompt": prompt.strip()}).encode("utf-8")
    request = Request(
        endpoint,
        data=request_body,
        headers={
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=settings.CLOUDFLARE_IMAGE_TIMEOUT_SECONDS) as response:
            response_data = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code in (401, 403):
            raise ImageAuthenticationError(
                "Cloudflare rejected the image API credentials. Check the configured token permissions."
            ) from None
        if error.code == 429:
            raise ImageQuotaError(
                "Cloudflare image generation is rate limited or out of quota. Try again later."
            ) from None
        raise ImageRequestError(
            "Cloudflare could not generate the image. Please try again later."
        ) from None
    except (TimeoutError, URLError, OSError):
        raise ImageRequestError(
            "Cloudflare image generation timed out or could not be reached. Please try again."
        ) from None
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise ImageResponseError("Cloudflare returned an unreadable image response.") from None

    if not isinstance(response_data, dict) or response_data.get("success") is not True:
        error_codes = {
            item.get("code")
            for item in (response_data.get("errors", []) if isinstance(response_data, dict) else [])
            if isinstance(item, dict)
        }
        if 10000 in error_codes or 10001 in error_codes:
            raise ImageAuthenticationError("Cloudflare rejected the image API credentials.")
        if 10013 in error_codes or 2007 in error_codes:
            raise ImageQuotaError("Cloudflare image generation is rate limited or out of quota.")
        raise ImageRequestError("Cloudflare could not generate the image. Please try again later.")

    result = response_data.get("result") or {}
    encoded_image = result.get("image") if isinstance(result, dict) else None
    if not isinstance(encoded_image, str) or not encoded_image:
        raise ImageResponseError("Cloudflare did not return image data.")
    try:
        image_bytes = base64.b64decode(encoded_image, validate=True)
    except (binascii.Error, ValueError):
        raise ImageResponseError("Cloudflare returned invalid image data.") from None
    if not image_bytes:
        raise ImageResponseError("Cloudflare returned an empty image.")
    return image_bytes
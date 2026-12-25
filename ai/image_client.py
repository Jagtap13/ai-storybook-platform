"""Cloudflare Workers AI image generation boundary."""

import base64
import binascii
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings


MODEL = "@cf/black-forest-labs/flux-1-schnell"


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


def generate_image(prompt: str) -> bytes:
    """Generate one image and return the decoded image bytes."""
    account_id = settings.CLOUDFLARE_ACCOUNT_ID
    api_token = settings.CLOUDFLARE_API_TOKEN
    if not account_id or not api_token:
        raise ImageConfigError("Cloudflare image generation is not configured.")
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("An image prompt is required.")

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

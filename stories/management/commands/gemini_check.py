import time

from django.conf import settings
from django.core.management.base import BaseCommand
from pydantic import BaseModel

from ai.gemini_client import (
    GeminiBadResponseError,
    GeminiConfigError,
    GeminiUnavailableError,
    generate_json,
)


class Greeting(BaseModel):
    greeting: str


class Command(BaseCommand):
    help = "Check that the configured Gemini API key can make a structured call."

    def handle(self, *args, **options):
        started = time.monotonic()
        try:
            generate_json(
                "Say hello to a child in one short sentence.",
                Greeting,
            )
        except (GeminiConfigError, GeminiUnavailableError, GeminiBadResponseError) as error:
            self.stderr.write(self.style.ERROR(f"{type(error).__name__}: {error}"))
            raise SystemExit(1) from None

        latency_ms = (time.monotonic() - started) * 1000
        self.stdout.write(
            self.style.SUCCESS(
                f"OK model={settings.GEMINI_MODEL} latency_ms={latency_ms:.0f}"
            )
        )

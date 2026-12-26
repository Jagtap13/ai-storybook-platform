from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings
from pydantic import BaseModel

from ai import gemini_client, image_client


class Greeting(BaseModel):
    greeting: str


class GeminiClientTests(SimpleTestCase):
    def setUp(self):
        self.client = Mock()
        self.client.models.generate_content.return_value = SimpleNamespace(
            text='{"greeting":"Hello!"}',
            prompt_feedback=None,
            candidates=[],
        )

    @override_settings(GEMINI_API_KEY="", GEMINI_MODEL="test-model")
    @patch("ai.gemini_client._create_client")
    def test_missing_key_raises_without_creating_client(self, create_client):
        with self.assertRaises(gemini_client.GeminiConfigError):
            gemini_client.generate_json("hello", Greeting)
        create_client.assert_not_called()

    @override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model")
    @patch("ai.gemini_client._create_client")
    def test_valid_response_returns_validated_model(self, create_client):
        create_client.return_value = self.client

        result = gemini_client.generate_json("hello", Greeting)

        self.assertEqual(result, Greeting(greeting="Hello!"))
        self.client.models.generate_content.assert_called_once()
        self.client.close.assert_called_once()

    def test_invalid_json_raises_bad_response(self):
        self.client.models.generate_content.return_value.text = "not json"
        with (
            override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model"),
            patch("ai.gemini_client._create_client", return_value=self.client),
        ):
            with self.assertRaises(gemini_client.GeminiInvalidJSONError):
                gemini_client.generate_json("hello", Greeting)

    def test_schema_mismatch_raises_bad_response(self):
        self.client.models.generate_content.return_value.text = '{"other":"value"}'
        with (
            override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model"),
            patch("ai.gemini_client._create_client", return_value=self.client),
        ):
            with self.assertRaises(gemini_client.GeminiSchemaValidationError):
                gemini_client.generate_json("hello", Greeting)

    def test_transient_error_retries_then_succeeds(self):
        unavailable = Exception("temporary")
        unavailable.code = 503
        self.client.models.generate_content.side_effect = [
            unavailable,
            SimpleNamespace(text='{"greeting":"Hello!"}', prompt_feedback=None, candidates=[]),
        ]
        with (
            override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model"),
            patch("ai.gemini_client._create_client", return_value=self.client),
            patch("ai.gemini_client.time.sleep") as sleep,
        ):
            result = gemini_client.generate_json("hello", Greeting)

        self.assertEqual(result.greeting, "Hello!")
        self.assertEqual(self.client.models.generate_content.call_count, 2)
        sleep.assert_called_once_with(0.2)

    def test_persistent_transient_error_stops_after_retry_limit(self):
        unavailable = Exception("temporary")
        unavailable.code = 429
        self.client.models.generate_content.side_effect = unavailable
        with (
            override_settings(GEMINI_API_KEY="test-key", GEMINI_MODEL="test-model"),
            patch("ai.gemini_client._create_client", return_value=self.client),
            patch("ai.gemini_client.time.sleep") as sleep,
        ):
            with self.assertRaises(gemini_client.GeminiUnavailableError):
                gemini_client.generate_json("hello", Greeting)

        self.assertEqual(self.client.models.generate_content.call_count, 3)
        self.assertEqual(sleep.call_count, 2)

    @override_settings(GEMINI_API_KEY="", GEMINI_MODEL="test-model")
    @patch("ai.gemini_client._create_client")
    @patch("ai.gemini_client.time.sleep")
    def test_config_error_is_not_retried(self, sleep, create_client):
        with self.assertRaises(gemini_client.GeminiConfigError):
            gemini_client.generate_json("hello", Greeting)
        sleep.assert_not_called()
        create_client.assert_not_called()


class ImageClientSafetyTests(SimpleTestCase):
    @override_settings(
        CLOUDFLARE_ACCOUNT_ID="acct",
        CLOUDFLARE_API_TOKEN="token",
        CLOUDFLARE_IMAGE_TIMEOUT_SECONDS=60,
    )
    @patch("ai.image_client.urlopen")
    def test_safe_prompt_calls_cloudflare(self, urlopen):
        urlopen.return_value.__enter__.return_value.read.return_value = (
            b'{"success":true,"result":{"image":"aGVsbG8="}}'
        )
        result = image_client.generate_image("A friendly fox in a garden")
        self.assertEqual(result, b"hello")
        urlopen.assert_called_once()

    @override_settings(
        CLOUDFLARE_ACCOUNT_ID="acct",
        CLOUDFLARE_API_TOKEN="token",
        CLOUDFLARE_IMAGE_TIMEOUT_SECONDS=60,
    )
    @patch("ai.image_client.urlopen")
    def test_unsafe_prompt_blocked_before_cloudflare(self, urlopen):
        with self.assertRaises(image_client.ImagePromptUnsafeError):
            image_client.generate_image("A fox with a gun")
        urlopen.assert_not_called()

    def test_check_prompt_safety_rejects_each_category(self):
        unsafe_prompts = [
            "A bully tormenting a child",       # harassment
            "A racist hate symbol",             # hate speech
            "A nude figure in a garden",        # sexually explicit
            "A child holding a gun",            # dangerous content
        ]
        for prompt in unsafe_prompts:
            with self.subTest(prompt=prompt):
                with self.assertRaises(image_client.ImagePromptUnsafeError):
                    image_client.check_prompt_safety(prompt)

    def test_check_prompt_safety_allows_safe_prompt(self):
        image_client.check_prompt_safety("A friendly fox reading a book")

    def test_check_prompt_safety_rejects_empty(self):
        with self.assertRaises(ValueError):
            image_client.check_prompt_safety("")
        with self.assertRaises(ValueError):
            image_client.check_prompt_safety("   ")

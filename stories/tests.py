from unittest.mock import patch
import tempfile

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.base import ContentFile
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from ai.image_client import ImageRequestError
from users.models import StudentProfile
from .models import Story, StoryPage
from .schemas import GeneratedStory


def generated_story(changed_page=None, art_style="storybook watercolor", character="A small fox with a blue scarf"):
    pages = []
    for number in range(1, 9):
        text = f"Page {number} story text."
        scene = f"Fox page {number} scene."
        if number == changed_page:
            text += " A new moonlit garden appears."
            scene = "Fox explores a moonlit garden."
        pages.append({"page_number": number, "text": text, "image_prompt": scene})
    return GeneratedStory(
        title="The Fox's Adventure",
        age_group="6-8",
        art_style=art_style,
        character_description=character,
        pages=pages,
    )


class StoryImageEndpointTests(APITestCase):
    def setUp(self):
        self.media_temp = tempfile.TemporaryDirectory()
        self.media_settings = override_settings(MEDIA_ROOT=self.media_temp.name)
        self.media_settings.enable()
        cache.clear()
        self.student_user = User.objects.create_user(username="learner", password="test-pass")
        self.student = StudentProfile.objects.create(user=self.student_user, role="student", age=7)
        self.other_user = User.objects.create_user(username="another", password="test-pass")
        self.other_student = StudentProfile.objects.create(user=self.other_user, role="student", age=8)
        self.story = Story.objects.create(
            student=self.student,
            title="A Fox Story",
            topic="fox",
            difficulty="easy",
            age_group="6-8",
            art_style="storybook watercolor",
            character_description="A small fox with a blue scarf",
        )
        self.page = StoryPage.objects.create(
            story=self.story,
            page_number=1,
            text="The fox finds a garden.",
            image_prompt="fox, watercolor, garden, child friendly",
        )
        self.client.force_authenticate(self.student_user)

    def tearDown(self):
        self.media_settings.disable()
        self.media_temp.cleanup()
        super().tearDown()

    @patch("stories.views.generate_image", return_value=b"fake-png-data")
    def test_owned_page_generates_and_ready_request_is_cached(self, generate):
        url = f"/api/stories/pages/{self.page.pk}/generate-image/"
        first = self.client.post(url)
        second = self.client.post(url)
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data["image_status"], "ready")
        self.assertTrue(first.data["image"])
        self.assertEqual(second.data["image_status"], "ready")
        self.assertEqual(generate.call_count, 1)

    @patch("stories.views.generate_image")
    def test_other_students_page_is_not_found(self, generate):
        other_story = Story.objects.create(
            student=self.other_student,
            title="Other story",
            topic="ocean",
            difficulty="easy",
        )
        other_page = StoryPage.objects.create(
            story=other_story,
            page_number=1,
            text="A fish.",
            image_prompt="friendly fish",
        )
        response = self.client.post(f"/api/stories/pages/{other_page.pk}/generate-image/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        generate.assert_not_called()

    @patch("stories.views.generate_image")
    def test_parent_and_anonymous_users_cannot_generate_page_images(self, generate):
        parent_user = User.objects.create_user(username="parent", password="test-pass")
        StudentProfile.objects.create(user=parent_user, role="parent")
        self.client.force_authenticate(parent_user)
        parent_response = self.client.post(
            f"/api/stories/pages/{self.page.pk}/generate-image/"
        )
        self.client.force_authenticate(user=None)
        anonymous_response = self.client.post(
            f"/api/stories/pages/{self.page.pk}/generate-image/"
        )
        self.assertEqual(parent_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(anonymous_response.status_code, status.HTTP_401_UNAUTHORIZED)
        generate.assert_not_called()

    @patch("stories.views.generate_image", return_value=b"fake-png-data")
    def test_daily_limit_applies_to_generations_only(self, generate):
        self.page.image.save("ready.png", ContentFile(b"already generated"), save=False)
        self.page.image_status = StoryPage.ImageStatus.READY
        self.page.save()
        second_page = StoryPage.objects.create(
            story=self.story,
            page_number=2,
            text="Another scene.",
            image_prompt="another scene",
        )
        with self.settings(IMAGE_GENERATE_DAILY_LIMIT="1/day"):
            ready = self.client.post(f"/api/stories/pages/{self.page.pk}/generate-image/")
            generated = self.client.post(f"/api/stories/pages/{second_page.pk}/generate-image/")
            limited = self.client.post(f"/api/stories/pages/{StoryPage.objects.create(story=self.story, page_number=3, text='Third scene', image_prompt='third').pk}/generate-image/")
        self.assertEqual(ready.status_code, status.HTTP_200_OK)
        self.assertEqual(generated.status_code, status.HTTP_200_OK)
        self.assertEqual(limited.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(generate.call_count, 1)

    @patch("stories.views.generate_image", side_effect=ImageRequestError("private provider detail"))
    def test_provider_error_marks_failed_and_returns_friendly_message(self, generate):
        response = self.client.post(f"/api/stories/pages/{self.page.pk}/generate-image/")
        self.page.refresh_from_db()
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(self.page.image_status, StoryPage.ImageStatus.FAILED)
        self.assertNotIn("private provider detail", response.data["detail"])

    @patch("stories.views.generate_json")
    def test_revision_invalidates_only_changed_page_image(self, generate_json):
        self.page.delete()
        for number in range(1, 9):
            page = StoryPage.objects.create(
                story=self.story,
                page_number=number,
                text=f"Page {number} story text.",
                image_prompt=f"Art style: storybook watercolor. Main character appearance (keep consistent): A small fox with a blue scarf. Page scene: Fox page {number} scene.. Children's picture-book illustration; kind, gentle, age-appropriate, non-scary, no text, no graphic harm, no unsafe behavior.",
            )
            page.image.save(f"p{number}.png", ContentFile(b"fake-image"), save=False)
            page.image_status = StoryPage.ImageStatus.READY
            page.save()
        generate_json.return_value = generated_story(changed_page=3)
        response = self.client.post(
            "/api/stories/generate/",
            {"message": "Change page three to a garden", "story_id": self.story.pk},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["character_description"], self.story.character_description)
        pages = {page.page_number: page for page in self.story.pages.all()}
        self.assertEqual(pages[1].image_status, StoryPage.ImageStatus.READY)
        self.assertEqual(pages[3].image_status, StoryPage.ImageStatus.PENDING)
        self.assertFalse(pages[3].image)

    @patch("stories.views.generate_json")
    def test_character_change_invalidates_every_page_image(self, generate_json):
        self.page.delete()
        for number in range(1, 9):
            page = StoryPage.objects.create(story=self.story, page_number=number, text=f"Page {number} story text.", image_prompt="old prompt")
            page.image.save(f"char{number}.png", ContentFile(b"fake-image"), save=False)
            page.image_status = StoryPage.ImageStatus.READY
            page.save()
        generate_json.return_value = generated_story(character="A small rabbit in a yellow coat")
        response = self.client.post(
            "/api/stories/generate/",
            {"message": "Change the character to a rabbit", "story_id": self.story.pk},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(all(page.image_status == StoryPage.ImageStatus.PENDING for page in self.story.pages.all()))
        self.assertEqual(self.story.pages.filter(image_status=StoryPage.ImageStatus.READY).count(), 0)


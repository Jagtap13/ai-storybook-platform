from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase, APIClient

from .models import Story
from users.models import StudentProfile


class StoryRolePermissionTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(username="student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student, role="student")
        self.parent = User.objects.create_user(username="parent", password="testpass123")
        StudentProfile.objects.create(user=self.parent, role="parent")
        self.other_student = User.objects.create_user(
            username="other-student",
            password="testpass123",
        )
        self.other_student_profile = StudentProfile.objects.create(
            user=self.other_student,
            role="student",
        )
        self.story = Story.objects.create(
            student=self.student_profile,
            title="Test Story",
            topic="space",
            difficulty="easy",
        )
        self.other_story = Story.objects.create(
            student=self.other_student_profile,
            title="Other Student Story",
            topic="ocean",
            difficulty="easy",
        )

    def test_student_can_generate_list_and_retrieve_stories(self):
        self.client.force_authenticate(user=self.student)

        generated = self.client.post(
            "/api/stories/generate/",
            {"topic": "ocean", "difficulty": "easy"},
            format="json",
        )
        self.assertEqual(generated.status_code, status.HTTP_201_CREATED)

        story_list = self.client.get("/api/stories/")
        self.assertEqual(story_list.status_code, status.HTTP_200_OK)
        self.assertEqual(
            {story["id"] for story in story_list.data},
            {self.story.id, generated.data["id"]},
        )

        own_detail = self.client.get(f"/api/stories/{self.story.id}/")
        other_detail = self.client.get(f"/api/stories/{self.other_story.id}/")
        self.assertEqual(own_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(other_detail.status_code, status.HTTP_404_NOT_FOUND)

    def test_parent_cannot_generate_list_or_retrieve_stories(self):
        self.client.force_authenticate(user=self.parent)

        generated = self.client.post(
            "/api/stories/generate/",
            {"topic": "space", "difficulty": "easy"},
            format="json",
        )
        story_list = self.client.get("/api/stories/")
        detail = self.client.get(f"/api/stories/{self.story.id}/")

        self.assertEqual(generated.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(story_list.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(detail.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_story_request_returns_401(self):
        client = APIClient()
        response = client.get("/api/stories/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_user_without_profile_gets_403(self):
        user_without_profile = User.objects.create_user(
            username="no-profile",
            password="testpass123",
        )
        self.client.force_authenticate(user=user_without_profile)

        response = self.client.get("/api/stories/")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

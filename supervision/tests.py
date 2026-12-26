from django.contrib.auth.models import User
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from unittest.mock import patch

from stories.models import Story, StoryPage
from users.models import StudentProfile
from .models import AdultStudentLink, InviteCode


class SupervisionRolePermissionTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.student_user = User.objects.create_user(username="student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student")
        self.parent_user = User.objects.create_user(username="parent", password="testpass123")
        self.parent_profile = StudentProfile.objects.create(user=self.parent_user, role="parent")
        self.other_student_user = User.objects.create_user(username="other-student", password="testpass123")
        self.other_student_profile = StudentProfile.objects.create(user=self.other_student_user, role="student")

    def test_student_can_generate_invite_code(self):
        self.client.force_authenticate(user=self.student_user)
        response = self.client.post("/api/supervision/invite-codes/", format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("code", response.data)
        self.assertIn("expires_at", response.data)
        self.assertEqual(InviteCode.objects.filter(student=self.student_profile).count(), 1)

    def test_parent_cannot_generate_invite_code(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.post("/api/supervision/invite-codes/", format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_call_adult_endpoints(self):
        self.client.force_authenticate(user=self.student_user)
        for url in [
            "/api/supervision/linked-students/",
            "/api/supervision/linked-students/1/",
            "/api/supervision/linked-students/1/stories/",
        ]:
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN, msg=url)

    def test_parent_cannot_call_student_endpoints(self):
        self.client.force_authenticate(user=self.parent_user)
        for url in [
            "/api/supervision/invite-codes/",
            "/api/supervision/linked-adults/",
        ]:
            method = self.client.post if "invite-codes" in url else self.client.get
            response = method(url, format="json")
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN, msg=url)


class InviteCodeLinkingTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.student_user = User.objects.create_user(username="student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student")
        self.parent_user = User.objects.create_user(username="parent", password="testpass123")
        self.parent_profile = StudentProfile.objects.create(user=self.parent_user, role="parent")
        self.other_parent_user = User.objects.create_user(username="other-parent", password="testpass123")
        self.other_parent_profile = StudentProfile.objects.create(user=self.other_parent_user, role="parent")

    def _make_code(self, expired=False, used=False):
        code = InviteCode.objects.create(student=self.student_profile)
        if expired:
            code.expires_at = timezone.now() - timezone.timedelta(hours=1)
            code.save(update_fields=["expires_at"])
        if used:
            code.used_at = timezone.now()
            code.used_by = self.other_parent_profile
            code.save(update_fields=["used_at", "used_by"])
        return code

    def test_valid_code_links_adult_to_student(self):
        code = self._make_code()
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["student"]["id"], self.student_profile.pk)
        self.assertTrue(AdultStudentLink.objects.filter(adult=self.parent_profile, student=self.student_profile).exists())

    def test_wrong_code_returns_same_error(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.post("/api/supervision/link/", {"code": "ZZZZZZZZ"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Invalid or expired invite code.")

    def test_expired_code_returns_same_error(self):
        code = self._make_code(expired=True)
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Invalid or expired invite code.")

    def test_used_code_returns_same_error(self):
        code = self._make_code(used=True)
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Invalid or expired invite code.")

    def test_code_works_once(self):
        code = self._make_code()
        self.client.force_authenticate(user=self.parent_user)
        first = self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        # second attempt with same code (even by another adult) fails
        self.client.force_authenticate(user=self.other_parent_user)
        second = self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(AdultStudentLink.objects.filter(student=self.student_profile).count(), 1)

    def test_one_adult_many_students(self):
        other_student_user = User.objects.create_user(username="student2", password="testpass123")
        other_student_profile = StudentProfile.objects.create(user=other_student_user, role="student")
        code1 = InviteCode.objects.create(student=self.student_profile)
        code2 = InviteCode.objects.create(student=other_student_profile)
        self.client.force_authenticate(user=self.parent_user)
        r1 = self.client.post("/api/supervision/link/", {"code": code1.code}, format="json")
        r2 = self.client.post("/api/supervision/link/", {"code": code2.code}, format="json")
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(AdultStudentLink.objects.filter(adult=self.parent_profile).count(), 2)

    def test_student_several_adults(self):
        code = self._make_code()
        # generate a second code for same student
        code2 = InviteCode.objects.create(student=self.student_profile)
        self.client.force_authenticate(user=self.parent_user)
        self.client.post("/api/supervision/link/", {"code": code.code}, format="json")
        self.client.force_authenticate(user=self.other_parent_user)
        self.client.post("/api/supervision/link/", {"code": code2.code}, format="json")
        self.assertEqual(AdultStudentLink.objects.filter(student=self.student_profile).count(), 2)


class AdultReadOnlyViewingTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.student_user = User.objects.create_user(username="student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student")
        self.parent_user = User.objects.create_user(username="parent", password="testpass123")
        self.parent_profile = StudentProfile.objects.create(user=self.parent_user, role="parent")
        self.other_student_user = User.objects.create_user(username="other-student", password="testpass123")
        self.other_student_profile = StudentProfile.objects.create(user=self.other_student_user, role="student")

        # link parent to student
        AdultStudentLink.objects.create(adult=self.parent_profile, student=self.student_profile)

        # story + pages + quiz attempt for student
        self.story = Story.objects.create(
            student=self.student_profile, title="Student Story", topic="space", difficulty="easy"
        )
        StoryPage.objects.create(story=self.story, page_number=1, text="Hello")
        from quizzes.models import Quiz, QuizAttempt
        self.quiz = Quiz.objects.create(story=self.story)
        self.attempt = QuizAttempt.objects.create(quiz=self.quiz, student=self.student_profile, score=80, time_taken_sec=42)

    def test_adult_sees_linked_students(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.get("/api/supervision/linked-students/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["username"], "student")

    def test_adult_views_student_stories(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/stories/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["title"], "Student Story")

    def test_adult_views_single_story_with_pages(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/stories/{self.story.pk}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["title"], "Student Story")
        self.assertEqual(len(response.data["pages"]), 1)

    def test_adult_views_quiz_attempts_with_date_and_time(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/quiz-attempts/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["score"], 80)
        self.assertEqual(response.data[0]["time_taken_sec"], 42)
        self.assertIn("submitted_at", response.data[0])

    def test_unlinked_adult_gets_404(self):
        self.client.force_authenticate(user=self.parent_user)
        url = f"/api/supervision/linked-students/{self.other_student_profile.pk}/stories/"
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_access_after_unlinking_is_404(self):
        AdultStudentLink.objects.filter(adult=self.parent_profile, student=self.student_profile).delete()
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/stories/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_student_linked_adults_list_and_unlink(self):
        self.client.force_authenticate(user=self.student_user)
        # list
        response = self.client.get("/api/supervision/linked-adults/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["username"], "parent")
        # unlink
        del_response = self.client.delete(f"/api/supervision/linked-adults/{self.parent_profile.pk}/")
        self.assertEqual(del_response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(AdultStudentLink.objects.filter(adult=self.parent_profile, student=self.student_profile).exists())

    def test_adult_unlink_student(self):
        self.client.force_authenticate(user=self.parent_user)
        response = self.client.delete(f"/api/supervision/linked-students/{self.student_profile.pk}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(AdultStudentLink.objects.filter(adult=self.parent_profile, student=self.student_profile).exists())

    def test_viewing_does_not_call_gemini_or_cloudflare(self):
        with patch("stories.views.generate_image") as mock_img, patch("ai.gemini_client.generate_json") as mock_gen:
            self.client.force_authenticate(user=self.parent_user)
            self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/stories/")
            self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/stories/{self.story.pk}/")
            self.client.get(f"/api/supervision/linked-students/{self.student_profile.pk}/quiz-attempts/")
            mock_img.assert_not_called()
            mock_gen.assert_not_called()


class InviteCodeThrottleTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.student_user = User.objects.create_user(username="throttle-student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student")
        self.parent_user = User.objects.create_user(username="throttle-parent", password="testpass123")
        self.parent_profile = StudentProfile.objects.create(user=self.parent_user, role="parent")

    def test_invite_code_entry_throttle(self):
        code = InviteCode.objects.create(student=self.student_profile)
        self.client.force_authenticate(user=self.parent_user)
        with self.settings(INVITE_CODE_ENTRY_RATE="1/hour"):
            first = self.client.post("/api/supervision/link/", {"code": "WRONGCODE"}, format="json")
            second = self.client.post("/api/supervision/link/", {"code": "WRONGCODE"}, format="json")
        self.assertEqual(first.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(second.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn("Too many attempts", second.data["detail"])

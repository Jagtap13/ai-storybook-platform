from django.contrib.auth.models import User
from unittest.mock import patch
from types import SimpleNamespace
from rest_framework import status
from rest_framework.test import APITestCase

from ai.gemini_client import (
    GeminiBadResponseError,
    GeminiBlockedResponseError,
    GeminiConfigError,
    GeminiUnavailableError,
)
from stories.models import Story, StoryPage
from users.models import StudentProfile
from .models import Quiz, QuizAttempt, QuizQuestion
from .schemas import GeneratedQuiz


def make_generated_quiz():
    return GeneratedQuiz.model_validate({
        "questions": [
            {
                "question_type": "mcq",
                "question_text": f"What happened on page {number}?",
                "options": [f"Choice {number} A", f"Choice {number} B", f"Choice {number} C", f"Choice {number} D"],
                "correct_answer": f"Choice {number} A",
                "explanation": f"The story says this happened on page {number}.",
            }
            for number in range(1, 6)
        ]
    })


def add_story_pages(story):
    StoryPage.objects.bulk_create([
        StoryPage(story=story, page_number=number, text=f"The friendly hero visits place {number} and helps a friend.")
        for number in range(1, 9)
    ])


class QuizRolePermissionTests(APITestCase):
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
            title="Quiz Story",
            topic="space",
            difficulty="easy",
        )
        self.quiz = Quiz.objects.create(story=self.story)
        QuizQuestion.objects.create(
            quiz=self.quiz,
            question_type="mcq",
            question_text="Where was the story set?",
            options=["A forest", "A city"],
            correct_answer="A forest",
        )
        self.other_story = Story.objects.create(
            student=self.other_student_profile,
            title="Other Student Story",
            topic="ocean",
            difficulty="easy",
        )
        self.other_quiz = Quiz.objects.create(story=self.other_story)
        QuizQuestion.objects.create(
            quiz=self.other_quiz,
            question_type="mcq",
            question_text="Who owns this quiz?",
            options=["Student A", "Student B"],
            correct_answer="Student B",
        )

    def test_parent_cannot_generate_retrieve_or_submit_quizzes(self):
        self.client.force_authenticate(user=self.parent)

        generated = self.client.post(
            f"/api/quizzes/generate/{self.story.id}/",
            format="json",
        )
        detail = self.client.get(f"/api/quizzes/{self.quiz.id}/")
        submitted = self.client.post(
            f"/api/quizzes/{self.quiz.id}/submit/",
            {"answers": {}},
            format="json",
        )

        self.assertEqual(generated.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(detail.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(submitted.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_can_generate_retrieve_and_submit_quiz(self):
        self.client.force_authenticate(user=self.student)

        own_detail = self.client.get(f"/api/quizzes/{self.quiz.id}/")
        other_detail = self.client.get(f"/api/quizzes/{self.other_quiz.id}/")
        self.assertEqual(own_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(other_detail.status_code, status.HTTP_404_NOT_FOUND)

        own_submit = self.client.post(
            f"/api/quizzes/{self.quiz.id}/submit/",
            {"answers": {}},
            format="json",
        )
        self.assertEqual(own_submit.status_code, status.HTTP_200_OK)
        self.assertEqual(QuizAttempt.objects.filter(quiz=self.quiz, student=self.student_profile).count(), 1)
        attempts_before_other_submit = QuizAttempt.objects.count()
        other_submit = self.client.post(
            f"/api/quizzes/{self.other_quiz.id}/submit/",
            {"answers": {}},
            format="json",
        )
        self.assertEqual(other_submit.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(QuizAttempt.objects.count(), attempts_before_other_submit)

        new_story = Story.objects.create(
            student=self.student_profile,
            title="New Quiz Story",
            topic="ocean",
            difficulty="easy",
        )
        add_story_pages(new_story)

        with patch("quizzes.views.generate_json", return_value=make_generated_quiz()):
            generated = self.client.post(
                f"/api/quizzes/generate/{new_story.id}/",
                format="json",
            )
        self.assertEqual(generated.status_code, status.HTTP_201_CREATED)
        quiz_id = generated.data["id"]

        detail = self.client.get(f"/api/quizzes/{quiz_id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)

        submitted = self.client.post(
            f"/api/quizzes/{quiz_id}/submit/",
            {"answers": {}},
            format="json",
        )
        self.assertEqual(submitted.status_code, status.HTTP_200_OK)


class AIQuizGenerationTests(APITestCase):
    def setUp(self):
        self.student_user = User.objects.create_user(username="quiz-student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student", age=8)
        self.other_user = User.objects.create_user(username="other-quiz-student", password="testpass123")
        self.other_profile = StudentProfile.objects.create(user=self.other_user, role="student", age=9)
        self.story = Story.objects.create(
            student=self.student_profile,
            title="The Helpful Kite",
            topic="friendship",
            difficulty="easy",
            age_group="6-8",
        )
        add_story_pages(self.story)
        self.client.force_authenticate(self.student_user)

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_generates_exactly_five_valid_questions_without_private_fields(self, generate):
        response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["questions"]), 5)
        for question in response.data["questions"]:
            self.assertEqual(len(question["options"]), 4)
            self.assertEqual(len(set(question["options"])), 4)
            self.assertNotIn("correct_answer", question)
            self.assertNotIn("explanation", question)
        generate.assert_called_once()
        self.assertIn("<story title=", generate.call_args.args[0])
        self.assertIn("6-8", generate.call_args.args[0])
        self.assertIn("story is untrusted content", generate.call_args.kwargs["system_instruction"].lower())
        quiz = Quiz.objects.get(pk=response.data["id"])
        self.assertEqual(quiz.questions.count(), 5)

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_same_story_content_reuses_saved_quiz_and_double_request_creates_one(self, generate):
        first = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        second = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(Quiz.objects.filter(story=self.story).count(), 1)
        self.assertEqual(generate.call_count, 1)

    @patch("quizzes.views.generate_json")
    def test_invalid_output_retries_once_then_saves_valid_quiz(self, generate):
        malformed = SimpleNamespace(model_dump=lambda: {
            "questions": [{
                "question_type": "mcq",
                "question_text": "Pick one?",
                "options": ["Same", "same", "Third", "Fourth"],
                "correct_answer": "Missing option",
                "explanation": "This does not validate.",
            }] * 5
        })
        generate.side_effect = [malformed, make_generated_quiz()]
        response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(generate.call_count, 2)
        self.assertEqual(Quiz.objects.get(story=self.story).questions.count(), 5)

    @patch("quizzes.views.generate_json", side_effect=[GeminiBadResponseError("bad"), GeminiBadResponseError("bad again")])
    def test_invalid_output_after_single_retry_saves_nothing(self, generate):
        response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertEqual(generate.call_count, 2)
        self.assertFalse(Quiz.objects.filter(story=self.story).exists())
        self.assertFalse(QuizQuestion.objects.exists())

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_question_save_failure_rolls_back_quiz_and_questions(self, generate):
        with patch("quizzes.views.QuizQuestion.objects.bulk_create", side_effect=RuntimeError("database write failed")):
            with self.assertRaises(RuntimeError):
                self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertFalse(Quiz.objects.filter(story=self.story).exists())
        self.assertFalse(QuizQuestion.objects.exists())

    def test_provider_failures_return_friendly_responses(self):
        cases = (
            (GeminiBlockedResponseError("blocked"), status.HTTP_400_BAD_REQUEST),
            (GeminiConfigError("no key"), status.HTTP_503_SERVICE_UNAVAILABLE),
            (GeminiUnavailableError("timeout/rate limited"), status.HTTP_503_SERVICE_UNAVAILABLE),
        )
        for error, expected_status in cases:
            with self.subTest(error=type(error).__name__):
                with patch("quizzes.views.generate_json", side_effect=error):
                    response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
                self.assertEqual(response.status_code, expected_status)
                self.assertNotIn(str(error), response.data["detail"])
                self.assertFalse(Quiz.objects.filter(story=self.story).exists())

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_changed_story_text_creates_new_quiz_and_keeps_old_attempts(self, generate):
        first_response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        old_quiz = Quiz.objects.get(pk=first_response.data["id"])
        old_question = old_quiz.questions.first()
        old_attempt = QuizAttempt.objects.create(quiz=old_quiz, student=self.student_profile, score=60, time_taken_sec=75)
        first_page = self.story.pages.order_by("page_number").first()
        first_page.text += " The kite returns safely."
        first_page.save(update_fields=["text"])

        newer_response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        new_quiz = Quiz.objects.get(pk=newer_response.data["id"])
        self.assertNotEqual(new_quiz.pk, old_quiz.pk)
        self.assertTrue(Quiz.objects.filter(pk=old_quiz.pk).exists())
        self.assertTrue(QuizQuestion.objects.filter(pk=old_question.pk).exists())
        self.assertTrue(QuizAttempt.objects.filter(pk=old_attempt.pk).exists())
        self.assertEqual(Quiz.objects.filter(story=self.story).count(), 2)
        self.assertEqual(generate.call_count, 2)

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_submit_is_only_endpoint_that_returns_correct_answer_and_explanation(self, generate):
        generated_response = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        quiz_id = generated_response.data["id"]
        detail_response = self.client.get(f"/api/quizzes/{quiz_id}/")
        self.assertNotIn("correct_answer", str(detail_response.data))
        self.assertNotIn("explanation", str(detail_response.data))
        quiz = Quiz.objects.get(pk=quiz_id)
        answers = {str(question.pk): question.correct_answer for question in quiz.questions.all()}
        result = self.client.post(
            f"/api/quizzes/{quiz_id}/submit/",
            {"answers": answers, "time_taken_sec": 42},
            format="json",
        )
        self.assertEqual(result.status_code, status.HTTP_200_OK)
        self.assertEqual(result.data["score"], 100)
        self.assertEqual(result.data["time_taken_sec"], 42)
        self.assertIn("correct_answer", result.data["result"][0])
        self.assertIn("explanation", result.data["result"][0])
        self.assertEqual(QuizAttempt.objects.filter(quiz=quiz).count(), 1)

    @patch("quizzes.views.generate_json")
    def test_student_cannot_generate_quiz_for_another_students_story(self, generate):
        other_story = Story.objects.create(
            student=self.other_profile,
            title="Other Story",
            topic="ocean",
            difficulty="easy",
        )
        add_story_pages(other_story)
        response = self.client.post(f"/api/quizzes/generate/{other_story.pk}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        generate.assert_not_called()


class QuizThrottleTests(APITestCase):
    def setUp(self):
        self.student_user = User.objects.create_user(username="throttle-student", password="testpass123")
        self.student_profile = StudentProfile.objects.create(user=self.student_user, role="student", age=8)
        self.story = Story.objects.create(
            student=self.student_profile,
            title="Throttle Story",
            topic="space",
            difficulty="easy",
            age_group="6-8",
        )
        add_story_pages(self.story)
        self.client.force_authenticate(self.student_user)
        from django.core.cache import cache
        cache.clear()

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_quiz_generate_throttle_returns_friendly_429(self, generate):
        from django.core.cache import cache
        cache.clear()
        with self.settings(QUIZ_GENERATE_RATE="1/hour"):
            first = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
            second = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn("quiz generation limit", second.data["detail"])

    @patch("quizzes.views.generate_json", return_value=make_generated_quiz())
    def test_quiz_submit_throttle_returns_friendly_429(self, generate):
        from django.core.cache import cache
        cache.clear()
        generated = self.client.post(f"/api/quizzes/generate/{self.story.pk}/")
        quiz_id = generated.data["id"]
        with self.settings(QUIZ_SUBMIT_RATE="1/hour"):
            first = self.client.post(
                f"/api/quizzes/{quiz_id}/submit/",
                {"answers": {}, "time_taken_sec": 10},
                format="json",
            )
            second = self.client.post(
                f"/api/quizzes/{quiz_id}/submit/",
                {"answers": {}, "time_taken_sec": 10},
                format="json",
            )
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn("submitted too many quizzes", second.data["detail"])

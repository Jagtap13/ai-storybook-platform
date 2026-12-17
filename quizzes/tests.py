from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from stories.models import Story
from users.models import StudentProfile
from .models import Quiz, QuizAttempt, QuizQuestion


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

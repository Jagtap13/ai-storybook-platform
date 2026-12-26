import logging
import secrets
import string

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from stories.models import Story
from stories.serializers import StorySerializer
from users.models import StudentProfile
from users.permissions import IsParent, IsStudent
from quizzes.models import QuizAttempt
from quizzes.serializers import QuizAttemptSerializer

from .models import AdultStudentLink, InviteCode
from .serializers import (
    InviteCodeSerializer,
    LinkByCodeSerializer,
    LinkedAdultSerializer,
    LinkedStudentSerializer,
)
from .throttles import InviteCodeEntryThrottle, InviteCodeGenerateThrottle

logger = logging.getLogger(__name__)

INVALID_CODE_MESSAGE = "Invalid or expired invite code."


def _student_profile(request):
    return request.user.studentprofile


class InviteCodeGenerateView(APIView):
    permission_classes = [IsStudent]
    throttle_classes = []
    throttle_scope = "invite_code_generate"

    def post(self, request):
        student = _student_profile(request)
        throttle = InviteCodeGenerateThrottle()
        if not throttle.allow_request(request, self):
            wait = throttle.wait()
            response = Response(
                {"detail": "You've generated too many invite codes. Please try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
            if wait:
                response["Retry-After"] = str(max(1, int(wait)))
            return response

        code = InviteCode.objects.create(student=student)
        return Response(InviteCodeSerializer(code).data, status=status.HTTP_201_CREATED)


class LinkedAdultsListView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        student = _student_profile(request)
        links = AdultStudentLink.objects.filter(student=student).select_related("adult__user")
        data = [{"id": link.adult.pk, "username": link.adult.user.username} for link in links]
        return Response(LinkedAdultSerializer(data, many=True).data)


class UnlinkAdultView(APIView):
    permission_classes = [IsStudent]

    def delete(self, request, adult_id):
        student = _student_profile(request)
        link = AdultStudentLink.objects.filter(adult_id=adult_id, student=student).first()
        if not link:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        link.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LinkByCodeView(APIView):
    permission_classes = [IsParent]
    throttle_classes = []
    throttle_scope = "invite_code_entry"

    def post(self, request):
        adult = _student_profile(request)
        serializer = LinkByCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code_value = serializer.validated_data["code"]

        throttle = InviteCodeEntryThrottle()
        if not throttle.allow_request(request, self):
            wait = throttle.wait()
            response = Response(
                {"detail": "Too many attempts. Please try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
            if wait:
                response["Retry-After"] = str(max(1, int(wait)))
            return response

        invite = InviteCode.objects.filter(code=code_value).first()
        if not invite or not invite.is_valid:
            return Response({"detail": INVALID_CODE_MESSAGE}, status=status.HTTP_400_BAD_REQUEST)

        student = invite.student
        if student.role != "student":
            return Response({"detail": INVALID_CODE_MESSAGE}, status=status.HTTP_400_BAD_REQUEST)

        # Mark code used
        invite.used_at = timezone.now()
        invite.used_by = adult
        invite.save(update_fields=["used_at", "used_by"])

        # Create link (idempotent)
        AdultStudentLink.objects.get_or_create(adult=adult, student=student)

        return Response(
            {"student": {"id": student.pk, "username": student.user.username}},
            status=status.HTTP_201_CREATED,
        )


class LinkedStudentsListView(APIView):
    permission_classes = [IsParent]

    def get(self, request):
        adult = _student_profile(request)
        links = AdultStudentLink.objects.filter(adult=adult).select_related("student__user")
        data = [{"id": link.student.pk, "username": link.student.user.username} for link in links]
        return Response(LinkedStudentSerializer(data, many=True).data)


class UnlinkStudentView(APIView):
    permission_classes = [IsParent]

    def delete(self, request, student_id):
        adult = _student_profile(request)
        link = AdultStudentLink.objects.filter(adult=adult, student_id=student_id).first()
        if not link:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        link.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def _require_link(adult, student_id):
    """Return the student profile if linked, else None."""
    try:
        student = StudentProfile.objects.get(pk=student_id, role="student")
    except StudentProfile.DoesNotExist:
        return None
    if not AdultStudentLink.objects.filter(adult=adult, student=student).exists():
        return None
    return student


class AdultStudentStoriesView(APIView):
    permission_classes = [IsParent]

    def get(self, request, student_id):
        adult = _student_profile(request)
        student = _require_link(adult, student_id)
        if student is None:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        stories = Story.objects.filter(student=student).order_by("-created_at", "-id")
        return Response(StorySerializer(stories, many=True, context={"request": request}).data)


class AdultStudentStoryDetailView(APIView):
    permission_classes = [IsParent]

    def get(self, request, student_id, story_id):
        adult = _student_profile(request)
        student = _require_link(adult, student_id)
        if student is None:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        story = get_object_or_404(Story, pk=story_id, student=student)
        return Response(StorySerializer(story, context={"request": request}).data)


class AdultStudentQuizAttemptsView(APIView):
    permission_classes = [IsParent]

    def get(self, request, student_id):
        adult = _student_profile(request)
        student = _require_link(adult, student_id)
        if student is None:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        attempts = QuizAttempt.objects.filter(student=student).select_related("quiz__story").order_by("-submitted_at")
        return Response(QuizAttemptSerializer(attempts, many=True).data)

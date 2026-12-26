from rest_framework.permissions import BasePermission

from .models import StudentProfile


class IsStudent(BasePermission):
    message = "This action is only available to student accounts."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and StudentProfile.objects.filter(user=user, role="student").exists()
        )


class IsParent(BasePermission):
    message = "This action is only available to parent/teacher accounts."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and StudentProfile.objects.filter(user=user, role="parent").exists()
        )

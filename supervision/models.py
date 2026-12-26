import secrets
import string

from django.db import models
from django.utils import timezone

from users.models import StudentProfile


def _generate_code():
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(8))


class InviteCode(models.Model):
    code = models.CharField(max_length=12, unique=True, default=_generate_code, editable=False)
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name="invite_codes")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    used_by = models.ForeignKey(
        StudentProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="used_invite_codes",
    )

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = timezone.now() + timezone.timedelta(hours=24)
        super().save(*args, **kwargs)

    @property
    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()

    def __str__(self):
        return f"{self.code} ({self.student.user.username})"


class AdultStudentLink(models.Model):
    adult = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name="linked_students")
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name="linked_adults")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("adult", "student")

    def __str__(self):
        return f"{self.adult.user.username} <-> {self.student.user.username}"

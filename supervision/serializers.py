from rest_framework import serializers

from users.models import StudentProfile

from .models import AdultStudentLink, InviteCode


class InviteCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = InviteCode
        fields = ["code", "expires_at", "created_at"]


class LinkedAdultSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    username = serializers.CharField()


class LinkedStudentSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    username = serializers.CharField()


class LinkByCodeSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=12, trim_whitespace=True)

    def validate_code(self, value):
        return value.strip().upper()

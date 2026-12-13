from rest_framework import serializers
from .models import StudentProfile

class StudentProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = ['age', 'learning_level', 'favourite_topics']

    def validate_age(self, value):
        if value is not None and (value < 3 or value > 18):
            raise serializers.ValidationError("Age must be between 3 and 18.")
        return value

    def validate_favourite_topics(self, value):
        if not value or len(value) == 0:
            raise serializers.ValidationError("Select at least one topic.")
        return value

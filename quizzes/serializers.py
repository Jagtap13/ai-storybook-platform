from rest_framework import serializers
from .models import Quiz,QuizQuestion,QuizAttempt

class QuizSubmitSerializer(serializers.Serializer):
    answers = serializers.DictField(
        child=serializers.CharField(allow_blank=True, max_length=255),
        required=False,
        default=dict,
    )
    time_taken_sec = serializers.IntegerField(
        min_value=0,
        max_value=10800,
        required=False,
        default=0,
    )

class QuizQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizQuestion
        # Keep answer and explanation fields private until the server grades a submission.
        fields = ['id','question_type','question_text','options']

class QuizSerializer(serializers.ModelSerializer):
    questions = QuizQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = ['id','story','created_at','questions']

class QuizAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizAttempt
        fields = ['id', 'quiz', 'score', 'time_taken_sec', 'submitted_at']

from django.conf import settings
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle


class StoryGenerateThrottle(ScopedRateThrottle):
    """Use a named scope while letting operators tune its rate from project settings."""

    def get_rate(self):
        return settings.STORY_GENERATE_RATE


class ImageGenerateThrottle(SimpleRateThrottle):
    """Per-student daily quota; invoked only when generation is needed."""

    scope = "image_generate"

    def get_rate(self):
        return settings.IMAGE_GENERATE_DAILY_LIMIT

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": request.user.pk}


class QuizGenerateThrottle(ScopedRateThrottle):
    """Per-student hourly rate for generating new quizzes."""

    def get_rate(self):
        return settings.QUIZ_GENERATE_RATE


class QuizSubmitThrottle(ScopedRateThrottle):
    """Per-student hourly rate for submitting quiz attempts."""

    def get_rate(self):
        return settings.QUIZ_SUBMIT_RATE

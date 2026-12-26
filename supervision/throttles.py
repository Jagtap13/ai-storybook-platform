from django.conf import settings
from rest_framework.throttling import ScopedRateThrottle


class InviteCodeEntryThrottle(ScopedRateThrottle):
    """Rate-limit invite code entry attempts; same error for wrong/used/expired."""

    scope = "invite_code_entry"

    def get_rate(self):
        return getattr(settings, "INVITE_CODE_ENTRY_RATE", "10/hour")

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": request.user.pk}


class InviteCodeGenerateThrottle(ScopedRateThrottle):
    """Rate-limit invite code generation per student."""

    scope = "invite_code_generate"

    def get_rate(self):
        return getattr(settings, "INVITE_CODE_GENERATE_RATE", "5/day")

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": request.user.pk}

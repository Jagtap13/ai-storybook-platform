from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import StudentProfileUpdateSerializer


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = user.studentprofile
        return Response({
            'username': user.username,
            'email': user.email,
            'role': profile.role,
            'age': profile.age,
            'learning_level': profile.learning_level,
            'favourite_topics': profile.favourite_topics,
        })

    def patch(self, request):
        profile = request.user.studentprofile
        serializer = StudentProfileUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
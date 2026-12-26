from django.urls import path

from .views import (
    InviteCodeGenerateView,
    LinkByCodeView,
    LinkedAdultsListView,
    LinkedStudentsListView,
    AdultStudentStoriesView,
    AdultStudentStoryDetailView,
    AdultStudentQuizAttemptsView,
    UnlinkAdultView,
    UnlinkStudentView,
)

urlpatterns = [
    # Student-side
    path("invite-codes/", InviteCodeGenerateView.as_view(), name="invite-code-generate"),
    path("linked-adults/", LinkedAdultsListView.as_view(), name="linked-adults"),
    path("linked-adults/<int:adult_id>/", UnlinkAdultView.as_view(), name="unlink-adult"),
    # Adult-side
    path("link/", LinkByCodeView.as_view(), name="link-by-code"),
    path("linked-students/", LinkedStudentsListView.as_view(), name="linked-students"),
    path("linked-students/<int:student_id>/", UnlinkStudentView.as_view(), name="unlink-student"),
    path("linked-students/<int:student_id>/stories/", AdultStudentStoriesView.as_view(), name="linked-students-stories"),
    path("linked-students/<int:student_id>/stories/<int:story_id>/", AdultStudentStoryDetailView.as_view(), name="linked-student-story-detail"),
    path("linked-students/<int:student_id>/quiz-attempts/", AdultStudentQuizAttemptsView.as_view(), name="linked-student-quiz-attempts"),
]

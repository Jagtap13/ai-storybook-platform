from django.urls import path
from .views import StoryDetailView,StoryGenerateView,StoryListView,StoryPageImageView

urlpatterns = [
    path('generate/',StoryGenerateView.as_view(),name="story-generate"),
    path('pages/<int:page_id>/generate-image/',StoryPageImageView.as_view(),name="story-page-generate-image"),
    path('',StoryListView.as_view(),name="story-list"),
    path('<int:pk>/',StoryDetailView.as_view(),name="story-detail"),
]

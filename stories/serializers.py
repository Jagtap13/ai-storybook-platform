
from rest_framework import serializers
from .models import Story , StoryPage


AGE_GROUPS = ["3-5", "6-8", "9-12", "13-18"]
ART_STYLES = ["storybook watercolor", "soft cartoon", "paper cutout", "pencil and pastel"]


class StoryGenerateSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=1000, allow_blank=False, trim_whitespace=True)
    age_group = serializers.ChoiceField(choices=AGE_GROUPS, required=False, allow_blank=False)
    art_style = serializers.ChoiceField(choices=ART_STYLES, required=False, allow_blank=False)
    story_id = serializers.IntegerField(min_value=1, required=False)

class StoryPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoryPage
        fields = ['id','page_number','text','image_prompt','image','image_status']

class StorySerializer(serializers.ModelSerializer):
    pages = StoryPageSerializer(many=True, read_only=True)

    class Meta:
        model = Story
        fields = ['id','title','topic','difficulty','moral_theme','age_group','art_style','character_description','created_at','pages']

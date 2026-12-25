from pydantic import BaseModel, Field, field_validator, model_validator


class GeneratedPage(BaseModel):
    page_number: int = Field(ge=1, le=8)
    text: str = Field(min_length=1, max_length=5000)
    image_prompt: str = Field(min_length=1, max_length=2000)

    @field_validator("text", "image_prompt")
    @classmethod
    def nonblank(cls, value):
        if not value.strip():
            raise ValueError("Page content cannot be blank.")
        return value.strip()


class GeneratedStory(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    age_group: str = Field(min_length=1, max_length=50)
    art_style: str = Field(min_length=1, max_length=100)
    character_description: str = Field(min_length=1, max_length=1200)
    pages: list[GeneratedPage] = Field(min_length=8, max_length=8)

    @field_validator("title", "age_group", "art_style", "character_description")
    @classmethod
    def nonblank_fields(cls, value):
        if not value.strip():
            raise ValueError("Story fields cannot be blank.")
        return value.strip()

    @model_validator(mode="after")
    def validate_pages(self):
        if [page.page_number for page in self.pages] != list(range(1, 9)):
            raise ValueError("Story pages must be numbered from 1 to 8.")
        return self


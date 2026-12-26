from pydantic import BaseModel, Field, field_validator, model_validator


class GeneratedQuestion(BaseModel):
    question_type: str = "mcq"
    question_text: str = Field(min_length=1, max_length=1000)
    options: list[str] = Field(min_length=4, max_length=4)
    correct_answer: str = Field(min_length=1, max_length=255)
    explanation: str = Field(min_length=1, max_length=500)

    @field_validator("question_text", "correct_answer", "explanation")
    @classmethod
    def text_must_not_be_blank(cls, value):
        if not value.strip():
            raise ValueError("Question text cannot be blank.")
        return value.strip()

    @field_validator("options")
    @classmethod
    def options_must_be_distinct(cls, options):
        cleaned = [option.strip() for option in options]
        if any(not option for option in cleaned):
            raise ValueError("Answer options cannot be blank.")
        if len({option.casefold() for option in cleaned}) != 4:
            raise ValueError("Each question must have four different options.")
        return cleaned

    @model_validator(mode="after")
    def correct_answer_is_an_option(self):
        if self.correct_answer not in self.options:
            raise ValueError("The correct answer must be one of the options.")
        if self.question_type != "mcq":
            raise ValueError("Generated questions must be multiple choice.")
        return self


class GeneratedQuiz(BaseModel):
    questions: list[GeneratedQuestion] = Field(min_length=5, max_length=5)

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

RecordStatus = Literal["Active", "In Review", "Completed"]


class RecordBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=100, description="Record title")
    description: str = Field(
        ..., min_length=1, max_length=300, description="Record description"
    )
    category: str = Field(
        ..., min_length=1, max_length=60, description="Record category"
    )
    status: RecordStatus = Field(..., description="Current workflow status")

    @field_validator("title", "description", "category")
    @classmethod
    def strip_and_require_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field must not be empty or whitespace only")
        return cleaned


class RecordCreate(RecordBase):
    pass


class RecordUpdate(RecordBase):
    pass


class RecordResponse(RecordBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: str


class DeleteRecordResponse(BaseModel):
    message: str
    id: int

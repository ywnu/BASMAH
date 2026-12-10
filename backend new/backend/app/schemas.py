"""Request bodies for the write endpoints (FastAPI checks types, required fields and lengths)."""
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class _Body(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class ProjectCreate(_Body):
    project_name: str = Field(min_length=1, max_length=150)
    description: Optional[str] = None
    owner_id: int = Field(gt=0)


class SourceCreate(_Body):
    title: str = Field(min_length=1, max_length=200)
    url: Optional[str] = Field(default=None, max_length=500)
    source_type: str


class ClaimCreate(_Body):
    project_id: int = Field(gt=0)
    created_by: int = Field(gt=0)
    claim_text: str = Field(min_length=1)
    status: str = "Pending"


class ClaimUpdate(_Body):
    changed_by: int = Field(gt=0)
    claim_text: Optional[str] = Field(default=None, min_length=1)
    status: Optional[str] = None


class EvidenceCreate(_Body):
    claim_id: int = Field(gt=0)
    source_id: int = Field(gt=0)
    evidence_text: str = Field(min_length=1)
    evidence_type: str


class ReviewCreate(_Body):
    claim_id: int = Field(gt=0)
    reviewer_id: int = Field(gt=0)
    decision: str

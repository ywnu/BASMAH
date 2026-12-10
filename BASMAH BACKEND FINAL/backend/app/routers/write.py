"""Write endpoints (POST / PUT). No DELETE on purpose: the schema uses ON DELETE RESTRICT and history must be kept."""
from fastapi import APIRouter

from app import schemas, writes

router = APIRouter()


@router.post("/projects", status_code=201, tags=["projects"])
def create_project(body: schemas.ProjectCreate):
    return writes.create_project(body.project_name, body.description, body.owner_id)


@router.post("/sources", status_code=201, tags=["sources"])
def create_source(body: schemas.SourceCreate):
    return writes.create_source(body.title, body.url, body.source_type)


@router.post("/claims", status_code=201, tags=["claims"])
def create_claim(body: schemas.ClaimCreate):
    return writes.create_claim(body.project_id, body.created_by, body.claim_text, body.status)


@router.put("/claims/{claim_id}", tags=["claims"])
def update_claim(claim_id: int, body: schemas.ClaimUpdate):
    """Update the text and/or status. A changed text is saved in the version history."""
    return writes.update_claim(claim_id, body.changed_by, body.claim_text, body.status)


@router.post("/evidence", status_code=201, tags=["evidence"])
def create_evidence(body: schemas.EvidenceCreate):
    return writes.create_evidence(body.claim_id, body.source_id, body.evidence_text, body.evidence_type)


@router.post("/reviews", status_code=201, tags=["reviews"])
def create_review(body: schemas.ReviewCreate):
    """Only a Reviewer may record a decision, and not on their own claim."""
    return writes.create_review(body.claim_id, body.reviewer_id, body.decision)

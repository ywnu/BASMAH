"""Read-only endpoints (GET). All data comes from app/queries.py."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app import config, queries

router = APIRouter()


def _check_allowed(name, value, allowed):
    """422 if a filter value is not one of the allowed values."""
    if value is not None and value not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid {name} '{value}'. Allowed values: {', '.join(allowed)}",
        )


def _found(row, what, item_id):
    """404 if the item does not exist."""
    if row is None:
        raise HTTPException(status_code=404, detail=f"{what} {item_id} not found")
    return row


@router.get("/meta/allowed-values", tags=["meta"])
def allowed_values():
    """Allowed values for dropdowns (the values approved by the team; the schema enforces them with CHECK constraints)."""
    return {
        "claim_statuses": config.CLAIM_STATUSES,
        "evidence_types": config.EVIDENCE_TYPES,
        "review_decisions": config.REVIEW_DECISIONS,
        "user_roles": config.USER_ROLES,
        "source_types": config.SOURCE_TYPES,
    }


@router.get("/users", tags=["users"])
def list_users(
    role: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    _check_allowed("role", role, config.USER_ROLES)
    return queries.list_users(role, limit, offset)


@router.get("/projects", tags=["projects"])
def list_projects(
    search: Optional[str] = Query(None, description="Text in the project name or the owner's name"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    return queries.list_projects(search, limit, offset)


@router.get("/projects/{project_id}", tags=["projects"])
def get_project(project_id: int):
    return _found(queries.get_project(project_id), "Project", project_id)


@router.get("/claims", tags=["claims"])
def list_claims(
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    search: Optional[str] = Query(None, description="Text contained in the claim"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    _check_allowed("status", status, config.CLAIM_STATUSES)
    return queries.list_claims(project_id, status, search, limit, offset)


@router.get("/claims/{claim_id}", tags=["claims"])
def get_claim(claim_id: int):
    """One claim with its evidence, reviews and version history."""
    return _found(queries.get_claim(claim_id), "Claim", claim_id)


@router.get("/sources", tags=["sources"])
def list_sources(
    source_type: Optional[str] = None,
    search: Optional[str] = Query(None, description="Text contained in the source title"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    _check_allowed("source_type", source_type, config.SOURCE_TYPES)
    return queries.list_sources(source_type, search, limit, offset)


@router.get("/sources/{source_id}", tags=["sources"])
def get_source(source_id: int):
    return _found(queries.get_source(source_id), "Source", source_id)


@router.get("/evidence", tags=["evidence"])
def list_evidence(
    claim_id: Optional[int] = None,
    source_id: Optional[int] = None,
    evidence_type: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    _check_allowed("evidence_type", evidence_type, config.EVIDENCE_TYPES)
    return queries.list_evidence(claim_id, source_id, evidence_type, limit, offset)


@router.get("/reviews", tags=["reviews"])
def list_reviews(
    claim_id: Optional[int] = None,
    reviewer_id: Optional[int] = None,
    decision: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    _check_allowed("decision", decision, config.REVIEW_DECISIONS)
    return queries.list_reviews(claim_id, reviewer_id, decision, limit, offset)


@router.get("/versions", tags=["versions"])
def list_versions(
    claim_id: Optional[int] = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    return queries.list_versions(claim_id, limit, offset)


@router.get("/activity-logs", tags=["activity-logs"])
def list_activity_logs(
    user_id: Optional[int] = None,
    search: Optional[str] = Query(None, description="Text contained in the action"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """Audit trail, newest first. Meant for the admin dashboard (access control still to be decided)."""
    return queries.list_activity_logs(user_id, search, limit, offset)

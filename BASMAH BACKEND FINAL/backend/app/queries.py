"""All read-only SQL used by the API (kept separate from FastAPI so it is easy to test).

Rules:
- Table/column names are fixed text written here.
- Every value coming from a user is passed as a parameter (%s), never pasted into the SQL.
- JSON field names are snake_case (ClaimID -> claim_id) via "AS" aliases.
"""
from app import db

# ---------- column lists + FROM clauses ----------
USER_COLS = "UserID AS user_id, FullName AS full_name, Email AS email, Role AS role"
USER_FROM = "Users"

PROJECT_COLS = (
    "p.ProjectID AS project_id, p.ProjectName AS project_name, p.Description AS description, "
    "p.OwnerID AS owner_id, u.FullName AS owner_name, "
    "(SELECT COUNT(*) FROM Claims c WHERE c.ProjectID = p.ProjectID) AS claim_count"
)
PROJECT_FROM = "Projects p JOIN Users u ON u.UserID = p.OwnerID"

SOURCE_COLS = "SourceID AS source_id, Title AS title, URL AS url, SourceType AS source_type"
SOURCE_FROM = "Sources"

CLAIM_COLS = (
    "c.ClaimID AS claim_id, c.ProjectID AS project_id, p.ProjectName AS project_name, "
    "c.CreatedBy AS created_by, u.FullName AS created_by_name, "
    "c.ClaimText AS claim_text, c.Status AS status"
)
CLAIM_FROM = (
    "Claims c JOIN Projects p ON p.ProjectID = c.ProjectID "
    "JOIN Users u ON u.UserID = c.CreatedBy"
)

EVIDENCE_COLS = (
    "e.EvidenceID AS evidence_id, e.ClaimID AS claim_id, e.SourceID AS source_id, "
    "s.Title AS source_title, e.EvidenceText AS evidence_text, e.EvidenceType AS evidence_type"
)
EVIDENCE_FROM = "Evidence e JOIN Sources s ON s.SourceID = e.SourceID"

REVIEW_COLS = (
    "r.ReviewID AS review_id, r.ClaimID AS claim_id, r.ReviewerID AS reviewer_id, "
    "u.FullName AS reviewer_name, r.Decision AS decision, r.ReviewDate AS review_date"
)
REVIEW_FROM = "Reviews r JOIN Users u ON u.UserID = r.ReviewerID"

VERSION_COLS = (
    "v.VersionID AS version_id, v.ClaimID AS claim_id, v.ChangedBy AS changed_by, "
    "u.FullName AS changed_by_name, v.PreviousText AS previous_text, v.ChangedAt AS changed_at"
)
VERSION_FROM = "Versions v JOIN Users u ON u.UserID = v.ChangedBy"


# ---------- generic paginated list ----------
def _page(cols, from_sql, where, params, order_by, limit, offset):
    where_sql = (" WHERE " + " AND ".join(where)) if where else ""
    total = db.fetch_one(
        f"SELECT COUNT(*) AS total FROM {from_sql}{where_sql}", tuple(params)
    )["total"]
    items = db.fetch_all(
        f"SELECT {cols} FROM {from_sql}{where_sql} ORDER BY {order_by} LIMIT %s OFFSET %s",
        tuple(params) + (limit, offset),
    )
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ---------- users ----------
def list_users(role, limit, offset):
    where, params = [], []
    if role:
        where.append("Role = %s")
        params.append(role)
    return _page(USER_COLS, USER_FROM, where, params, "UserID", limit, offset)


# ---------- projects ----------
def list_projects(search, limit, offset):
    """search matches the project name OR the owner (researcher) name."""
    where, params = [], []
    if search:
        where.append("(p.ProjectName LIKE %s OR u.FullName LIKE %s)")
        params.extend([f"%{search}%", f"%{search}%"])
    return _page(PROJECT_COLS, PROJECT_FROM, where, params, "p.ProjectID", limit, offset)


def get_project(project_id):
    return db.fetch_one(
        f"SELECT {PROJECT_COLS} FROM {PROJECT_FROM} WHERE p.ProjectID = %s", (project_id,)
    )


# ---------- sources ----------
def list_sources(source_type, search, limit, offset):
    where, params = [], []
    if source_type:
        where.append("SourceType = %s")
        params.append(source_type)
    if search:
        where.append("Title LIKE %s")
        params.append(f"%{search}%")
    return _page(SOURCE_COLS, SOURCE_FROM, where, params, "SourceID", limit, offset)


def get_source(source_id):
    return db.fetch_one(
        f"SELECT {SOURCE_COLS} FROM {SOURCE_FROM} WHERE SourceID = %s", (source_id,)
    )


# ---------- claims ----------
def list_claims(project_id, status, search, limit, offset):
    where, params = [], []
    if project_id is not None:
        where.append("c.ProjectID = %s")
        params.append(project_id)
    if status:
        where.append("c.Status = %s")
        params.append(status)
    if search:
        where.append("c.ClaimText LIKE %s")
        params.append(f"%{search}%")
    return _page(CLAIM_COLS, CLAIM_FROM, where, params, "c.ClaimID", limit, offset)


def get_claim(claim_id):
    """One claim with its evidence, reviews and version history."""
    claim = db.fetch_one(
        f"SELECT {CLAIM_COLS} FROM {CLAIM_FROM} WHERE c.ClaimID = %s", (claim_id,)
    )
    if claim is None:
        return None
    claim["evidence"] = db.fetch_all(
        f"SELECT {EVIDENCE_COLS} FROM {EVIDENCE_FROM} WHERE e.ClaimID = %s ORDER BY e.EvidenceID",
        (claim_id,),
    )
    claim["reviews"] = db.fetch_all(
        f"SELECT {REVIEW_COLS} FROM {REVIEW_FROM} WHERE r.ClaimID = %s ORDER BY r.ReviewID",
        (claim_id,),
    )
    claim["versions"] = db.fetch_all(
        f"SELECT {VERSION_COLS} FROM {VERSION_FROM} WHERE v.ClaimID = %s "
        "ORDER BY v.ChangedAt, v.VersionID",
        (claim_id,),
    )
    return claim


# ---------- evidence ----------
def list_evidence(claim_id, source_id, evidence_type, limit, offset):
    where, params = [], []
    if claim_id is not None:
        where.append("e.ClaimID = %s")
        params.append(claim_id)
    if source_id is not None:
        where.append("e.SourceID = %s")
        params.append(source_id)
    if evidence_type:
        where.append("e.EvidenceType = %s")
        params.append(evidence_type)
    return _page(EVIDENCE_COLS, EVIDENCE_FROM, where, params, "e.EvidenceID", limit, offset)


# ---------- reviews ----------
def list_reviews(claim_id, reviewer_id, decision, limit, offset):
    where, params = [], []
    if claim_id is not None:
        where.append("r.ClaimID = %s")
        params.append(claim_id)
    if reviewer_id is not None:
        where.append("r.ReviewerID = %s")
        params.append(reviewer_id)
    if decision:
        where.append("r.Decision = %s")
        params.append(decision)
    return _page(REVIEW_COLS, REVIEW_FROM, where, params, "r.ReviewID", limit, offset)


# ---------- versions ----------
def list_versions(claim_id, limit, offset):
    where, params = [], []
    if claim_id is not None:
        where.append("v.ClaimID = %s")
        params.append(claim_id)
    return _page(VERSION_COLS, VERSION_FROM, where, params, "v.ChangedAt, v.VersionID", limit, offset)


# ---------- activity logs (audit trail, newest first) ----------
LOG_COLS = (
    "l.LogID AS log_id, l.UserID AS user_id, u.FullName AS user_name, "
    "l.Action AS action, l.ActionDate AS action_date"
)
LOG_FROM = "ActivityLogs l JOIN Users u ON u.UserID = l.UserID"


def list_activity_logs(user_id, search, limit, offset):
    where, params = [], []
    if user_id is not None:
        where.append("l.UserID = %s")
        params.append(user_id)
    if search:
        where.append("l.Action LIKE %s")
        params.append(f"%{search}%")
    return _page(LOG_COLS, LOG_FROM, where, params, "l.ActionDate DESC, l.LogID DESC", limit, offset)


# ---------- single rows (used after an insert) ----------
def get_evidence(evidence_id):
    return db.fetch_one(
        f"SELECT {EVIDENCE_COLS} FROM {EVIDENCE_FROM} WHERE e.EvidenceID = %s", (evidence_id,)
    )


def get_review(review_id):
    return db.fetch_one(
        f"SELECT {REVIEW_COLS} FROM {REVIEW_FROM} WHERE r.ReviewID = %s", (review_id,)
    )

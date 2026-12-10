"""All INSERT / UPDATE statements used by the API.

Authentication option A (prototype): the request says who is acting (created_by, changed_by, reviewer_id)
and the API checks that this user exists and has the right role. This is NOT real login.

Every value is passed as a parameter (%s). Each operation runs in ONE transaction.
The functions raise the three errors below; app/main.py turns them into 404 / 403 / 422.
"""
from app import config, db, queries


class NotFoundError(Exception):
    """A referenced row does not exist -> 404."""


class PermissionDeniedError(Exception):
    """The acting user is not allowed to do this -> 403."""


class InvalidInputError(Exception):
    """A value is not allowed or required data is missing -> 422."""


def _check_allowed(name, value, allowed):
    if value not in allowed:
        raise InvalidInputError(f"Invalid {name} '{value}'. Allowed values: {', '.join(allowed)}")


def _exists(cur, sql, params, message):
    cur.execute(sql, params)
    row = cur.fetchone()
    if row is None:
        raise NotFoundError(message)
    return row


def _user(cur, user_id):
    return _exists(cur, "SELECT UserID, Role FROM Users WHERE UserID = %s", (user_id,), f"User {user_id} not found")


# ---------- projects ----------
def create_project(project_name, description, owner_id):
    with db.transaction() as cur:
        _user(cur, owner_id)
        cur.execute(
            "INSERT INTO Projects (ProjectName, Description, OwnerID) VALUES (%s, %s, %s)",
            (project_name, description, owner_id),
        )
        new_id = cur.lastrowid
    return queries.get_project(new_id)


# ---------- sources ----------
def create_source(title, url, source_type):
    _check_allowed("source_type", source_type, config.SOURCE_TYPES)
    with db.transaction() as cur:
        cur.execute(
            "INSERT INTO Sources (Title, URL, SourceType) VALUES (%s, %s, %s)",
            (title, url, source_type),
        )
        new_id = cur.lastrowid
    return queries.get_source(new_id)


# ---------- claims ----------
def create_claim(project_id, created_by, claim_text, status):
    _check_allowed("status", status, config.CLAIM_STATUSES)
    with db.transaction() as cur:
        _exists(cur, "SELECT ProjectID FROM Projects WHERE ProjectID = %s", (project_id,), f"Project {project_id} not found")
        _user(cur, created_by)
        cur.execute(
            "INSERT INTO Claims (ProjectID, CreatedBy, ClaimText, Status) VALUES (%s, %s, %s, %s)",
            (project_id, created_by, claim_text, status),
        )
        new_id = cur.lastrowid
    return queries.get_claim(new_id)


def update_claim(claim_id, changed_by, claim_text, status):
    """Change the text and/or the status of a claim.

    If the text changes, the OLD text is saved in Versions (PreviousText) in the same transaction.
    """
    if claim_text is None and status is None:
        raise InvalidInputError("Send claim_text and/or status to update")
    if status is not None:
        _check_allowed("status", status, config.CLAIM_STATUSES)
    with db.transaction() as cur:
        # FOR UPDATE locks the row, so two people editing the same claim cannot overwrite each other silently
        claim = _exists(
            cur,
            "SELECT ClaimID, ClaimText, Status FROM Claims WHERE ClaimID = %s FOR UPDATE",
            (claim_id,),
            f"Claim {claim_id} not found",
        )
        _user(cur, changed_by)
        if claim_text is not None and claim_text != claim["ClaimText"]:
            cur.execute(
                "INSERT INTO Versions (ClaimID, ChangedBy, PreviousText, ChangedAt) VALUES (%s, %s, %s, NOW())",
                (claim_id, changed_by, claim["ClaimText"]),
            )
        sets, params = [], []
        if claim_text is not None:
            sets.append("ClaimText = %s")
            params.append(claim_text)
        if status is not None:
            sets.append("Status = %s")
            params.append(status)
        cur.execute(f"UPDATE Claims SET {', '.join(sets)} WHERE ClaimID = %s", tuple(params) + (claim_id,))
    return queries.get_claim(claim_id)


# ---------- evidence ----------
def create_evidence(claim_id, source_id, evidence_text, evidence_type):
    _check_allowed("evidence_type", evidence_type, config.EVIDENCE_TYPES)
    with db.transaction() as cur:
        _exists(cur, "SELECT ClaimID FROM Claims WHERE ClaimID = %s", (claim_id,), f"Claim {claim_id} not found")
        _exists(cur, "SELECT SourceID FROM Sources WHERE SourceID = %s", (source_id,), f"Source {source_id} not found")
        cur.execute(
            "INSERT INTO Evidence (ClaimID, SourceID, EvidenceText, EvidenceType) VALUES (%s, %s, %s, %s)",
            (claim_id, source_id, evidence_text, evidence_type),
        )
        new_id = cur.lastrowid
    return queries.get_evidence(new_id)


# ---------- reviews ----------
def create_review(claim_id, reviewer_id, decision):
    """Only a user with the Reviewer role may record a decision, and never on their own claim."""
    _check_allowed("decision", decision, config.REVIEW_DECISIONS)
    with db.transaction() as cur:
        claim = _exists(cur, "SELECT ClaimID, CreatedBy FROM Claims WHERE ClaimID = %s", (claim_id,), f"Claim {claim_id} not found")
        reviewer = _user(cur, reviewer_id)
        if reviewer["Role"] != "Reviewer":
            raise PermissionDeniedError("Only a user with the Reviewer role can record a decision")
        if reviewer["UserID"] == claim["CreatedBy"]:
            raise PermissionDeniedError("A reviewer cannot review their own claim")
        cur.execute(
            "INSERT INTO Reviews (ClaimID, ReviewerID, Decision, ReviewDate) VALUES (%s, %s, %s, NOW())",
            (claim_id, reviewer_id, decision),
        )
        new_id = cur.lastrowid
    return queries.get_review(new_id)

# BASMAH API – endpoint contract (local prototype)

Status: **read endpoints implemented** (v0.3: added project search and `GET /activity-logs` after Diyam's review); write endpoints are a **proposal** (not built yet).
The API runs locally only (not deployed). Data comes from the MySQL database `BASMAH` (Jumanah's schema).
Interactive documentation while the server runs: `http://127.0.0.1:8000/docs`.

## Conventions
- Base URL (local): `http://127.0.0.1:8000`
- JSON field names are `snake_case` (`ClaimID` in the database -> `claim_id` in JSON).
- Dates are ISO text, e.g. `2026-10-01T10:00:00`.
- Lists are paginated and always have this shape:
```json
{"items": [ ... ], "total": 12, "limit": 20, "offset": 0}
```
  `limit` (1–100, default 20) and `offset` (default 0) are query parameters on every list endpoint.
- Errors always look like `{"detail": "..."}`:

| Code | Meaning |
|---|---|
| 404 | The item does not exist (e.g. `/claims/9999`) |
| 422 | Invalid input (unknown filter value, bad `limit`, missing field) |
| 503 | Database not reachable |

- **Allowed values are provisional** (the schema does not fix them yet). Frontend dropdowns should load them from
  `GET /meta/allowed-values` instead of hard-coding them, so they can change in one place.

## Read endpoints (implemented)

| Method & path | Filters (query parameters) | Returns |
|---|---|---|
| `GET /meta/allowed-values` | – | Allowed values for status, evidence type, decision, role, source type |
| `GET /users` | `role` | Users (id, name, email, role) |
| `GET /projects` | `search` (text in the project name **or** the owner's name) | Projects with owner name and `claim_count` |
| `GET /projects/{project_id}` | – | One project |
| `GET /claims` | `project_id`, `status`, `search` (text inside the claim) | Claims with project and creator names |
| `GET /claims/{claim_id}` | – | One claim **with** its `evidence`, `reviews` and `versions` |
| `GET /sources` | `source_type`, `search` (text inside the title) | Sources |
| `GET /sources/{source_id}` | – | One source |
| `GET /evidence` | `claim_id`, `source_id`, `evidence_type` | Evidence with source title |
| `GET /reviews` | `claim_id`, `reviewer_id`, `decision` | Reviews with reviewer name |
| `GET /versions` | `claim_id` | Version history (`previous_text` = text before the edit) |
| `GET /activity-logs` | `user_id`, `search` (text in the action) | Audit trail, newest first (for the admin dashboard). Empty until Bayader's trigger writes rows |

### Example: `GET /claims?status=Verified&limit=2`
```json
{
  "items": [
    {
      "claim_id": 2,
      "project_id": 1,
      "project_name": "Health Myths Check",
      "created_by": 3,
      "created_by_name": "Aseel Alotaibi",
      "claim_text": "Adults need at least 7 hours of sleep per night.",
      "status": "Verified"
    },
    {
      "claim_id": 7,
      "project_id": 2,
      "project_name": "Science Facts Check",
      "created_by": 3,
      "created_by_name": "Aseel Alotaibi",
      "claim_text": "Water boils at 100 degrees Celsius at sea level.",
      "status": "Verified"
    }
  ],
  "total": 5,
  "limit": 2,
  "offset": 0
}
```

### Example: `GET /claims/1` (claim with evidence, reviews and versions)
```json
{
  "claim_id": 1,
  "project_id": 1,
  "project_name": "Health Myths Check",
  "created_by": 3,
  "created_by_name": "Aseel Alotaibi",
  "claim_text": "Vitamin C prevents the common cold.",
  "status": "Disputed",
  "evidence": [
    {
      "evidence_id": 1,
      "claim_id": 1,
      "source_id": 1,
      "source_title": "Vitamin C and the Common Cold: Review",
      "evidence_text": "Regular vitamin C did not reduce how often most people caught colds.",
      "evidence_type": "Study"
    },
    {
      "evidence_id": 2,
      "claim_id": 1,
      "source_id": 3,
      "source_title": "Social Media Health Tips (viral post)",
      "evidence_text": "Viral post says vitamin C stops every cold (no data given).",
      "evidence_type": "Social Media Post"
    }
  ],
  "reviews": [
    {
      "review_id": 1,
      "claim_id": 1,
      "reviewer_id": 4,
      "reviewer_name": "Hanan Almutairi",
      "decision": "NeedsMoreEvidence",
      "review_date": "2026-10-01T10:00:00"
    },
    {
      "review_id": 2,
      "claim_id": 1,
      "reviewer_id": 5,
      "reviewer_name": "Bayader Alotaibi",
      "decision": "Reject",
      "review_date": "2026-10-01T11:00:00"
    }
  ],
  "versions": [
    {
      "version_id": 1,
      "claim_id": 1,
      "changed_by": 3,
      "changed_by_name": "Aseel Alotaibi",
      "previous_text": "Vitamin C kills cold viruses.",
      "changed_at": "2026-09-22T10:00:00"
    },
    {
      "version_id": 2,
      "claim_id": 1,
      "changed_by": 3,
      "changed_by_name": "Aseel Alotaibi",
      "previous_text": "Vitamin C cures the common cold.",
      "changed_at": "2026-09-24T10:00:00"
    }
  ]
}
```

### Example: `GET /projects/1`
```json
{
  "project_id": 1,
  "project_name": "Health Myths Check",
  "description": "Verifying common health claims shared on social media.",
  "owner_id": 3,
  "owner_name": "Aseel Alotaibi",
  "claim_count": 4
}
```

### Example: `GET /projects?search=sara` (search by project name or researcher name; real response from the running server)
```json
{
  "items": [
    {
      "project_id": 2,
      "project_name": "Science Facts Check",
      "description": "Verifying popular science and space claims.",
      "owner_id": 6,
      "owner_name": "Sara Alshayea",
      "claim_count": 5
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```
The search is not case-sensitive and also matches the project name (e.g. `search=health` returns `Health Myths Check`).

### Example: `GET /evidence?claim_id=11`
```json
{
  "items": [
    {
      "evidence_id": 14,
      "claim_id": 11,
      "source_id": 7,
      "source_title": "Atlas of Countries and Capitals",
      "evidence_text": "Atlas lists Canberra as the capital of Australia.",
      "evidence_type": "Reference Data"
    },
    {
      "evidence_id": 15,
      "claim_id": 11,
      "source_id": 8,
      "source_title": "World Capitals Dataset",
      "evidence_text": "Dataset row: Australia - Canberra.",
      "evidence_type": "Reference Data"
    }
  ],
  "total": 2,
  "limit": 20,
  "offset": 0
}
```

### Example: error `GET /claims?status=Banana` -> 422
```json
{"detail": "Invalid status 'Banana'. Allowed values: Pending, Verified, Disputed, Rejected"}
```

### Example: error `GET /claims/9999` -> 404
```json
{"detail": "Claim 9999 not found"}
```

### Example: `GET /activity-logs?limit=1`
```json
{
  "items": [
    {"log_id": 2, "user_id": 4, "user_name": "Hanan Almutairi", "action": "INSERT Reviews 13", "action_date": "2026-11-22T11:00:00"}
  ],
  "total": 2,
  "limit": 1,
  "offset": 0
}
```
(The example values are illustrative: the real content depends on the audit trigger.)

## Write endpoints (proposal – to be confirmed by the team, not implemented yet)

There is no login in this prototype, so the request says who is acting (`created_by`, `changed_by`, `reviewer_id`).
There are **no DELETE endpoints**: the schema uses `ON DELETE RESTRICT` and evidence/review history must be preserved.

| Method & path | Request body | Success | Notes |
|---|---|---|---|
| `POST /projects` | `project_name`, `description` (optional), `owner_id` | 201 + project | `owner_id` must exist |
| `POST /sources` | `title`, `url` (optional), `source_type` | 201 + source | |
| `POST /claims` | `project_id`, `created_by`, `claim_text`, `status` (optional, default `Pending`) | 201 + claim | |
| `PUT /claims/{claim_id}` | `changed_by`, `claim_text` and/or `status` | 200 + claim | If `claim_text` changes, the old text is saved in `Versions.PreviousText` in the **same transaction** |
| `POST /evidence` | `claim_id`, `source_id`, `evidence_text`, `evidence_type` | 201 + evidence | |
| `POST /reviews` | `claim_id`, `reviewer_id`, `decision` | 201 + review | `ReviewDate` = now |

Write errors: **404** if a referenced id does not exist (claim, source, user…), **422** for a missing field or a value that
is not allowed, **409** reserved for conflicts. Inserts will fire Bayader's audit trigger on `ActivityLogs`.

### Example request: `POST /reviews`
```json
{"claim_id": 4, "reviewer_id": 4, "decision": "Approve"}
```

## Feedback from Diyam (frontend) and current position
| # | Point | Position |
|---|---|---|
| 1 | Search in `GET /projects` (project title or researcher name) | **Done** (`search` parameter) |
| 2 | Login and permissions (Guest / Researcher / Reviewer / Admin); backend should verify the user instead of trusting a user id from the frontend | **Needs a team decision** (see below). The prototype currently has no authentication |
| 3 | Comments and project publishing are not in the schema | **Needs Jumanah** before any change |
| 4 | Only a Reviewer may record a decision; a researcher must not review their own claim | Can be enforced in `POST /reviews` (reviewer's role must be `Reviewer`, and the reviewer must not be the claim's creator). To be confirmed |
| 5 | `GET /activity-logs` for the admin dashboard | **Done** (read-only) |

### Authentication options (decision needed before the write endpoints)
- **A. Prototype (no real login):** the request carries the acting user id and the API checks that user's role. Simple, but it is **not secure** because the id comes from the client. It must be documented as a limitation.
- **B. Real login:** needs a password hash column in `Users` (schema change by Jumanah), a login endpoint and tokens, so the API can identify the user itself. More work, and every endpoint must check the token.

## Open questions for the team
0. **Everyone:** choose option A or B for authentication (above) before the write endpoints are built.
1. **Jumanah / Diyam:** final allowed values for `Claims.Status`, `Evidence.EvidenceType`, `Reviews.Decision`, `Users.Role`, `Sources.SourceType`.
2. **Everyone:** should a review automatically change the claim status, or only the `PUT /claims/{id}` call?
3. **Diyam (frontend):** are these field names and shapes enough for the pages? Which extra filters or endpoints do you need?
4. **Bayader:** the audit trigger needs `ActivityLogs.UserID` (NOT NULL), so write requests always carry the acting user id. Is that what you expect?
5. **Jumanah:** any change to the schema (names, CHECK constraints, ON DELETE) after the freeze -> the API must be re-checked.

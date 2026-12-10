# BASMAH API – endpoint contract (local prototype)

Status: **read endpoints implemented** (v0.3: project search and `GET /activity-logs` after Diyam's review) and **write endpoints implemented in v0.4** (prototype: no real login, see the limitation in the write section).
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
| 403 | The acting user is not allowed (e.g. a non-Reviewer records a review) |
| 404 | The item does not exist (e.g. `/claims/9999`) |
| 422 | Invalid input (unknown value, bad `limit`, missing field) |
| 503 | Database not reachable |

- **Allowed values** are the values approved by the team and enforced by CHECK constraints in the schema. Frontend dropdowns should load them from
  `GET /meta/allowed-values` instead of hard-coding them, so a future change needs one edit only.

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

## Write endpoints (implemented in v0.4 – prototype, authentication option A)

**Important limitation:** there is **no real login** yet. The request says who is acting (`created_by`, `changed_by`, `reviewer_id`)
and the API checks that this user exists and has the right role. Because the id comes from the client, this is **not secure**.
It is meant for the demo; real authentication is a separate phase (see "Authentication options" below).
There are **no DELETE endpoints**: the schema uses `ON DELETE RESTRICT` and evidence/review history must be kept.
Every write runs in one database transaction. Successful creates return **201** and the created item (same shape as the read endpoints).

| Method & path | Request body | Success | Rules checked by the API |
|---|---|---|---|
| `POST /projects` | `project_name`, `description` (optional), `owner_id` | 201 + project | `owner_id` must exist (404) |
| `POST /sources` | `title`, `url` (optional), `source_type` | 201 + source | `source_type` must be an allowed value (422) |
| `POST /claims` | `project_id`, `created_by`, `claim_text`, `status` (optional, default `Pending`) | 201 + claim | project and user must exist (404); `status` allowed (422) |
| `PUT /claims/{claim_id}` | `changed_by`, `claim_text` and/or `status` | 200 + claim | claim and user must exist (404); at least one of text/status (422). If `claim_text` really changes, the **old text is saved in `Versions.PreviousText` in the same transaction**; the claim row is locked while editing (`FOR UPDATE`) |
| `POST /evidence` | `claim_id`, `source_id`, `evidence_text`, `evidence_type` | 201 + evidence | claim and source must exist (404); `evidence_type` allowed (422) |
| `POST /reviews` | `claim_id`, `reviewer_id`, `decision` | 201 + review | claim and reviewer must exist (404); `decision` allowed (422); **only a user with the `Reviewer` role may review (403)** and **never their own claim (403)**. `review_date` = now |

Error formats: a **missing field or wrong type** is rejected by FastAPI with 422 and a **list** in `detail`; a **rule/value problem** returns 422, 404 or 403 with a **text** `detail`
(for example `Invalid status 'Banana'. Allowed values: Pending, Verified, Disputed, Rejected`). If the database itself refuses a value (CHECK or foreign key) the API returns 422 `The database rejected these values.`

A review does **not** change the claim status automatically; the status is changed only with `PUT /claims/{id}` (open question 2 below).
Inserting a claim fires Bayader's audit trigger, so the claim's `created_by` must be a real user (it becomes `ActivityLogs.UserID`).

### Example: `POST /claims`  (request)
```json
{"project_id": 4, "created_by": 6, "claim_text": "Test claim text"}
```
Response **201**:
```json
{
  "claim_id": 13,
  "project_id": 4,
  "project_name": "Test Project",
  "created_by": 6,
  "created_by_name": "Sara Alshayea",
  "claim_text": "Test claim text",
  "status": "Pending",
  "evidence": [],
  "reviews": [],
  "versions": []
}
```

### Example: `PUT /claims/13`  (request)
```json
{"changed_by": 6, "claim_text": "Edited claim text"}
```
Response **200** (excerpt: the old text appears in `versions`):
```json
{
  "claim_id": 13,
  "claim_text": "Edited claim text",
  "status": "Disputed",
  "versions": [
    {
      "version_id": 6,
      "claim_id": 13,
      "changed_by": 6,
      "changed_by_name": "Sara Alshayea",
      "previous_text": "Test claim text",
      "changed_at": "2026-11-29T10:00:00"
    }
  ]
}
```

### Example: `POST /reviews`  (request) and response **201**
```json
{"claim_id": 13, "reviewer_id": 4, "decision": "Approve"}
```
```json
{
  "review_id": 13,
  "claim_id": 13,
  "reviewer_id": 4,
  "reviewer_name": "Hanan Almutairi",
  "decision": "Approve",
  "review_date": "2026-11-29T10:05:00"
}
```

### Example: error `POST /reviews` by a Researcher -> 403
```json
{"detail": "Only a user with the Reviewer role can record a decision"}
```

(The values in the examples are illustrative; timestamps are set by the database when the row is written.)

## Feedback from Diyam (frontend) and current position
| # | Point | Position |
|---|---|---|
| 1 | Search in `GET /projects` (project title or researcher name) | **Done** (`search` parameter) |
| 2 | Login and permissions (Guest / Researcher / Reviewer / Admin); backend should verify the user instead of trusting a user id from the frontend | **Prototype only (option A)**. `PasswordHash` now exists in the schema (NULL), but login is a separate phase if time allows |
| 3 | Comments and project publishing are not in the schema | **Needs Jumanah** before any change |
| 4 | Only a Reviewer may record a decision; a researcher must not review their own claim | **Done** in `POST /reviews` (role must be `Reviewer`, and not the claim's creator). Admins are not allowed to review; to be confirmed with the team |
| 5 | `GET /activity-logs` for the admin dashboard | **Done** (read-only) |

### Authentication options (option A is what the write endpoints use today)
- **A. Prototype (no real login):** the request carries the acting user id and the API checks that user's role. Simple, but it is **not secure** because the id comes from the client. It must be documented as a limitation.
- **B. Real login:** needs a password hash column in `Users` (schema change by Jumanah), a login endpoint and tokens, so the API can identify the user itself. More work, and every endpoint must check the token.

## Open questions for the team
0. **Everyone:** the write endpoints use option A. Do we build real login (option B) after the merge, or keep option A and document it as a limitation?
1. ~~Allowed values~~ **Closed:** the team approved the values for `Claims.Status`, `Evidence.EvidenceType`, `Reviews.Decision`, `Users.Role` and `Sources.SourceType`, and the schema enforces them with CHECK constraints.
2. **Everyone:** should a review automatically change the claim status, or only the `PUT /claims/{id}` call (current behaviour)?
6. **Everyone:** who may edit or create claims? Only the review rule is enforced today; any existing user may create or edit a claim.
3. **Diyam (frontend):** are these field names and shapes enough for the pages? Which extra filters or endpoints do you need?
4. **Bayader:** the audit trigger needs `ActivityLogs.UserID` (NOT NULL), so write requests always carry the acting user id. Is that what you expect?
5. **Jumanah:** any change to the schema (names, CHECK constraints, ON DELETE) after the freeze -> the API must be re-checked.

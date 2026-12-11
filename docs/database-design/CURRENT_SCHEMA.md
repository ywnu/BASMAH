# Current relational schema — 10 Dec 2026

Schema reference: [Jumanah’s DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql), reviewed 10 Dec 2026. Current implementation, not final team approval.

This crow's-foot diagram shows the current physical schema, including nullable PasswordHash; it matches the updated editable ERDPlus sources. Updated figures: [conceptual ERD](BASMAH-ER-Diagram-current.svg) and [relational schema](BASMAH-Relational-Schema-current.svg). The original PNGs are historical baseline images. Parent cardinality is exactly one for every child FK; child cardinality is zero or more. All 10 FKs are non-null and use RESTRICT/CASCADE.

```mermaid
erDiagram
    Users {
        INT UserID PK
        VARCHAR(100) FullName
        VARCHAR(150) Email UK
        VARCHAR(255) PasswordHash "nullable"
        VARCHAR(30) Role
    }
    Projects {
        INT ProjectID PK
        VARCHAR(150) ProjectName
        TEXT Description "nullable"
        INT OwnerID FK
    }
    Sources {
        INT SourceID PK
        VARCHAR(200) Title
        VARCHAR(500) URL "nullable"
        VARCHAR(50) SourceType
    }
    Claims {
        INT ClaimID PK
        INT ProjectID FK
        INT CreatedBy FK
        TEXT ClaimText
        VARCHAR(30) Status
    }
    Evidence {
        INT EvidenceID PK
        INT ClaimID FK
        INT SourceID FK
        TEXT EvidenceText
        VARCHAR(30) EvidenceType
    }
    Reviews {
        INT ReviewID PK
        INT ClaimID FK
        INT ReviewerID FK
        VARCHAR(30) Decision
        DATETIME ReviewDate
    }
    Versions {
        INT VersionID PK
        INT ClaimID FK
        INT ChangedBy FK
        TEXT PreviousText
        DATETIME ChangedAt
    }
    ActivityLogs {
        INT LogID PK
        INT UserID FK
        VARCHAR(100) Action
        DATETIME ActionDate
    }
    Users ||--o{ Projects : owns
    Projects ||--o{ Claims : contains
    Users ||--o{ Claims : creates
    Claims ||--o{ Evidence : has_evidence
    Sources ||--o{ Evidence : provides
    Claims ||--o{ Reviews : receives
    Users ||--o{ Reviews : performs
    Claims ||--o{ Versions : has_versions
    Users ||--o{ Versions : edits
    Users ||--o{ ActivityLogs : generates
```

## Domain CHECK constraints

| Column | Constraint | Values |
|---|---|---|
| Users.Role | ck_users_role | Admin, Researcher, Reviewer |
| Sources.SourceType | ck_sources_source_type | Article, Report, Website, Book, Dataset |
| Claims.Status | ck_claims_status | Pending, Verified, Disputed, Rejected |
| Evidence.EvidenceType | ck_evidence_evidence_type | Study, Expert Statement, Reference Data, Social Media Post |
| Reviews.Decision | ck_reviews_decision | Approve, Reject, NeedsMoreEvidence |

PasswordHash is not an authentication feature. No database or API changes are proposed here.

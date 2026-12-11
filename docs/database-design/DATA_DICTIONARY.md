# BASMAH — Data Dictionary

**Project:** Evidence & Source Tracking System  
**Owner:** Diyam — Database Design  
**Status:** Updated to the current schema-integration DDL; team approval of policy and domain values remains pending.

This dictionary documents 8 tables, 37 columns, 8 primary keys, 10 foreign keys and five domain CHECK constraints. Schema reference: [Jumanah’s DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql), reviewed 10 Dec 2026. Current implementation, not final team approval.

## Users

System users.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| UserID | INT | PK, AUTO_INCREMENT | Unique user identifier |
| FullName | VARCHAR(100) | NOT NULL | User full name |
| Email | VARCHAR(150) | NOT NULL, UNIQUE | User email |
| PasswordHash | VARCHAR(255) | NULL | Optional password hash; not exposed by the read API |
| Role | VARCHAR(30) | NOT NULL, CHECK | User role |

## Projects

Projects owned by users.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| ProjectID | INT | PK, AUTO_INCREMENT | Unique project identifier |
| ProjectName | VARCHAR(150) | NOT NULL | Project title |
| Description | TEXT | NULL | Optional project description |
| OwnerID | INT | FK → Users.UserID, NOT NULL | Project owner |

## Sources

Reference sources.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| SourceID | INT | PK, AUTO_INCREMENT | Unique source identifier |
| Title | VARCHAR(200) | NOT NULL | Source title |
| URL | VARCHAR(500) | NULL | Optional source URL |
| SourceType | VARCHAR(50) | NOT NULL, CHECK | Source category |

## Claims

Statements tracked within projects.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| ClaimID | INT | PK, AUTO_INCREMENT | Unique claim identifier |
| ProjectID | INT | FK → Projects.ProjectID, NOT NULL | Parent project |
| CreatedBy | INT | FK → Users.UserID, NOT NULL | Claim author |
| ClaimText | TEXT | NOT NULL | Claim statement |
| Status | VARCHAR(30) | NOT NULL, CHECK | Claim workflow status |

## Evidence

Evidence linked to claims and sources.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| EvidenceID | INT | PK, AUTO_INCREMENT | Unique evidence identifier |
| ClaimID | INT | FK → Claims.ClaimID, NOT NULL | Supported claim |
| SourceID | INT | FK → Sources.SourceID, NOT NULL | Evidence source |
| EvidenceText | TEXT | NOT NULL | Supporting excerpt or description |
| EvidenceType | VARCHAR(30) | NOT NULL, CHECK | Evidence category |

## Reviews

Claim review decisions.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| ReviewID | INT | PK, AUTO_INCREMENT | Unique review identifier |
| ClaimID | INT | FK → Claims.ClaimID, NOT NULL | Reviewed claim |
| ReviewerID | INT | FK → Users.UserID, NOT NULL | Reviewer |
| Decision | VARCHAR(30) | NOT NULL, CHECK | Review decision |
| ReviewDate | DATETIME | NOT NULL | Review timestamp |

## Versions

Claim edit history.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| VersionID | INT | PK, AUTO_INCREMENT | Unique version identifier |
| ClaimID | INT | FK → Claims.ClaimID, NOT NULL | Edited claim |
| ChangedBy | INT | FK → Users.UserID, NOT NULL | User making change |
| PreviousText | TEXT | NOT NULL | Prior claim text |
| ChangedAt | DATETIME | NOT NULL | Change timestamp |

## ActivityLogs

User action audit trail.

| Column | MySQL data type | Implemented constraints | Meaning |
|---|---|---|---|
| LogID | INT | PK, AUTO_INCREMENT | Unique log identifier |
| UserID | INT | FK → Users.UserID, NOT NULL | Actor |
| Action | VARCHAR(100) | NOT NULL | Action description |
| ActionDate | DATETIME | NOT NULL | Action timestamp |

## Implemented domain constraints

| Column | Constraint | Values |
|---|---|---|
| Users.Role | ck_users_role | Admin, Researcher, Reviewer |
| Sources.SourceType | ck_sources_source_type | Article, Report, Website, Book, Dataset |
| Claims.Status | ck_claims_status | Pending, Verified, Disputed, Rejected |
| Evidence.EvidenceType | ck_evidence_evidence_type | Study, Expert Statement, Reference Data, Social Media Post |
| Reviews.Decision | ck_reviews_decision | Approve, Reject, NeedsMoreEvidence |

All ten FKs currently use ON DELETE RESTRICT and ON UPDATE CASCADE. ActivityLogs.UserID is NOT NULL; the claim-insert trigger uses Claims.CreatedBy. No login is implemented; PasswordHash is optional and must never contain plaintext or be returned through the API. The team still needs to approve the five domains and FK rules, and decide whether authentication is in scope. No timestamp defaults are declared in this DDL.

**Validation:** Static comparison with the referenced DDL. Local migration and CHECK tests are reported in Jumanah's schema README; they were not rerun in this review.

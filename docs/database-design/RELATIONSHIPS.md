# BASMAH — Relationship Descriptions

**Project:** Evidence & Source Tracking System  
**Owner:** Diyam — Database Design  
**Status:** All ten relationships and their cardinalities match the current DDL and original ERDPlus source. Schema reference: [Jumanah’s DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql), reviewed 10 Dec 2026. Current implementation, not final team approval.

## Relationship inventory

All ten current foreign-key relationships are **one-to-many (1:N)** from the referenced parent entity to the referencing child entity. The child-side FK is currently `NOT NULL`; a parent may have zero or more children. These describe the current ERDPlus design and initial MySQL foreign-key structure.

| # | Parent (1) | Child (N) | Suggested ER label | Business meaning | FK implementation |
|---|---|---|---|---|---|
| 1 | Users | Projects | Owns | One user may own many projects; each project has one owner. | Projects.OwnerID → Users.UserID |
| 2 | Users | Claims | Creates | One user may create many claims; each claim has one creator. | Claims.CreatedBy → Users.UserID |
| 3 | Projects | Claims | Contains | One project may contain many claims; each claim belongs to one project. | Claims.ProjectID → Projects.ProjectID |
| 4 | Claims | Evidence | HasEvidence | One claim may have many evidence entries; each evidence entry refers to one claim. | Evidence.ClaimID → Claims.ClaimID |
| 5 | Sources | Evidence | Provides | One source may be referenced by many evidence entries; each evidence entry refers to one source. | Evidence.SourceID → Sources.SourceID |
| 6 | Claims | Reviews | Receives | One claim may receive many reviews; each review is for one claim. | Reviews.ClaimID → Claims.ClaimID |
| 7 | Users | Reviews | Performs | One user may perform many reviews; each review has one reviewer. | Reviews.ReviewerID → Users.UserID |
| 8 | Claims | Versions | HasVersions | One claim may have many version records; each version belongs to one claim. | Versions.ClaimID → Claims.ClaimID |
| 9 | Users | Versions | Changes | One user may make many changes; each version record identifies one user. | Versions.ChangedBy → Users.UserID |
| 10 | Users | ActivityLogs | Generates | One user may have many activity log records; each log currently refers to one user. | ActivityLogs.UserID → Users.UserID |

## Important conceptual relationship

`Claims` and `Sources` have a **many-to-many (M:N)** conceptual association resolved through the associative entity `Evidence`. `Evidence` has its own primary key (`EvidenceID`) and descriptive attributes (`EvidenceText`, `EvidenceType`). Thus the relational schema uses `Claims (1) → Evidence (N)` and `Sources (1) → Evidence (N)` rather than a direct FK between `Claims` and `Sources`.

## Participation and implementation notes

- With the implemented `NOT NULL` FKs, each child row must reference exactly one existing parent; a parent can have zero related child rows. This matches the current schema's non-null foreign keys.
- `Users` can play multiple roles (owner, creator, reviewer, editor, activity actor). These are distinct relationships and should be drawn separately.
- Do not confuse `Users → Reviews` (`Performs`) with `Claims → Reviews` (`Receives`): each review needs both a reviewer and a reviewed claim.
- `ActivityLogs.UserID` is NOT NULL in the current DDL; claim creation logs its creator.
- All ten FKs implement `ON DELETE RESTRICT` and `ON UPDATE CASCADE`; Hanan's policy still awaits final team approval.
- The approved ERD, data dictionary, and SQL DDL must use identical FK targets and cardinalities.

**Validation:** Jumanah reports creating the eight MySQL tables and testing foreign-key constraints. The trigger and FK actions have documented local tests, but final team approval and integrated replay remain pending.

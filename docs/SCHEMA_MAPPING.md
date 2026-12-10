# How my files were adapted to Jumanah's schema

My first version used a temporary schema I assumed from the plan. After receiving `01_create_tables.sql`
the three SQL files were rewritten. Main differences:

| Topic | Temporary schema | Official schema |
|---|---|---|
| Database | `basmah_db` | `BASMAH` |
| Naming | snake_case (`claim_id`) | PascalCase (`ClaimID`) |
| Dates | `created_at` on several tables | only `Reviews.ReviewDate` and `Versions.ChangedAt` |
| Sources | had `project_id`, publisher, date | only `Title`, `URL`, `SourceType` |
| Evidence | `stance` (Supports/Contradicts) | `EvidenceType` -> I used Study / Expert Statement / Reference Data / Social Media Post |
| Reviews | `verdict`, `comments` | `Decision`, `ReviewDate` (no comments) |
| Versions | `version_no`, `claim_text` | `PreviousText`, `ChangedAt` (no version number) |

Queries changed because of this: Q3 (no date -> order by ID), Q12 (no dates -> verified count),
Q14 and Q15 (no stance -> evidence type / Reject reviews), Q17 (no version number -> edit count).
Data-quality checks DQ1 and DQ4 were rewritten for the same reason.

## Decisions confirmed (28 Nov)
Jumanah reviewed the values used in my seed and the backend configuration and updated `01_create_tables.sql`:

| Item | Decision |
|---|---|
| `Users.Role` | Admin, Researcher, Reviewer (CHECK constraint) |
| `Claims.Status` | Pending, Verified, Disputed, Rejected (CHECK constraint) |
| `Reviews.Decision` | Approve, Reject, NeedsMoreEvidence (CHECK constraint) |
| `Evidence.EvidenceType` | Study, Expert Statement, Reference Data, Social Media Post (CHECK constraint) |
| `Sources.SourceType` | Article, Report, Website, Book, Dataset (CHECK constraint) |
| Foreign keys | All `ON DELETE RESTRICT` and `ON UPDATE CASCADE` |
| `ActivityLogs` | Unchanged: `(LogID, UserID, Action, ActionDate)`, `UserID` NOT NULL |
| `Users.PasswordHash` | Added as `VARCHAR(255) NULL`. It does **not** implement login: the seed does not fill it and the backend never returns it |

My seed, data-quality checks and queries needed **no change**: every value in the seed satisfies the new CHECK constraints.
Login and authentication are a separate optional phase if time allows.

## Still open
- Is `Versions.PreviousText` meant to store the text before the edit? (I assumed yes.)
- Jumanah's file marks the values as "pending final team review".

## Notes
- **Windows:** MySQL stores database/table names in lower case (`basmah`), so `USE BASMAH;` still works.
  On Mac/Linux names are case-sensitive, so the files use `BASMAH` exactly as in Jumanah's schema.
- **Updated schema:** `01_create_tables.sql` uses `CREATE TABLE IF NOT EXISTS`, so running it on an existing `BASMAH` changes nothing. For a clean rebuild run `DROP DATABASE BASMAH;` first. `02_migrate_existing_schema.sql` is only for databases built from the OLD schema (run once).
- **Audit trigger and Q19:** in the final run order (`RUN_ORDER`) the queries file `03_queries.sql` runs BEFORE Bayader's trigger script, so `ActivityLogs` stays empty during my queries. If Q19 (which inserts the disposable claim 9001) is ever run AFTER the trigger exists, it adds one row to `ActivityLogs` that the later DELETE does not remove; that is expected.
- **Re-running:** the schema file does not drop the database and the seed inserts fixed IDs. To start clean run
  `DROP DATABASE BASMAH;` first, then schema -> seed -> 02b -> 03. Running the seed twice gives
  `Error 1062 Duplicate entry` (harmless: nothing is inserted).
- `ActivityLogs` is empty by design; it will be filled by Bayader's trigger.

# BASMAH — SQL Integration Run Order

**Owner:** Jumanah Alotaibi  
**Location:** `main` (merged from PR #3)  
**Status (11 Dec 2026, post-merge):** All seven PRs (#1–#7) have been merged successfully into `main`, and the root README has been updated. The approved schema contains 8 tables, 37 columns, 10 foreign keys and 5 CHECK constraints. Team members documented separate local tests of frontend writes, Versions, Reviews, and a working audit Trigger (in Jumanah's database). **A fresh end-to-end run of the combined `main` code against one fully configured test database remains pending.**

## Before running

- Use MySQL 8.0 or a compatible MySQL server and MySQL Workbench / MySQL CLI.
- Execute this plan on an **empty, disposable test database/server environment**. Do **not** run `DROP DATABASE` against the team's existing local data. The schema creates a database named `BASMAH`; choose a test instance that does not already have a valuable `BASMAH` database.
- All official file paths in the execution table are now available together in **`main`**. Use a fresh checkout of `main` for final integration, not stale per-member copies.
- The seed uses fixed IDs: **run it once only** against an empty schema. `CREATE TABLE IF NOT EXISTS` does not migrate columns.
- The current schema now includes nullable `Users.PasswordHash` and five domain CHECK constraints matched to Aseel's seed/config; check every intended API write value before final review. This column does not implement login.

## Source files and execution sequence

| Step | Owner / branch | File | Purpose |
| --- | --- | --- | --- |
| 1 | Jumanah — `feature/schema-integration` | `sql/schema/01_create_tables.sql` | Creates `BASMAH`, 8 tables, 10 FKs, five CHECK constraints and nullable `Users.PasswordHash` |
| 2 | Aseel — `feature/sql-operations` | `sql/operations/02_seed_data.sql` | Inserts shared demo records; leave `ActivityLogs` empty |
| 3 | Aseel — `feature/sql-operations` | `sql/operations/02b_data_quality_checks.sql` | 5 checks; each query returns **0 rows** |
| 4 | Aseel — `feature/sql-operations` | `sql/operations/03_queries.sql` | 19 SQL demonstrations; Q18 rolls back; Q19 inserts/deletes a disposable claim |
| 5 | Bayader — `feature/views-triggers-indexes` | `sql/advanced/04_views.sql` | Creates `vw_ClaimEvidenceSources` |
| 6 | Bayader — `feature/views-triggers-indexes` | `sql/advanced/05_triggers.sql` | Creates `trg_claim_after_insert` on `Claims` |
| 7 | Bayader — `feature/views-triggers-indexes` | `sql/advanced/06_indexes.sql` | Creates `idx_claims_status` |
| 8 | Hanan — `feature/integrity-transactions` | `docs/deletion_policy.md` | Team-approved FK policy and documented FK/COMMIT/ROLLBACK/isolation tests; **documentation, not an executable SQL script** |
| 9 | Jumanah + team | Verification and final regression below | Check counts, view, trigger, index, integrity, and evidence |

**Why Aseel's queries precede the trigger:** Q19 inserts a throwaway claim. If run after the trigger is installed, its audit record persists even when the claim is later deleted. Running Q19 before installing Bayader's trigger makes initial audit-log counts predictable. Subsequent new claims should generate audit entries.

**Official SQL paths verified on 10 Dec 2026:** Aseel cleaned `feature/sql-operations` and the reviewed seed, quality checks, and 19 queries are now under `sql/operations/`. The previous `ASEEL_NEW/SQL/OPERATIONS/` reference is superseded. Verify that PR #5 retains these exact files before integrating; do not use an old local checkout.

## Migration for a database already created with the older schema

Use `sql/schema/02_migrate_existing_schema.sql` **only** when upgrading an existing OLD-schema database. It is **not** part of the fresh-create sequence above. It adds nullable `Users.PasswordHash` and five CHECK constraints. The migration assumes all existing domain values are allowed and runs once (running it again would report duplicate column/constraint errors).

For Jumanah's existing `BASMAH_TEST`, change the script's `USE BASMAH;` to `USE BASMAH_TEST;` and **review the target before executing**. A MySQL DDL `ALTER TABLE` implicitly commits and **cannot** be undone with `ROLLBACK`. Do not run this migration against any important original database without a backup and explicit approval.

Verify `PasswordHash` is nullable, has a length of 255, and count five new CHECK constraints. Confirm the preexisting users still return `NULL` for PasswordHash; they will **not** have usable login credentials yet.

## Checkpoint A — schema and seed

Run after steps 1–2:

```sql
USE BASMAH;
SHOW TABLES;

SELECT COUNT(*) AS TotalTables
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'BASMAH' AND TABLE_TYPE = 'BASE TABLE';

SELECT COUNT(*) AS TotalForeignKeys
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'BASMAH' AND REFERENCED_TABLE_NAME IS NOT NULL;

SELECT 'Users' AS TableName, COUNT(*) AS RowCount FROM Users
UNION ALL SELECT 'Projects', COUNT(*) FROM Projects
UNION ALL SELECT 'Sources', COUNT(*) FROM Sources
UNION ALL SELECT 'Claims', COUNT(*) FROM Claims
UNION ALL SELECT 'Evidence', COUNT(*) FROM Evidence
UNION ALL SELECT 'Reviews', COUNT(*) FROM Reviews
UNION ALL SELECT 'Versions', COUNT(*) FROM Versions
UNION ALL SELECT 'ActivityLogs', COUNT(*) FROM ActivityLogs;
```

Expected: **8 tables**, **10 foreign keys**; row counts **Users 6, Projects 3, Sources 8, Claims 12, Evidence 16, Reviews 12, Versions 5, ActivityLogs 0**.

For step 3, **each of DQ1–DQ5 should return 0 rows**. Step 4's Q18 and Q19 should leave the original seed rows unchanged.

## Checkpoint B — view, trigger and index

After steps 5–7, execute on the **disposable test database**:

```sql
USE BASMAH;

-- The view joins evidence and sources; 16 seed evidence rows are expected.
SELECT COUNT(*) AS ViewRows FROM vw_ClaimEvidenceSources;

-- Check the installed index (and see Bayader's EXPLAIN evidence).
SHOW INDEX FROM Claims WHERE Key_name = 'idx_claims_status';

-- Trigger smoke test. The trigger writes an audit log as part of this INSERT.
-- The entire test is rolled back afterwards.
START TRANSACTION;
INSERT INTO Claims (ClaimID, ProjectID, CreatedBy, ClaimText, Status)
VALUES (9301, 1, 3, 'INTEGRATION_SMOKE_TEST', 'Pending');

SELECT LogID, UserID, Action, ActionDate
FROM ActivityLogs
WHERE UserID = 3 AND Action = 'Created claim ID: 9301';
-- Expected: exactly 1 row inside the transaction.

ROLLBACK;

SELECT COUNT(*) AS RemainingTestClaims
FROM Claims WHERE ClaimID = 9301;
SELECT COUNT(*) AS RemainingTestLogs
FROM ActivityLogs
WHERE UserID = 3 AND Action = 'Created claim ID: 9301';
-- Expected: 0 and 0.
```

A passed trigger smoke test confirms the specific audit insert and rollback behavior. Also review Hanan's FK/constraint test evidence and run approved tests on disposable rows. Do not delete real data to check `RESTRICT`.

## Checkpoint C — integration handoff

- **APPROVED — 10 Dec 2026:** All five CHECK value lists (Role, Status, Decision, EvidenceType, SourceType) match Aseel's seed and backend config and were accepted by all five team members. Preserve these exact values for the final baseline.
- **APPROVED — 10 Dec 2026:** `ON DELETE RESTRICT / ON UPDATE CASCADE` for all ten FKs. Hanan documented FK/COMMIT/ROLLBACK/isolation tests and agreed; the rest of the team also confirmed. Schema freeze applies unless final regression reveals a genuine defect.
- Bayader's audit trigger requires `Claims.CreatedBy` to reference an existing user; the current `ActivityLogs.UserID NOT NULL` is compatible.
- `Users.PasswordHash VARCHAR(255) NULL` is approved for future authentication support. Real login and tokens are **not implemented**; the team selected option A (demo-only client-provided user IDs) and must not describe it as secure authentication or deploy it publicly.
- **Official backend path:** `main/backend/` (v0.4, with `backend/API.md`, tests and read/write endpoints). PR #6 was merged on 11 Dec 2026. Aseel reported 29 normal backend tests and 15 write-flow tests passing locally; these were not rerun on the unified `main` system. Keep the API loopback-only (demo actor selection is not secure login).
- Diyam added a **local V14 MySQL mode** on `feature/web-interface` (`frontend/site/web/mysql-client.js`, `mysql-app.js`), with 12 mocked API checks reported; the hosted site remains independent. Diyam/Aseel subsequently reported that a real V14 create flow persisted **Project `Baserah`, ProjectID 4** to MySQL and captured screenshots (teammate-reported; Jumanah has not yet replayed it). Run `http://127.0.0.1:4173/index.html?mode=mysql` against an isolated local backend/test database; additionally verify real `Claims`, `Evidence`, `Reviews`, `Versions` and `ActivityLogs`, fresh-page persistence, invalid-input errors 403/404/422, and capture evidence. Do not present 12 mocked tests as proof of those remaining flows.
- **VERIFIED BY JUMANAH — 10 Dec 2026 (local `BASMAH_TEST`):** Created Claim `9302` through the V14 UI; it remained visible after a browser refresh, and `ActivityLogs` showed `Created claim ID: 9302`. Created an Evidence record through the UI; it also remained visible after refresh. These are local integration checks, not production data. **Review creation and Versions/PreviousText are still pending UI verification**, so full integration is not yet complete.
- **Merged 11 Dec 2026:** PRs #1–#7 are in `main`. Collect final merged-environment test screenshots, resolve any runtime issues and record the verified results before presentation acceptance.

## 11 Dec 2026 — additional integration evidence

- **Aseel's PR #6 (teammate evidence, independently inspected in GitHub):** `INTEGRATION_TESTS (1).md` reports actual local V14 → FastAPI → MySQL writes of Project, Claim, Source, Evidence and a Claim edit that stored its previous text in `Versions`. It also records `POST /reviews` returning **201** for a Reviewer and **403** for a Researcher. These rows were checked against her local database and screenshots are committed in PR #6. This does not mean a final combined replay on `main` has passed.
- **Website Review update:** the same PR #6 document includes **Test 4b** on 11 Dec 2026 using Diyam's updated frontend: a review was added from the website itself and confirmed in Workbench (`ReviewID 13`, `ClaimID 10`, `ReviewerID 5`, `Approve`). The earlier statement in that document saying the website lacks an Add Review button applies to the previous version; the updated version supports it.
- **Intermittent 503 mitigation:** `feature/backend-api/backend/app/config.py` now defaults `DB_POOL_SIZE` to **20** and `backend/.env.example` documents 20. A local `.env` setting overrides the default; existing local testers should use `DB_POOL_SIZE=20` if following Aseel's latest setup. Diyam's current frontend additionally batches list requests, with up to **3 concurrent requests**. These are mitigations; avoid claiming a complete production load test.
- **Audit integration:** Aseel's standalone `ActivityLogs` was empty because her test DB did not install Bayader's trigger. Jumanah separately verified a UI-created claim generated a corresponding `ActivityLogs` entry in a local environment with the trigger installed. Final merged reproduction remains required.
- **PR/README resolution (11 Dec 2026):** Jumanah restored the root README on the SQL branch in commit `3dfe7ff` before merging PR #5; all seven PRs were then merged into `main`. The root README was updated after merging in commit `526f801`. Do not commit local secrets or `.env`.

- **Frontend PR #7 (merged 11 Dec 2026):** V14 local MySQL integration is now under `main/frontend/`. Its review-write evidence is documented by Aseel in PR #6. The hosted frontend behavior must remain separate; the demo actor selector is not secure authentication. Final integrated-on-main runtime verification remains pending.

## Troubleshooting and safety

- **Table exists but changes are missing:** `IF NOT EXISTS` does not modify the table. Use a reviewed `ALTER TABLE` migration or a new disposable database; never erase your working one.
- **Duplicate primary key on seed:** likely seeded twice or used a nonempty database. Stop; don't delete user data to make the script pass.
- **Unknown column/table from Aseel's files:** verify that `feature/sql-operations/sql/operations/` matches the latest PR #5 and that the seed is not from a stale local checkout (the former `ASEEL_NEW` directory was superseded).
- **Unexpected audit log after demo DELETE:** check whether Q19 ran after the trigger was installed; audit trails can legitimately record a creation even if the claim is deleted later.
- **Index/trigger already exists:** do not blindly rerun creation scripts on an already configured schema.
- **Integration status:** passing tests documented on individual branches does **not** mean this full sequence has been executed and passed together.

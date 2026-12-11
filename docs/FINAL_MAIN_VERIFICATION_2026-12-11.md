# BASMAH — Final merged-main integration verification

**Date:** 11 December 2026  
**Scope:** The source code checked out directly from the merged `main` branch (after PRs #1–#7), running in an isolated GitHub Actions Ubuntu environment with a fresh **MySQL 8.0** service, Python 3.12, Node 24, FastAPI and the original V14 frontend.  
**Result:** **PASS** — end-to-end database, API and browser verification.  
**Authoritative run:** [GitHub Actions run #48733775492](https://github.com/ywnu/BASMAH/actions/runs/48733775492) — completed **success**.  
**Workflow:** `.github/workflows/verify-merged-main.yml` on the separate `verification/merged-main-20261211` branch; the workflow explicitly checks out `main`, so the functional code being tested is the merged main branch, not an unmerged feature branch.

## Database and SQL replay

A fresh, disposable `BASMAH` database on MySQL 8.0 executed **all seven executable SQL files** in the official order:

1. `sql/schema/01_create_tables.sql`
2. `sql/operations/02_seed_data.sql`
3. `sql/operations/02b_data_quality_checks.sql`
4. `sql/operations/03_queries.sql`
5. `sql/advanced/04_views.sql`
6. `sql/advanced/05_triggers.sql`
7. `sql/advanced/06_indexes.sql`

All seven completed successfully. The run verified **8 base tables**, **10 foreign keys**, **5 CHECK constraints**, seed row counts, `vw_ClaimEvidenceSources` returning 16 seed rows, installed `trg_claim_after_insert` and installed `idx_claims_status`.

Seed counts before live writes: `Users=6`, `Projects=3`, `Sources=8`, `Claims=12`, `Evidence=16`, `Reviews=12`, `Versions=5`, `ActivityLogs=0`. The SQL operation demonstrations ran before the audit trigger was created, as documented in `RUN_ORDER.md`.

## Automated test suites

- **Backend:** `29 passed, 1 skipped` (the opt-in data-changing pytest flow was skipped by design; a separate live API integration step actually performed real database writes). One library deprecation warning; no failing tests.
- **Frontend:** `9 passed, 0 failed` from `npm test`; an additional client test printed `8 mocked checks passed`.
- **GitHub Actions job:** all workflow steps successful, including the real-browser screenshot step.

## Live API → MySQL verification

The workflow started the **merged main FastAPI application** on `127.0.0.1:8000` and exercised it against the disposable MySQL service:

| Test | Verified result |
| --- | --- |
| Read all eight resources | HTTP 200, live seed data returned |
| Create project, source, claim, evidence and review | HTTP 201, physical rows confirmed in MySQL |
| Edit claim text/status | HTTP 200, new text saved |
| `Versions.PreviousText` | Exact original text saved, checked by API and direct SQL |
| `ActivityLogs` trigger | Automatic `Created claim ID: 9002` row created, checked by API and direct SQL |
| Review permissions | Researcher review rejected: HTTP 403; eligible Reviewer accepted |
| Invalid review decision | HTTP 422 |
| Unknown claim lookup | HTTP 404 |
| Combined evidence/source view | New claim linked to its evidence, confirmed in view |
| Reload/persistence | Browser shows persisted project and review from MySQL |

The disposable run produced `ProjectID=4`, `ClaimID=9002`, `SourceID=9`, `EvidenceID=17`, `ReviewID=13`. **These IDs are in the CI database only** and must not be mistaken for records in any teammate's local database.

## Actual V14 browser evidence

A headless Chromium browser loaded `http://127.0.0.1:4173/index.html?mode=mysql#workspace` against the live main FastAPI and MySQL services. The workflow verified the stored project and review were displayed, then also captured the UI tabs for Versions, ActivityLogs and Evidence.

Open [the successful Actions run](https://github.com/ywnu/BASMAH/actions/runs/48733775492) and download its **`basmah-merged-main-verification` artifact**. It includes:

- `merged-main-projects.png`
- `merged-main-reviews.png`
- `merged-main-evidence.png`
- `merged-main-versions.png`
- `merged-main-activitylogs.png`
- `sql-script-results.txt`
- `schema-verification.txt`
- `backend-tests.txt`
- `frontend-tests.txt`
- `live-api-verification.txt`
- `browser-verification.txt`
- `verified-main-integration.json`
- API/frontend server logs

**Scope limits:** This is an actual end-to-end run of merged `main` on clean disposable **MySQL 8.0 CI**, not a run on Jumanah's personal `BASMAH_TEST` database, nor a production/hosted website smoke test. No data was deleted or reset on teammates' computers. The local prototype still uses demo actor selection, not secure authentication; do not expose it publicly. CI used the workflow only on its verification branch to avoid modifying application code on `main`.

## Handoff

The seven merged PRs, updated root `README.md`, official `RUN_ORDER.md`, and this passing CI run support marking **merged-main course-project integration verification complete**. Presentation screenshots should be labeled as **isolated MySQL 8 CI evidence**, not as production data.

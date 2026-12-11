# Integration tests: frontend (V14, MySQL mode) + backend (v0.4) + MySQL

Tests 1 to 7 were run on 10 Dec 2026 on a local MySQL database (`BASMAH`, rebuilt from the final schema and `02_seed_data.sql`). Test 4b was run on 11 Dec 2026 with Diyam's updated frontend (commit `9c4c77f`) on a freshly rebuilt database (see "Test 4b" below).
Frontend: `http://127.0.0.1:4173/index.html?mode=mysql` | Backend: `uvicorn app.main:app --reload` (port 8000).

Each result was checked in MySQL Workbench (queries below). Start every query with `USE BASMAH;`.

| # | Test | Done from | Result |
|---|------|-----------|--------|
| 1 | Create a project and refresh the page | Website | Saved (`ProjectID 4`, `Baserah`), still there after refresh |
| 2 | Add a claim to the project | Website | Saved (`ClaimID 13`, status `Pending`) |
| 3 | Add a source and link it to the claim with evidence | Website | Saved (`SourceID 9`, `EvidenceID 17` linked to claim 13) |
| 4 | Record a review with a Reviewer user | API docs (`/docs`) | `201`, `ReviewID 13` (reviewer 4, `Approve`) |
| 4b | Record a review from the website (updated frontend) | Website | Saved (`ReviewID 13`, claim 10, reviewer 5 `Bayader`, `Approve`) |
| 5 | Edit the claim text | Website | New text saved, old text saved in `Versions` (`VersionID 6`) |
| 6 | Check `ActivityLogs` | Workbench | Empty: Bayader's trigger is not installed in this local database |
| 7 | Review with a user who is not a Reviewer | API docs (`/docs`) | `403`, nothing written to `Reviews` |

The website has no "add review" button, so tests 4 and 7 call `POST /reviews` from `http://127.0.0.1:8000/docs`.

## Requests and queries

**Test 1: project**
```sql
SELECT * FROM Projects ORDER BY 1 DESC LIMIT 3;
```

**Test 2: claim**
```sql
SELECT * FROM Claims ORDER BY 1 DESC LIMIT 3;
```

**Test 3: source and evidence**
```sql
SELECT * FROM Sources  ORDER BY 1 DESC LIMIT 2;
SELECT * FROM Evidence ORDER BY 1 DESC LIMIT 2;
```

**Test 4: review by a Reviewer** (`POST /reviews`)
```json
{ "claim_id": 13, "reviewer_id": 4, "decision": "Approve" }
```
Expected: `201`.
```sql
SELECT * FROM Reviews ORDER BY 1 DESC LIMIT 2;
```

**Test 5: edit the claim text**, old text kept in `Versions`
```sql
SELECT * FROM Claims   ORDER BY 1 DESC LIMIT 3;
SELECT * FROM Versions ORDER BY 1 DESC LIMIT 3;
```
`Versions.PreviousText` holds the text before the edit (`acsses denied`).

**Test 6: activity log**
```sql
SELECT * FROM ActivityLogs;
```
Empty until the trigger script is run.

**Test 7: review by a Researcher** (`POST /reviews`)
```json
{ "claim_id": 13, "reviewer_id": 3, "decision": "Approve" }
```
Expected: `403` with `Only a user with the Reviewer role can record a decision`. `Reviews` still ends at `ReviewID 13`.

**Test 4b: review recorded from the website** (11 Dec 2026)

After Diyam updated the frontend (reviewer selection inside the review form, at most 3 concurrent requests), a review was recorded from the website itself, choosing a Reviewer (Bayader) and `Approve` on claim 10.
```sql
SELECT * FROM Reviews ORDER BY 1 DESC LIMIT 2;
```
Result: `ReviewID 13`, claim 10, reviewer 5, `Approve`, `2026-12-11 07:40:51`. The row shown in the website's Reviews tab matches Workbench.
Note: the database had been rebuilt between tests 1 to 7 and this test, so `ReviewID 13` here is a different row from the one in test 4.

## Evidence screenshots (`backend/evidence/`)

| Test | Files |
|------|-------|
| 1 | `Test01_project_workbench.png` |
| 2 | `Test02_claim_workbench.png` |
| 3 | `Test03a_source_workbench.png`, `Test03b_evidence_workbench.png` |
| 4 | `Test04_review_201.jpeg` (API), `Test04_and_07_reviews_workbench.png` (Workbench) |
| 4b | `Test04b_review_ui_website.png`, `Test04b_review_ui_workbench.png` |
| 5 | `Test05_versions_workbench.png` |
| 6 | `Test06_activitylogs_empty_workbench.png` |
| 7 | `Test07_review_403_forbidden.jpeg` (API), `Test04_and_07_reviews_workbench.png` (Reviews unchanged) |

## Issue found: intermittent 503

While loading the website, some requests returned `503 Service Unavailable`.
Cause: the frontend sends about 9 requests at the same time (projects, claims, evidence, sources, reviews, versions, users, activity-logs, meta), but the connection pool size was 5, so extra requests could not get a connection.
Fix: `DB_POOL_SIZE` default raised from 5 to 20 in `app/config.py` and `.env.example`. Anyone who already has a local `.env` should set `DB_POOL_SIZE=20` there too.
Diyam's later frontend update also limits the website to 3 concurrent read requests.

## After the tests

The tests add rows (project 4, claim 13, source 9, evidence 17, review 13, version 6). After tests 1 to 7 the database was rebuilt (`DROP DATABASE BASMAH;`, then the schema, then `02_seed_data.sql`); the row counts matched the seed (6, 3, 8, 12, 16, 12, 5, 0) and `pytest -v` gave 29 passed, 1 skipped. That is why the rows from tests 1 to 7 (for example project `Baserah`) no longer exist; the screenshots are the evidence. Rebuild the database again before the final verification on `main`.

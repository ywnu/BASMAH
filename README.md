# BASMAH — Evidence & Source Tracking System

BASMAH (بصمة) is a university database project for organizing research projects, claims, sources, supporting evidence, review decisions, version history, and audit activity. The **final course-project code is integrated on `main`**: MySQL database scripts, FastAPI backend, and V14 frontend with an optional local MySQL mode.

**Repository status (11 December 2026):** All seven pull requests (#1–#7) were successfully merged into `main`. **Final merged-main integration verification PASSED** using fresh isolated MySQL 8 in [GitHub Actions run #48733775492](https://github.com/ywnu/BASMAH/actions/runs/48733775492). All seven SQL scripts, backend/frontend tests, actual API writes, Versions, ActivityLogs and five V14 browser screenshots passed. See the [final verification report](docs/FINAL_MAIN_VERIFICATION_2026-12-11.md). This validates `main` in CI, not a teammate's local computer or the hosted production website.

## Project components

| Component | Location | Details |
| --- | --- | --- |
| Database schema | [`sql/schema/`](sql/schema/) | 8 tables, 37 columns, 8 primary keys, 10 foreign keys and 5 CHECK constraints |
| Seed data and SQL queries | [`sql/operations/`](sql/operations/) | Sample data, five data-quality checks, 19 query demonstrations |
| Views, trigger and index | [`sql/advanced/`](sql/advanced/) | Claim/evidence/source view, claim-insert audit trigger, status index |
| Integrity & transactions | [`docs/deletion_policy.md`](docs/deletion_policy.md) | Approved referential policy, COMMIT/ROLLBACK and isolation test documentation |
| Database design | [`docs/database-design/`](docs/database-design/) | Current ER diagrams, relational model, data dictionary, normalization and report |
| FastAPI backend | [`backend/`](backend/) | Read/write endpoints and tests, local MySQL connection |
| V14 website | [`frontend/`](frontend/) | Arabic/English UI; local MySQL mode is opt-in |
| Integration run order | [`RUN_ORDER.md`](RUN_ORDER.md) | SQL execution sequence, verification commands, and precautions |
| Integration evidence | [`INTEGRATION_TESTS (1).md`](INTEGRATION_TESTS%20(1).md) | Teammate-run integration results and screenshots in [`evidence/`](evidence/) |

The schema uses **`ON DELETE RESTRICT` and `ON UPDATE CASCADE`** for its ten foreign keys. The approved CHECK domains are documented in [`sql/schema/README.md`](sql/schema/README.md). `Users.PasswordHash` is optional (`NULL` allowed); no real login or session authentication is implemented.

## Run locally

**Requirements:** MySQL 8.0, Python with the dependencies listed in `backend/requirements.txt`, Node.js 24 with npm, and a separate test database/environment.

### 1. Prepare MySQL — fresh test environment only

Use MySQL Workbench or the MySQL command-line client to run these files **in order**:

1. `sql/schema/01_create_tables.sql` — creates database `BASMAH` and its eight tables.
2. `sql/operations/02_seed_data.sql` — inserts fixed-ID sample data **once**.
3. `sql/operations/02b_data_quality_checks.sql` — should return zero issue rows for each check.
4. `sql/operations/03_queries.sql` — demonstration queries, including a rolled-back test and a disposable claim insertion/deletion.
5. `sql/advanced/04_views.sql`
6. `sql/advanced/05_triggers.sql`
7. `sql/advanced/06_indexes.sql`

**Important:** The SQL scripts explicitly use `BASMAH`. Do **not** run them against an existing database that contains important data. Never drop the team's working database to restart a test. Seeds should not be rerun on a populated database. The optional `sql/schema/02_migrate_existing_schema.sql` applies only to an older schema and must not be run on a freshly created one. See [`RUN_ORDER.md`](RUN_ORDER.md) before execution.

The trigger is installed **after** the SQL operation demonstrations because one demonstration creates and removes a disposable claim. The trigger records newly created claims in `ActivityLogs` once installed.

### 2. Start the local backend

From `backend/`:

```sh
python -m venv .venv
# Activate the virtual environment using your operating system's command.
python -m pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and configure `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_POOL_SIZE=20`. Keep `.env` private and never commit credentials. For Jumanah's already prepared **`BASMAH_TEST`**, keep its existing name in `DB_NAME`; do not replace it or reset its data.

Start the API:

```sh
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open [`http://127.0.0.1:8000/docs`](http://127.0.0.1:8000/docs) for API documentation. See [`backend/README.md`](backend/README.md) and [`backend/API.md`](backend/API.md).

### 3. Start the local V14 frontend

In another terminal, from `frontend/`:

```sh
npm run dev
```

Open `http://127.0.0.1:4173/index.html?mode=mysql#workspace` to use the MySQL-backed local demo. The standard/hosted V14 mode is separate from this local MySQL demo. See [`frontend/MYSQL_MODE.md`](frontend/MYSQL_MODE.md).

The local MySQL mode supports read/list views, project/source/claim/evidence/review creation, and claim editing. Changing a claim's text saves the previous text in `Versions`; the installed database trigger records claim creation in `ActivityLogs`. Reviewer permissions are validated in the backend. Frontend reads are batched to at most three concurrent requests; the backend pool default is 20, and an existing local `.env` must also specify 20 if it overrides that default.

**Security scope:** The demo's selected acting user is **not authenticated**. Do not expose the backend to the public internet or use real personal data.

## Tests and final acceptance

Run the non-destructive test suites with the required dependencies installed:

```sh
# From backend/
python -m pytest -q

# From frontend/
npm test
```

Documented **separate local tests**, before the final main-branch merge, include:
- Website → FastAPI → MySQL: create project, claim, source, evidence, and an eligible review; verify persistence after refresh.
- Edit a claim and confirm `Versions.PreviousText`.
- Reject a non-Reviewer attempting to create a review (`403`).
- Verify a claim-insert audit row in `ActivityLogs` when Bayader's trigger is installed.
- One local run of the updated frontend did not reproduce the earlier intermittent `503`.

**Final merged-main verification: PASSED on 11 December 2026.** GitHub Actions [run #48733775492](https://github.com/ywnu/BASMAH/actions/runs/48733775492) checked out `main` and ran all seven SQL scripts on clean MySQL 8, passing **29 backend tests (1 intentionally skipped)** and **9 frontend tests**, plus live database/API checks and a real Chromium browser verification. Review permissions (201/403), error statuses (404/422), Versions.PreviousText, automatic ActivityLogs and persistence were confirmed. Download the five browser screenshots and logs from the run's `basmah-merged-main-verification` artifact. Full results: [final verification report](docs/FINAL_MAIN_VERIFICATION_2026-12-11.md). This is not a production deployment test.

## Team responsibilities

| Team member | Area | Original PR |
| --- | --- | --- |
| Diyam / Deem | Database design and V14 frontend | [#4](https://github.com/ywnu/BASMAH/pull/4), [#7](https://github.com/ywnu/BASMAH/pull/7) |
| Jumanah | Schema and final integration | [#3](https://github.com/ywnu/BASMAH/pull/3) |
| Aseel | SQL operations, FastAPI backend and integration evidence | [#5](https://github.com/ywnu/BASMAH/pull/5), [#6](https://github.com/ywnu/BASMAH/pull/6) |
| Hanan | Integrity and transactions | [#1](https://github.com/ywnu/BASMAH/pull/1) |
| Bayader | Views, triggers and indexes | [#2](https://github.com/ywnu/BASMAH/pull/2) |

The original development plan is preserved in the repository's Git history. The current README describes what was implemented and what still needs final verification.

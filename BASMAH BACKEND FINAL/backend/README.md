# BASMAH Backend API (local prototype)
FastAPI + MySQL (database `BASMAH`). Runs locally only; not deployed.
Endpoint contract and JSON examples: see `API.md`.

## Setup (PyCharm / terminal)
1. Create a virtual environment and run: `pip install -r requirements.txt`
2. Copy `.env.example` to `.env` and set `DB_USER` / `DB_PASSWORD` (never commit `.env`).
   Tip: use a limited MySQL user, e.g. `CREATE USER 'basmah_api'@'localhost' IDENTIFIED BY '...';`
   `GRANT SELECT, INSERT, UPDATE ON BASMAH.* TO 'basmah_api'@'localhost';`
3. Make sure MySQL is running and `BASMAH` has the schema + seed data loaded.
4. Start: `uvicorn app.main:app --reload`  (restart it after changing `.env`)
5. Open http://127.0.0.1:8000/docs  (interactive documentation)
6. Test: `pytest` (the safe write tests run too; they never write data)
7. Optional flow test that really writes rows: `$env:RUN_WRITE_TESTS="1"; pytest tests/test_write.py -v` (PowerShell). It changes the row counts, so rebuild the database (DROP DATABASE BASMAH; schema; seed) before running the other tests again.
8. The API user needs `SELECT, INSERT, UPDATE` on `BASMAH` (no DELETE).

## Structure
- `app/main.py` – app, CORS (localhost only), error handling, health checks
- `app/db.py` – connection pool, safe parameterised queries, `transaction()` helper
- `app/queries.py` – all SQL for the read endpoints
- `app/writes.py` – all INSERT/UPDATE logic (one transaction per operation, role checks)
- `app/schemas.py` – request bodies for the write endpoints
- `app/routers/read.py` – GET endpoints (users, projects with search, claims, sources, evidence, reviews, versions, activity-logs)
- `app/config.py` – settings + the approved allowed values (they match the CHECK constraints; change them in one place)

## Status
- [x] Task 1: project structure + /health
- [x] Task 2: MySQL connection pool, parameterised queries, /health/db
- [x] Task 3: read endpoints (15 tests passed on MySQL + manual check of 200 / 404 / 422 and project search in /docs)
  - added after Diyam's review: `search` in `GET /projects` and `GET /activity-logs`
- [x] Task 4: write endpoints (v0.4, prototype with authentication option A = no real login; real write flow tested on MySQL: 15 passed with `RUN_WRITE_TESTS=1`; normal run: 29 passed, 1 skipped)
  - `POST /projects`, `POST /sources`, `POST /claims`, `PUT /claims/{id}`, `POST /evidence`, `POST /reviews`
- [ ] Task 5: final tests + documentation review

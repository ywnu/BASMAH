# Local V14 / MySQL integration
- Source UI: V14 commit cc229c7. Backend contract: Aseel v0.4 official commit 8147d65, `backend/API.md`.
- The original hosted/browser-storage V14 remains the default. New MySQL mode is explicit and loopback-only. Never deploy the unauthenticated backend publicly.
- Use Node 24 and run `npm run dev` in frontend. Run Aseel's approved v0.4 backend with MySQL on `127.0.0.1:8000`.
- Open http://127.0.0.1:4173/index.html?mode=mysql (English: index-en.html?mode=mysql). The real MySQL demo uses a selected existing actor; this is NOT authentication. Local login/SQLite accounts are separate and not used.
- Reads all eight resources, uses live allowed values, preserves V14 styling, search/filter, project detail, and form layout. POST projects/sources/claims/evidence/reviews; PUT claims only. Review permissions enforced by backend. No automatic write retry. No local demo rows or fallback in MySQL mode.
- Unsupported publishing/comments, project/source/evidence edits, and DELETE are omitted from MySQL mode. Create sources separately before adding evidence.
- `node --test api-client.test.cjs mysql-client.test.cjs` from frontend. Client tests supplied; core local browser-to-MySQL scenarios were reported successful by the team. Final unified regression remains required.
- Verify clean demo database (not production), create project, claim, source, evidence, review with eligible reviewer, edit claim text and inspect Versions, verify activity log, reload and confirm persisted rows. Test 403/404/422, disconnect/reconnect, Arabic/English/mobile.
- Dev server binds loopback only. Hosted published site was not modified or redeployed.

## 10 Dec 2026 — local test evidence and review follow-up
- Aseel reported successful V14 project creation and reload (project 4), claim 13, source 9, evidence 17, and text edit with version 6. Workbench screenshots support these stored rows.
- Review 13 was created via API docs (201), not via the website; a Researcher review was reported rejected with 403. The frontend now explicitly selects an eligible demo reviewer in the review dialog; the backend remains authoritative. The UI path was subsequently tested successfully on 11 Dec (see below).
- ActivityLogs was empty in the test database because the claim-insert trigger was not installed, according to Aseel. Jumanah subsequently reported a successful trigger test with a new claim (see below).
- Aseel reported intermittent 503 errors when loading with the five-connection pool, resolved locally with pool size 20. Frontend loading now limits concurrent list requests to three; the updated frontend was subsequently reported to load without 503 errors. No automatic retry of writes.

## 11 Dec 2026 — team validation
- Aseel tested the updated frontend at commit `9c4c77f` against backend v0.4 on a freshly rebuilt local database. Review ID 13 for claim 10, reviewer 5 (Bayader), decision Approve, was saved through the website and checked in Workbench. No 503 was reported during that run.
- Evidence: [review in website](https://github.com/ywnu/BASMAH/blob/8ea132020cece28e87e44771be6b247534377e8e/evidence/Test04b_review_ui_website.png), [Workbench](https://github.com/ywnu/BASMAH/blob/8ea132020cece28e87e44771be6b247534377e8e/evidence/Test04b_review_ui_workbench.png), [Aseel's test report](https://github.com/ywnu/BASMAH/blob/8ea132020cece28e87e44771be6b247534377e8e/INTEGRATION_TESTS%20(1).md).
- The 10 Dec and 11 Dec runs used different database states; their ReviewID 13 values refer to different rows. The original disposable Baserah project was removed by rebuilding the test database.
- Jumanah reported that creating claim 9302 from V14 generated an ActivityLogs entry with Bayader's trigger installed, and that the claim and added evidence persisted on reload. This is a separate team-reported run, not an independent reproduction by the frontend author.
- Final gates: review all PRs, preserve the root README, run the full SQL sequence on a disposable database, verify the integrated main after authorized merge, including Arabic/English/mobile, all core writes, version and audit behavior. No real authentication, public MySQL deployment, or final merged regression is claimed.

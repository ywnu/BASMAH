# Local V14 / MySQL integration candidate
- Source UI: V14 commit cc229c7. Backend contract: Aseel v0.4 commit 380f5fe, `backend new/backend/API.md`.
- The original hosted/browser-storage V14 remains the default. New MySQL mode is explicit and loopback-only. Never deploy the unauthenticated backend publicly.
- Use Node 24 and run `npm run dev` in frontend. Run Aseel's approved v0.4 backend with MySQL on `127.0.0.1:8000`.
- Open http://localhost:4173/index.html?mode=mysql (English: index-en.html?mode=mysql). The real MySQL demo uses a selected existing actor; this is NOT authentication. Local login/SQLite accounts are separate and not used.
- Reads all eight resources, uses live allowed values, preserves V14 styling, search/filter, project detail, and form layout. POST projects/sources/claims/evidence/reviews; PUT claims only. Review permissions enforced by backend. No automatic write retry. No local demo rows or fallback in MySQL mode.
- Unsupported publishing/comments, project/source/evidence edits, and DELETE are omitted from MySQL mode. Create sources separately before adding evidence.
- `node --test api-client.test.cjs mysql-client.test.cjs` from frontend. Tests supplied; browser and real MySQL end-to-end execution still required.
- Verify clean demo database (not production), create project, claim, source, evidence, review with eligible reviewer, edit claim text and inspect Versions, verify activity log, reload and confirm persisted rows. Test 403/404/422, disconnect/reconnect, Arabic/English/mobile.
- Dev server binds loopback only. Hosted published site was not modified or redeployed.

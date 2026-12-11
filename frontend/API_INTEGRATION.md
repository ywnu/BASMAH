# BASMAH frontend — read-only API integration foundation

Added 10 Dec 2026 on feature/web-interface. Uses Aseel's [read API contract](https://github.com/ywnu/BASMAH/blob/94a48b54ddfec566b81e010116a6af3b38e48913/backend/API.md). Existing frontend/index.html, logo, CSS, and demo data were deliberately not changed because the repository prototype does not match the latest approved Arabic black/gold design. This is a reusable data layer, not a completed UI integration.

## Run locally

1. Start Aseel's backend from its backend directory with `uvicorn app.main:app --host 127.0.0.1 --port 8000` and a private .env pointing to the test MySQL database. Never commit .env or expose the API publicly; it has no authentication.
2. Serve the frontend over localhost HTTP (not file://): `python -m http.server 8080 --bind 127.0.0.1` from the frontend directory. The current backend CORS allows localhost HTTP only.
3. Add `<script src="api-client.js"></script>` before the approved UI's application script and call:

```js
const api = createBasmahApi();
const data = await api.workspace();
// Bind data.projects, data.claims, data.sources, data.evidence,
// data.reviews and data.versions to existing view state.
const detail = await api.detail("claims", 1);
```

The client supports pagination, filters and claim/project/source detail; it fetches allowed values and confirms MySQL health. It has no automatic mock fallback. Show a clear loading/error/empty state in the UI, never present demo data as live. Use textContent for untrusted strings and validate source URLs before creating links. Do not automatically load users or admin logs into a public UI.

Write endpoints (POST/PUT), authentication and role enforcement are not implemented in the backend. Disable create/edit/save in live read mode; any local demo mode must be visibly labelled. Do not send passwords, credentials, or privileged user IDs from the browser.

## Checks

Run `node api-client.test.cjs` from frontend. Eight mocked checks cover pagination, workspace, detail, 404, local origin enforcement, filter validation, GET-only and malformed pagination. Test suite supplied; execution is pending. No live backend, browser or MySQL integration test was run here. Final approved UI source must be recovered/verified before connecting its render functions.

# Manual frontend test harnesses

These are **manual, browser-based** smoke tests for the backend API — not part
of the product and not run by `pytest`. They were moved out of `frontend/` so
the Flask app never serves them to real users.

- `test.html` — buttons to exercise health, create, join, and a full E2E flow.
- `test_fetch.html` — minimal `POST /api/parties` probe for debugging fetch/CORS.

## How to use

1. Start the backend (see the root `README.md`), e.g. on port 5001.
2. Each file sets `window.BACKEND_URL = 'http://localhost:5001'` near the top —
   change the port there if your backend runs elsewhere.
3. Open the file directly in a browser (double-click, or via any static server).
   Because these pages are not served by Flask, they call the API cross-origin;
   the backend already sends permissive CORS headers for `/api/*`.

The authoritative automated tests are the Python suite under `backend/`
(`pytest backend`).

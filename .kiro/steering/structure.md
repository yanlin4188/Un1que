# Project structure and rules

The hard rules for this repo live in `AGENTS.md` and apply to every change:

#[[file:AGENTS.md]]

## Where things go

- Routes, validation, and JSON shaping: `backend/app.py`.
- All database reads and writes: `backend/repository.py`.
- Schema only: `backend/models.py`.
- Pure matching logic with no Flask or database imports: `backend/matcher.py`.
- Backend tests: `backend/test_app.py`, `backend/test_repository.py`,
  `backend/test_matcher.py`.
- Product pages and their scripts: `frontend/`. Every API call goes through
  `frontend/api.js`, and the API base URL is set only in `frontend/config.js`.
- Manual browser test harnesses: `tests/frontend/`, never `frontend/`.
- `docs/archive/` holds historical designs that were never fully built. Do not
  treat them as current behavior.

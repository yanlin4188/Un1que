# AGENTS.md — operating rules for Un1que

These are the hard rules for anyone changing this repository, human or AI.
Read them before editing. They exist so that many small, independent coding
sessions stay consistent and never silently break the working app.

The four core rules are **1) architecture boundaries**, **2) contract first**,
**3) small steps + tests**, and **4) no clutter**. Everything below expands on
them with this repo's real structure and commands.

---

## 0. Orientation (read these first)

- **Live API contract:** `contracts/api_contract.md` — the source of truth for
  every request/response shape.
- **Archived designs:** `docs/archive/` — historical proposals that were
  **never fully implemented**. Do **not** treat them as current behavior or
  copy endpoints/fields from them.
- **Tests:** `backend/test_app.py`, `backend/test_repository.py`,
  `backend/test_matcher.py`.

Repo layout that these rules assume:

```
backend/   app.py · repository.py · models.py · matcher.py · database.py · test_*.py
frontend/  *.html · config.js · api.js · page scripts (create_room.js, …)
contracts/ api_contract.md
docs/archive/   historical design notes (not current)
tests/frontend/ manual browser smoke tests (not part of the product)
```

---

## 1. Architecture boundaries

**Backend layering — keep each responsibility in its own layer, top to bottom:**

```
app.py        Routes, request parsing, input validation, HTTP status/JSON shaping.
   ↓          (calls repository functions; never builds raw SQL or touches sessions directly)
repository.py Data access. Every DB read/write lives here and commits its own writes.
   ↓
models.py     SQLAlchemy data structures (Party, Attendee). Schema only.

matcher.py    Pure costume-matching logic. NO Flask, NO database imports.
```

Rules:
- Routes in `app.py` must go **through `repository.py`** for data access. Do not
  query `Model.query` or use `db.session` directly inside a route when a
  repository function exists (add one if it doesn't).
- `matcher.py` stays pure: no imports of Flask, `database`, `models`, or
  `repository`. It takes plain data and returns plain data, so it stays unit-
  testable in isolation.
- `repository.py` must not import from `app.py` (no circular dependencies).
- Keep `models.py` to schema definitions; put behavior in `repository.py`.

**Frontend:**
- All backend calls go through the shared request layer **`frontend/api.js`
  (`Un1queApi`)**. Page scripts must not call `fetch()` to the API directly and
  must not hardcode a host/port.
- The API base URL lives in **one** place: `frontend/config.js`
  (`window.UN1QUE_API_BASE`). Never scatter `http://localhost:...` across pages.
- Load order on every page that talks to the API:
  `config.js` → `api.js` → that page's script.

---

## 2. Contract first

- Before changing any data structure or API behavior, **update
  `contracts/api_contract.md` first**, then change backend + frontend to match.
- **Do not rename or repurpose an existing JSON field** (e.g. `member_count`,
  `organizer_name`, `shared_keywords`) without updating the contract in the same
  change and fixing every consumer. Renames are breaking changes.
- New fields use **snake_case**, matching the existing style.
- Capabilities listed under the contract's "**NOT wired up**" section
  (`password_hash`, `token`, `is_organizer`, `kicked_at`, `costume_description`,
  `ended_at`, and their repo helpers) are **reserved and unused**. Do not build
  features on them until a route implements them — and when you do, move them
  into the live part of the contract in the same change.

---

## 3. Small steps + tests

- Make **one focused change at a time**, scoped to a single module/feature.
  Don't bundle unrelated refactors into a feature change.
- **After any backend change you must run the suite and keep it green:**

  ```bash
  # from the repo root, with the venv active
  python -m pytest backend -q
  ```

  (Single file, verbose: `python -m pytest backend/test_app.py -v`.)
- **New backend behavior requires new/updated tests** in the matching file:
  routes → `test_app.py`, repository functions → `test_repository.py`, matching
  logic → `test_matcher.py`. Tests use an in-memory SQLite DB, so they are safe
  to run anytime.
- Do a quick end-to-end sanity check of the real app for flows the unit tests
  don't cover (`PORT=5001 python backend/app.py`, then exercise the pages).

---

## 4. No clutter

- **Do not create `test_*.html` or scratch/experiment pages in `frontend/`.**
  Manual browser test harnesses go in `tests/frontend/`; throwaway experiments
  go in `tests/` or a dedicated `experiments/` folder — never mixed with the
  product pages.
- Remove debugging noise before finishing: no leftover `print()` in the backend
  and no `console.log()` left in frontend scripts once a change is working.
- Keep machine-specific and generated files out of git. `.env`, `instance/*.db`,
  `.venv/`, caches, and editor folders (`.vscode/`, `.idea/`, `.claude/`) are
  already in `.gitignore`; don't commit them or add real secrets to
  `.env.example`.
- Don't resurrect archived designs into the codebase or docs. If a proposal in
  `docs/archive/` is worth building, implement it fresh against the current code
  and update the contract.

---

## Quick checklist before you call a change done

- [ ] Change is scoped to one module/feature.
- [ ] `contracts/api_contract.md` updated if any route/field changed.
- [ ] No JSON field was silently renamed.
- [ ] `python -m pytest backend -q` passes.
- [ ] New behavior has tests.
- [ ] No stray debug output, no new clutter files, nothing machine-specific committed.

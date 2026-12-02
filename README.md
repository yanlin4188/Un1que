# Un1que

Costume clash detection for parties. An organizer creates a party and shares a
code; guests join, describe their costume, and the backend tells each guest
whether their costume is **unique**, **similar**, or a **clash** with someone
else — without ever revealing what other guests are wearing.

- **Backend:** Flask + Flask-SQLAlchemy (SQLite by default).
- **Frontend:** static HTML/CSS/vanilla JS, served by the same Flask app.
- **Matching:** pure-Python keyword matcher (`backend/matcher.py`), no external
  services.

---

## Project structure

```
Un1que/
├── backend/                 # Flask API + matching logic
│   ├── app.py               # Routes, validation, app factory, serves frontend/
│   ├── repository.py        # All DB reads/writes (the data-access layer)
│   ├── models.py            # SQLAlchemy models: Party, Attendee
│   ├── matcher.py           # Pure costume-matching functions (no Flask/DB)
│   ├── database.py          # Shared SQLAlchemy db instance
│   └── test_*.py            # pytest suite (app / repository / matcher)
├── frontend/                # Static pages served at the site root
│   ├── index.html           # Landing page
│   ├── create_room.html/.js # Organizer creates a party
│   ├── party_created.html   # Shows the party code + "Finish Party"
│   ├── join_room.html/.js   # Guest joins with a code + name
│   ├── costume_check.html/.js  # Guest submits costume, sees the result
│   ├── config.js            # Single place to set the API base URL
│   ├── api.js               # Shared request layer (Un1queApi)
│   ├── room_session.js      # Session helpers (not wired into pages yet)
│   ├── style.css
│   └── images/
├── contracts/
│   └── api_contract.md      # Source of truth for the HTTP API
├── docs/archive/            # Historical design notes (NOT current behavior)
├── tests/frontend/          # Manual browser smoke-test harnesses
├── instance/party.db        # SQLite database (auto-created, git-ignored)
├── requirements.txt
├── .env.example
└── AGENTS.md                # Rules for anyone (human or AI) changing this repo
```

---

> New here or setting up on a fresh machine? See the step-by-step
> [`docs/ONBOARDING.md`](docs/ONBOARDING.md) for a zero-to-running walkthrough
> plus a troubleshooting table.

## Prerequisites

- Python 3.11+ (developed against 3.14; 3.10 is the hard minimum)
- A virtual environment is recommended.

## Setup

```bash
# From the repo root:
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### Environment configuration

Copy the example env file and adjust if needed (all values have sensible
defaults, so this step is optional for local dev):

```bash
cp .env.example .env
```

| Variable       | Default               | Purpose                                    |
|----------------|-----------------------|--------------------------------------------|
| `HOST`         | `127.0.0.1`           | Address the server binds to                |
| `PORT`         | `5001`                | Port the server listens on                 |
| `FLASK_DEBUG`  | `1`                   | `1` = reloader/debugger on, `0` = off      |
| `DATABASE_URL` | `sqlite:///party.db`  | SQLAlchemy connection string               |

---

## Running

The Flask app serves the frontend itself, so **one process runs everything**:

```bash
# From the repo root, with the venv active:
PORT=5001 python backend/app.py
```

Then open **http://127.0.0.1:5001/** in your browser.

The SQLite database is created automatically at `instance/party.db` on first
run.

### Optional: frontend on a separate dev server

A live-reload static server (VS Code Live Server on `:5500`, or
`python3 -m http.server 8000`) also works while the backend runs on `:5001`:
`frontend/config.js` points API calls at `http://<host>:5001` automatically
whenever the page is served from a local origin other than 5001 — including an
IDE preview pane.

If your backend runs on a different port, set the base explicitly in
`frontend/config.js`:

```js
window.UN1QUE_API_BASE = 'http://localhost:5002';
```

The backend already sends permissive CORS headers for `/api/*`, so cross-origin
calls work. Leave it as `''` when Flask serves the pages.

> Do not use port `5000`: on macOS it belongs to the AirPlay Receiver, which
> answers every request with a bare `403 Forbidden`.

---

## Running the tests

The automated suite is Python/pytest and uses an in-memory database, so it
touches nothing on disk:

```bash
# From the repo root:
python -m pytest backend -q

# Or a single file, verbose:
python -m pytest backend/test_app.py -v
```

Manual browser smoke tests live in `tests/frontend/` (see the README there).

---

## How it works (flow)

1. **Create** — `create_room.html` posts to `POST /api/parties`; the organizer
   becomes the first attendee. The response includes a party code in
   `XXXX-XXXX` form (8 alphanumeric chars + a dash).
2. **Join** — `join_room.html` posts name + code to
   `POST /api/parties/<code>/join`.
3. **Check** — `costume_check.html` posts a costume to
   `POST /api/parties/<code>/attendees/<id>/costume`, which saves keywords and
   returns a uniqueness result (`unique` / `similar` / `clash`). Guests poll
   `GET /api/parties/<code>` and are notified if the organizer finishes it.
4. **Finish** — `party_created.html` calls `POST /api/parties/<code>/finish`,
   which hard-deletes the party and all attendees.

The full request/response shapes are documented in
[`contracts/api_contract.md`](contracts/api_contract.md).

---

## API endpoints (summary)

| Method      | Path                                              | Purpose                          |
|-------------|---------------------------------------------------|----------------------------------|
| GET         | `/api/health`                                     | Liveness check                   |
| POST        | `/api/parties`                                    | Create a party (+ organizer)     |
| GET         | `/api/parties/<code>`                             | Party details / code check       |
| POST        | `/api/parties/<code>/join`                        | Join a party                     |
| POST        | `/api/parties/<code>/finish`                      | Delete the party + attendees     |
| PATCH/PUT/POST | `/api/parties/<code>/attendees/<id>/rsvp`      | Update RSVP status               |
| POST/PUT    | `/api/parties/<code>/attendees/<id>/costume`      | Save + check a costume           |
| GET         | `/api/parties/<code>/attendees/<id>/costume`      | Re-check the saved costume       |
| POST        | `/judge-costume`                                  | Save/preview costume (form flow) |

Codes are case-insensitive and dashes/spaces are ignored on input, so
`abc1-23de` and `ABC123DE` reach the same party.

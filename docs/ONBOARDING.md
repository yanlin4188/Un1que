# Un1que — zero-to-running guide (new machine / new teammate)

Get the project running from scratch and verify the main flow. No prior
knowledge of the repo assumed. Everything here is checked against the current
code (`backend/app.py`, `repository.py`, `models.py`, `requirements.txt`).

---

## 1. What you need to install

| Tool | Needed? | Notes |
|------|---------|-------|
| **Python** | **Yes** | 3.11+ works; the project is developed on **3.14**. It uses `X \| None` type hints and `list[str]` generics, so **3.10 is the hard floor**. |
| **pip + venv** | **Yes** | Ships with Python. Used for the virtual environment and installing deps. |
| **Git** | **Yes** | To clone the repo. |
| **A web browser** | **Yes** | To use/verify the app (Chrome, Firefox, etc.). |
| **Node.js / npm** | **No** | There is **no** frontend build step. The frontend is plain static HTML/CSS/JS. |
| **A separate static server** | **Optional** | The Flask backend already serves the frontend. You only need one if you want live-reload (e.g. VS Code Live Server) — see §2. |
| **A database server** | **No** | Uses **SQLite** by default, created automatically as a local file. Postgres is optional (via `DATABASE_URL`). |

### Python dependencies

All declared in `requirements.txt` (pinned ranges):

```
Flask>=3.1,<4.0
Flask-SQLAlchemy>=3.1,<4.0
Werkzeug>=3.1,<4.0
pytest>=8.0,<10.0
```

Install into a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate         # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Running the tests

The automated suite is **pytest** (not unittest) and uses an in-memory SQLite
DB, so it writes nothing to disk:

```bash
# from the repo root, venv active:
python -m pytest backend -q

# single file, verbose:
python -m pytest backend/test_app.py -v
```

Expected result today: **62 passed**.

> Import note: the backend uses flat imports (`import matcher`). Run tests as
> `pytest backend` (from the repo root) or `pytest` from inside `backend/`.
> Both put `backend/` on the path. Running the app module from an unrelated
> working directory will fail with `ModuleNotFoundError: No module named
> 'matcher'`.

---

## 2. Environment variables, database, and ports

### Environment variables

The backend reads these from the process environment (`os.environ`). Every one
has a default, so **you can run with none of them set**. They are documented in
`.env.example`:

| Variable | Default (if unset) | Purpose |
|----------|--------------------|---------|
| `HOST` | `127.0.0.1` | Address the server binds to. |
| `PORT` | `5001` | Port the server listens on. |
| `FLASK_DEBUG` | `1` | `1` = reloader + debugger on; `0` = off. |
| `DATABASE_URL` | `sqlite:///party.db` | SQLAlchemy connection string. SQLite path is relative to `instance/`. |

> ⚠️ **`.env` is NOT auto-loaded.** The code calls `os.environ` directly and the
> project does **not** depend on `python-dotenv`. Copying `.env.example` to
> `.env` alone changes nothing. To actually apply variables you must either:
> - set them inline on the command: `PORT=5001 python backend/app.py`, or
> - export them in your shell: `export PORT=5001` (Windows: `$env:PORT=5001`), or
> - add `python-dotenv` yourself and load it (not currently wired up).

No secrets are required to run locally. `SECRET_KEY` is only a commented
placeholder in `.env.example` for future session/cookie features — the code
doesn't read it yet.

### Database — nothing to set up manually

On startup the app runs `INSTANCE_DIR.mkdir(exist_ok=True)` then
`db.create_all()`, so:
- the `instance/` folder and `instance/party.db` are **created automatically**
  on first run;
- there are **no migrations** to run and no tables to create by hand;
- `instance/party.db` is git-ignored — safe to delete to reset all data.

### Ports and the frontend→backend address

- **Backend default port is `5001`** (`PORT` overrides it), and this project's
  docs, config, and manual test harnesses all assume **`5001`**. Do **not** use
  port `5000` on macOS: the AirPlay Receiver owns it and answers every request
  with a bare `403 Forbidden`, which the UI reports as `Server error (403)`.
- **Frontend is served by the backend** at the site root, so normally you open
  the same origin as the API (e.g. `http://127.0.0.1:5001/`) and **no address
  configuration is needed** — requests go to `/api/...` on the same origin.
- The API base URL has exactly **one** config point: `frontend/config.js`
  → `window.UN1QUE_API_BASE`. Leave it `''` (same origin) for the normal setup.
  When the page is served from **any other loopback origin** (IDE preview pane,
  Live Server on `:5500`, `python3 -m http.server 8000`, a stale `:5000` tab),
  it targets `http://<host>:5001` automatically. Set it explicitly only when the
  backend runs on a **different port**. CORS for `/api/*` is already permissive,
  so cross-origin works.

---

## 3. Step-by-step: clone → test → run → verify

```bash
# 1. Clone and enter
git clone <repo-url> Un1que
cd Un1que

# 2. Create + activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate               # Windows: .venv\Scripts\Activate.ps1

# 3. Install dependencies
pip install -r requirements.txt

# 4. (Optional) copy the env template — remember .env is NOT auto-loaded
cp .env.example .env

# 5. Run the test suite (expect: 62 passed)
python -m pytest backend -q

# 6. Start the app (serves API + frontend on one port)
PORT=5001 python backend/app.py
#    Windows PowerShell:  $env:PORT=5001; python backend/app.py
```

Then **open http://127.0.0.1:5001/** in a browser.

### Browser self-check of the main flow

1. **Landing** — the `Un1que` home page loads with "Create Room" / "Join Room".
2. **Create** — Create Room → enter a name → you land on the "Party Created"
   page showing a code in **`XXXX-XXXX`** form (8 chars + dash).
3. **Copy the code.** In a **second tab/window**, open Join Room, paste the code
   (case/dashes don't matter), enter a different name → you reach the costume
   page.
4. **Check a costume** — type e.g. `vampire, red cape` → you see a result
   (`unique` / `similar` / `clash`). Have the other person submit the same
   costume to see a **clash**.
5. **Finish** — back on the "Party Created" tab, click **Finish Party**. The
   guest tab, polling every ~2s, pops the "Party Finished" modal.

### Quick API smoke check (no browser)

```bash
curl http://127.0.0.1:5001/api/health
# -> {"success": true, "service": "un1que"}

curl -X POST http://127.0.0.1:5001/api/parties \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","organizer_name":"Alice"}'
# -> 201 with "party":{"code":"XXXX-XXXX", ...}
```

---

## 4. Common pitfalls and how to fix them

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `ModuleNotFoundError: No module named 'matcher'` | Ran the app/tests from the wrong directory, or imported `backend.app` as a package. | Run from the repo root as `python backend/app.py` and `python -m pytest backend`. |
| `.env` changes seem ignored | `.env` is **not** auto-loaded. | Pass vars inline (`PORT=5001 python backend/app.py`) or `export` them. |
| App starts on `5000`, but you expected `5001` | `PORT` now defaults to `5001`; a `5000` binding means something set `PORT=5000`. | Unset `PORT` (or set `PORT=5001`) — port `5000` is held by the macOS AirPlay Receiver. |
| UI shows `Server error (403)` (or `Server error (501)` when the frontend is on `:8000`) | The request went to the wrong origin: `5000` is the macOS AirPlay Receiver, and a static dev server or IDE preview pane cannot answer `/api/*`. | Open the app at `http://127.0.0.1:5001/`. If you serve the pages elsewhere (IDE preview, `:5500`/`:8000`), `frontend/config.js` now targets `:5001` automatically. |
| `Address already in use` | Another process holds the port. | Use a different `PORT`, or free it (`lsof -i :5001` on macOS/Linux). |
| Browser console: CORS error / request blocked | Frontend served from a different origin than the API without configuring the base URL. | Easiest: open the app from the backend's own origin (`http://127.0.0.1:5001/`). Or set `window.UN1QUE_API_BASE` in `frontend/config.js` to the backend origin. |
| "Request timed out — is the backend running?" in the UI | Backend not started, or wrong port/base URL. | Start the backend; confirm `/api/health` responds; check `config.js`. |
| Page loads but buttons do nothing | Page script loaded before `api.js`/`config.js`. | Ensure load order `config.js → api.js → <page>.js` (already correct in-repo; relevant if you add a page). |
| Want to reset all data | SQLite file accumulated test parties. | Stop the app and delete `instance/party.db`; it is recreated on next start. |
| `pip install` fails on an old Python | Project needs Python ≥ 3.10 (3.11+ recommended). | Install a newer Python and recreate the venv. |

---

## 5. Hidden environment assumptions (checked)

What I looked for: hardcoded local paths, default passwords, machine-specific
ports, packages used but missing from `requirements.txt`, and undocumented
startup ordering.

**Findings — things to be aware of:**

1. **Port 5000 is not usable on macOS.** The code defaults `PORT` to **`5001`**,
   matching the README, onboarding steps, and the manual harnesses in
   `tests/frontend/`. On macOS, port `5000` belongs to the AirPlay Receiver,
   which answers every request with `403 Forbidden` — a 403 in the UI means the
   request reached AirPlay, not Un1que.
2. **`.env` is not loaded by the app.** `.env.example` exists for documentation,
   but there is no `python-dotenv` and no loader. Variables only take effect if
   exported/inlined in the shell. (Called out in §2.)
3. **Flat import layout dictates where you run commands.** Because the backend
   does `import matcher` / `import repository` (not `from backend import ...`),
   you must launch from the repo root (`python backend/app.py`) or from inside
   `backend/`. Running `create_app` from an arbitrary directory fails.
4. **`.claude/launch.json` is machine-specific and now untracked.** It still
   exists on disk from the original author and contains a hardcoded Windows path
   (`C:\Users\...\.venv\Scripts\python.exe`) and port `5000`. It is git-ignored
   now, so it won't mislead new clones — **do not rely on it**; use the commands
   in this guide instead.
5. **Debug mode is ON by default.** `FLASK_DEBUG` defaults to `1`, enabling the
   reloader and interactive debugger. Fine for local dev; set `FLASK_DEBUG=0`
   for anything shared or deployed.
6. **No default password / auth anywhere.** The app has no login and no secrets
   to configure — anyone with a party code can act on that party. This is a
   known design gap (see `contracts/api_contract.md` → "Known gaps"), not a
   missing setup step.

**Findings — clean (no action needed):**

- **Dependencies are complete.** The backend imports only `flask`,
  `flask_sqlalchemy`, and `werkzeug` (plus stdlib: `os`, `re`, `datetime`,
  `pathlib`, `random`, `string`, `unicodedata`, `secrets`). All third-party ones
  are in `requirements.txt`.
- **No hardcoded local paths in product code.** Paths are derived from
  `Path(__file__)` (`BACKEND_DIR`/`ROOT_DIR`/`FRONTEND_DIR`/`INSTANCE_DIR`), so
  the project is location-independent. The only absolute paths left are in the
  untracked `.claude/launch.json` and the archived docs under `docs/archive/`.
- **Database needs no manual setup.** Auto-created via `db.create_all()` on
  startup; no migration tool required.
- **No Node.js / build step.** Static frontend, served directly by Flask.

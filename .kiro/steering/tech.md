# Tech stack and commands

- Backend: Python 3.11+ with Flask and Flask-SQLAlchemy. SQLite by default
  (`instance/party.db`, created on first run and git-ignored).
- Frontend: static HTML, CSS, and vanilla JavaScript served by the same Flask
  app. No build step and no framework.
- Matching: pure-Python keyword matcher in `backend/matcher.py`, no external
  services.
- Deployment: gunicorn.

## Commands (run from the repo root with the venv active)

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Run the app (serves frontend and API). Do not use port 5000 on macOS.
PORT=5001 python backend/app.py

# Run the test suite. Keep it green after every backend change.
python -m pytest backend -q
```

## Configuration

Settings come from environment variables (`HOST`, `PORT`, `FLASK_DEBUG`,
`DATABASE_URL`); see `.env.example`. Never commit `.env` or real secrets.

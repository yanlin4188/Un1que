# Un1que

Costume collision detection system for parties.

## Quick Start

**Terminal 1** - Backend:
```bash
cd /Users/tim_gu/Documents/GitHub/Un1que
PORT=5001 python3 backend/app.py
```

**Terminal 2** - Frontend:
```bash
cd /Users/tim_gu/Documents/GitHub/Un1que/frontend
python3 -m http.server 8000
```

**Browser**: http://localhost:8000

## Features

- **Organizer**: Create party with 8-char code (XXXX-XXXX), finish party
- **Guest**: Join party, enter costume keywords, check for collisions
- **Collision Detection**: Clash (exact match), Similar (partial match), Unique (no match)
- **Auto Kick-out**: Guests notified with modal when party finishes

## Testing

```bash
# Run all tests
python3 -m pytest backend/test_app.py -v
```

## Project Structure

```
frontend/          # Static HTML/CSS/JS
  ├── index.html
  ├── create_room.html
  ├── party_created.html
  ├── join_room.html
  ├── costume_check.html
  └── *.js

backend/           # Flask API
  ├── app.py
  ├── repository.py
  ├── models.py
  ├── matcher.py
  ├── database.py
  └── test_*.py

instance/
  └── party.db    # SQLite (auto-created)

requirements.txt   # Dependencies
```

## API Endpoints

- `POST /api/parties` - Create party
- `GET /api/parties/{code}` - Get party info
- `POST /api/parties/{code}/join` - Join party
- `POST /api/parties/{code}/attendees/{id}/costume` - Check costume
- `POST /api/parties/{code}/finish` - Finish party (delete all data)

## Status

✅ All features implemented
✅ 21/21 tests passing
✅ Database cleanup working

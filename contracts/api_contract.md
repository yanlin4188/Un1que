# Un1que API Contract

**Source of truth for every frontend ↔ backend interaction.**

This document is derived strictly from the real implementation in
`backend/app.py`, `backend/repository.py`, and `backend/models.py`. If code and
this file ever disagree, that is a bug: **update this contract first**, then
change the code and tests to match (see `AGENTS.md`).

- Last reconciled against: `backend/app.py` (routes), `repository.py`, `models.py`.
- Base URL: same origin as the served frontend by default; configurable via
  `frontend/config.js` → `window.UN1QUE_API_BASE`.

---

## Conventions

- **Content type:** JSON in, JSON out (except the static frontend and the
  file-less `/judge-costume`, which also accepts JSON).
- **Envelope:** every API response is a JSON object with a boolean `success`.
  - Success: `{"success": true, ...payload}`.
  - Failure: `{"success": false, "message": "<human-readable reason>"}` with a
    4xx/5xx status.
- **Party codes:** stored and returned in `XXXX-XXXX` form (8 uppercase
  alphanumeric chars + a dash, e.g. `A3KZ-91QD`). On **input**, codes are
  case-insensitive and any dashes/spaces are ignored, so `a3kz91qd` and
  `A3KZ-91QD` resolve to the same party.
- **Field naming:** snake_case everywhere (`organizer_name`, `member_count`,
  `has_costume`, `shared_keywords`, `clash_count`, `similar_count`).
- **Privacy:** other guests' costume keywords/descriptions are **never**
  returned. A costume check reports only *whether* and *how many* others are
  similar, plus the requester's **own** overlapping keywords.
- **CORS:** `/api/*` and `/judge-costume` send
  `Access-Control-Allow-Origin: *` and allow `GET, POST, PUT, PATCH, OPTIONS`.

---

## Shared object shapes

### Party object (`party`)
Returned by create / get / join.

| Field            | Type                  | Notes                                             |
|------------------|-----------------------|---------------------------------------------------|
| `code`           | string                | `XXXX-XXXX` form.                                 |
| `title`          | string                |                                                   |
| `organizer_name` | string                |                                                   |
| `location`       | string \| null        |                                                   |
| `starts_at`      | string (ISO) \| null  | Naive ISO 8601, e.g. `2026-10-31T20:00:00`.       |
| `member_count`   | integer               | Count of attendees whose `status == "going"`.     |
| `members`        | array of member objs  | See below. **No ids, no costumes.**               |

**Member object** (inside `party.members`):

| Field         | Type    | Notes                                          |
|---------------|---------|------------------------------------------------|
| `name`        | string  |                                                |
| `status`      | string  | `"going"` or `"not_going"`.                    |
| `has_costume` | boolean | True once the attendee has saved any keywords. |

### Attendee object (`attendee`)
Your **own** record, returned by create / join / rsvp / costume. Never includes
costume keywords.

| Field         | Type    | Notes                                   |
|---------------|---------|-----------------------------------------|
| `id`          | integer |                                         |
| `name`        | string  |                                         |
| `status`      | string  | `"going"` or `"not_going"`.             |
| `has_costume` | boolean |                                         |

### Costume result object (`result`)
Returned by the costume endpoints (`UniquenessResult.to_dict()` in `matcher.py`).

| Field             | Type            | Notes                                                        |
|-------------------|-----------------|--------------------------------------------------------------|
| `level`           | string          | `"unique"` \| `"similar"` \| `"clash"`.                      |
| `clash`           | boolean         | True iff `level == "clash"`.                                 |
| `clash_count`     | integer         | Other guests at/above the clash threshold.                   |
| `similar_count`   | integer         | Other guests at/above the similar threshold (incl. clashes). |
| `score`           | integer (0–10)  | 10 = nobody is close.                                        |
| `message`         | string          | Short headline for the user.                                 |
| `feedback`        | string          | Longer suggestion text.                                      |
| `shared_keywords` | array of string | The requester's **own** overlapping keywords.                |

---

## Endpoints

### GET `/api/health`
Liveness check.
- **200** → `{"success": true, "service": "un1que"}`

---

### POST `/api/parties`
Create a party; the organizer is added as the first attendee (status `going`).

**Request body**

| Field            | Type   | Required | Rules                                        |
|------------------|--------|----------|----------------------------------------------|
| `title`          | string | yes      | ≤ 120 chars, non-blank.                      |
| `organizer_name` | string | yes      | ≤ 80 chars, non-blank.                       |
| `location`       | string | no       | ≤ 200 chars.                                 |
| `starts_at`      | string | no       | ISO 8601; tz-aware values stored as UTC.     |
| `finish_password`| string | no       | 3-digit numeric password (e.g. `"123"`).     |

- **201** → `{"success": true, "party": {...}, "attendee": {...}}`
- **400** → missing/blank `title` or `organizer_name`, over-length field, or
  an unparseable `starts_at`.

---

### GET `/api/parties/<code>`
Fetch party details / validate a code. Public; used by join and by the guest
"is the party still alive?" poll.

- **200** → `{"success": true, "party": {...}}`
- **404** → `{"success": false, "message": "No party found with that code"}`

---

### POST `/api/parties/<code>/join`
Join (or re-join) a party by name. Join is an **upsert**: re-posting the same
name in the same party returns the existing attendee rather than duplicating.

**Request body**

| Field  | Type   | Required | Rules                    |
|--------|--------|----------|--------------------------|
| `name` | string | yes      | ≤ 80 chars, non-blank.   |

- **201** → `{"success": true, "party": {...}, "attendee": {...}}`
- **404** → party not found.
- **400** → missing/blank/over-length `name`.

> Note: the response status is **201 even when re-joining** an existing
> attendee, because `repository.join_party()` performs an upsert.

---

### POST `/api/parties/<code>/finish`
Hard-delete the party and all its attendees (cascade). Guests polling
`GET /api/parties/<code>` will then receive 404.

**Request body** (optional)

| Field    | Type   | Required | Notes                                      |
|----------|--------|----------|--------------------------------------------|
| `password` | string | no       | Required if party was created with a password. |

- **200** → `{"success": true, "message": "Party has been finished and deleted"}`
- **403** → password required or incorrect.
- **404** → party not found.

> If a party has a `finish_password`, it must be provided to finish the party.
> Any caller without the correct password receives 403.

---

### POST `/api/parties/<code>/verify-password`
Check if a password is correct for a party (without finishing it).

**Request body**

| Field    | Type   | Required | Rules                    |
|----------|--------|----------|--------------------------|
| `password` | string | yes      | 3-digit numeric string.  |

- **200** → `{"success": true, "message": "Password correct"}`
- **403** → password incorrect or missing.
- **404** → party not found.

---

### RSVP `/api/parties/<code>/attendees/<id>/rsvp`  (PATCH | PUT | POST)
Set an attendee's going/not-going status. `not_going` attendees are excluded
from `member_count` and from costume matching.

**Request body**

| Field    | Type   | Required | Rules                              |
|----------|--------|----------|------------------------------------|
| `status` | string | yes      | `"going"` or `"not_going"` only.   |

- **200** → `{"success": true, "attendee": {...}}`
- **400** → invalid `status`.
- **404** → party not found, or attendee not in this party.

---

### POST | PUT `/api/parties/<code>/attendees/<id>/costume`
Save the attendee's costume **and** return the collision result in one call.

**Request body** — provide exactly one of:

| Field         | Type            | Notes                                                  |
|---------------|-----------------|--------------------------------------------------------|
| `keywords`    | array of string | Pre-split keyword phrases.                             |
| `description` | string          | Free text; server splits it into keywords.             |

Rules: description ≤ 400 chars; at most 20 keywords, each ≤ 50 chars; the text
must contain at least one meaningful (non-stopword) term; stored keyword string
≤ 500 chars.

- **200** → `{"success": true, "attendee": {...}, "result": {...}}`
- **400** → no usable keywords/description, over-length, or `keywords` not a list.
- **404** → party not found, or attendee not in this party.

---

### GET `/api/parties/<code>/attendees/<id>/costume`
Re-check the attendee's **already-saved** costume (guests who joined later may
now clash). Does not modify data.

- **200** → `{"success": true, "attendee": {...}, "result": {...}}`
- **404** → party/attendee not found, **or** the attendee hasn't submitted a
  costume yet (`"You haven't submitted a costume yet"`).

---

### POST `/judge-costume`
Compatibility route for a form-style flow. Saves the costume when an
`attendee_id` is given, otherwise runs a check-only preview against everyone
already in the party. Unlike the other endpoints, the result fields are
**flattened into the top-level object** (not nested under `result`).

**Request body**

| Field                 | Type    | Required | Notes                                             |
|-----------------------|---------|----------|---------------------------------------------------|
| `party_code`          | string  | yes      | Party to check against.                           |
| `description` *or* `costume_description` | string | one of | Free-text costume.                 |
| `keywords`            | array   | (alt)    | May be sent instead of a description.             |
| `attendee_id`         | integer | no       | When present, the costume is saved for that guest.|

- **200** → `{"success": true, "participant_name": <string|null>, "saved": <bool>,
  "level", "clash", "clash_count", "similar_count", "score", "message",
  "feedback", "shared_keywords"}`
- **400** → no usable keywords/description.
- **404** → party not found, or `attendee_id` not in this party.

---

### Static frontend
- **GET `/`** → `index.html`.
- **GET `/<file>`** → files in `frontend/` (e.g. `/style.css`, `/join_room.html`).

---

## Error status reference

| Status | When                                                              |
|--------|-------------------------------------------------------------------|
| 400    | Validation failure (missing/invalid/over-length input).           |
| 404    | Party or attendee not found (also returned by `/api/<anything>`). |
| 500    | Unexpected server error → `"Something went wrong on the server"`. |

Non-API, non-matching paths fall through to Flask's normal static/404 handling.

---

## Capabilities present in the model/repository but **NOT wired up** (do not use yet)

These exist in `models.py` / `repository.py` from an earlier proposed design
(see `docs/archive/`). **No route reads or writes them.** Treat them as
**reserved / pending**. Do not build frontend features against them, and do not
add them to this contract's live endpoints until a route actually implements
them — at which point this section must be updated.

- `Attendee.password_hash` — stored but never set or checked by any route.
- `Attendee.token` + `repository.set_attendee_token()` /
  `get_attendee_by_token()` — no auth/token flow exists on any endpoint.
- `Attendee.is_organizer` — never set to `True` by any route (the organizer is
  just the first attendee by join order).
- `Attendee.kicked_at` + `repository.kick_attendee()` — no kick endpoint.
- `Attendee.costume_description` + `repository.save_costume()` — the live
  costume routes call `save_costume_keywords()` (keywords only); the raw
  description is not persisted.
- `Party.ended_at` + `repository.end_party()` — the live "finish" flow is a
  **hard delete** (`delete_party`), not a soft end.

## Known gaps / risks (for maintainers)

- **No authentication on destructive actions.** `POST /.../finish` and RSVP/
  costume writes trust whoever has the code and ids. Fine for a trusted-group
  party app; revisit before any public deployment.
- **`/judge-costume` vs `/costume` duplication.** Two shapes for "save + check"
  exist. Prefer the nested-`result` `/costume` endpoints for new work; keep
  `/judge-costume` only for the existing form flow.

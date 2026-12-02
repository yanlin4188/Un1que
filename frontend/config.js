/**
 * config.js
 * ---------
 * Single place to configure how the frontend reaches the backend.
 *
 * Leave UN1QUE_API_BASE as "" (empty) when the Flask backend serves these
 * pages itself (the normal setup): requests go to the same origin, so
 * "/api/..." hits the API with no CORS involved.
 *
 * Set it to the backend origin ONLY when you open the frontend from a
 * different server/port than the API — for example VS Code Live Server on
 * :5500 talking to Flask on :5001:
 *
 *     window.UN1QUE_API_BASE = 'http://localhost:5001';
 *
 * Load this file BEFORE api.js on every page.
 */
window.UN1QUE_API_BASE = window.UN1QUE_API_BASE || '';

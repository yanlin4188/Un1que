/**
 * config.js
 * ---------
 * Single place to configure how the frontend reaches the backend.
 *
 * Normal setup (recommended): run the Flask app and open it at its own
 * address, e.g. http://127.0.0.1:5001/ . Flask serves these pages, so
 * requests stay on the same origin ("/api/...") and no CORS is involved.
 *
 * Dev setup (frontend served by something other than Flask): when the pages
 * are opened from a static file server (`python3 -m http.server 8000`, VS Code
 * Live Server on :5500), an IDE preview pane (any local port), or a leftover
 * :5000 tab, the page's own origin is NOT the API. This file then points the
 * API at the backend's port (5001) automatically, instead of sending
 * "/api/..." to that other server, which answers 403/501.
 *
 * Precedence:
 *   1. window.UN1QUE_API_BASE set before this file loads (always wins).
 *   2. http://<loopback host>:5001 when the page is on any other loopback port.
 *   3. "" (same origin) — Flask's own origin, and production.
 *
 * Port 5000 is deliberately never used: on macOS it belongs to the AirPlay
 * Receiver, which answers every request with a bare 403 Forbidden.
 *
 * Load this file BEFORE api.js on every page.
 */
(function (global) {
  if (typeof global.UN1QUE_API_BASE === 'string') return; // explicit override wins

  const BACKEND_PORT = 5001;
  const host = global.location.hostname;
  const port = global.location.port;
  // Loopback spellings a browser may report (IPv6 usually keeps its brackets).
  const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]'];
  const apiHost = host === '::1' ? '[::1]' : host;

  // On this machine the API is the Flask app on :5001. Any other loopback
  // origin — IDE preview pane, static dev server, stale :5000 tab — is not
  // the API, so target :5001 explicitly instead of assuming same-origin.
  if (LOOPBACK_HOSTS.indexOf(host) !== -1 && port !== String(BACKEND_PORT)) {
    global.UN1QUE_API_BASE = 'http://' + apiHost + ':' + BACKEND_PORT;
  } else {
    global.UN1QUE_API_BASE = '';
  }
})(window);

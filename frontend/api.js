/**
 * api.js
 * ------
 * Shared request layer for every Un1que page.
 *
 * All frontend scripts talk to the backend THROUGH this module, so the
 * base URL, JSON parsing, timeouts and error handling live in one place
 * (never hardcode "http://localhost:5001" in a page script again).
 *
 * Base URL resolution, in order:
 *   1. window.UN1QUE_API_BASE  — set this in a page if you need to override
 *      (e.g. when serving the frontend from a different origin than the API).
 *   2. ""  (same origin) — the default, because backend/app.py serves these
 *      static files itself, so "/api/..." resolves to the Flask app.
 *
 * Usage:
 *   const data = await Un1queApi.post('/api/parties', { title, organizer_name });
 *   const data = await Un1queApi.get(`/api/parties/${code}`);
 *
 * On a non-2xx response or network failure, the returned promise rejects
 * with an Error whose `.message` is the backend's {"message": ...} when
 * available, and whose `.status` is the HTTP status (0 for network/timeout).
 */

(function (global) {
  const DEFAULT_TIMEOUT_MS = 10000;

  function base() {
    return global.UN1QUE_API_BASE || '';
  }

  class ApiError extends Error {
    constructor(message, status) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
    }
  }

  /**
   * Turn a bare HTTP status into a message that says how to fix the setup.
   * Only used when the response body carries no {"message": ...} of its own.
   */
  function describeFailure(status) {
    if (status === 403) {
      return 'The server refused the request (403). On macOS, port 5000 is ' +
        'used by the AirPlay Receiver, not by Un1que. Open the app at the ' +
        'backend address instead (http://127.0.0.1:5001/).';
    }
    if (status === 501 || status === 404) {
      return `Server error (${status}). The API address looks wrong — this page ` +
        'is probably served by a static dev server. Open http://127.0.0.1:5001/ ' +
        'or set window.UN1QUE_API_BASE in frontend/config.js.';
    }
    return `Server error (${status})`;
  }

  /**
   * Core request helper. Prefer get()/post()/del() below.
   * @param {string} path  e.g. "/api/parties" (leading slash recommended)
   * @param {object} [options]  fetch options; `json` is serialised as the body
   * @returns {Promise<object>} the parsed JSON body on success
   */
  async function request(path, options = {}) {
    const { json, timeout = DEFAULT_TIMEOUT_MS, headers = {}, ...rest } = options;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const init = { ...rest, headers: { ...headers }, signal: controller.signal };
    if (json !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(json);
    }

    let response;
    try {
      response = await fetch(base() + path, init);
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        throw new ApiError('Request timed out — is the backend running?', 0);
      }
      throw new ApiError('Could not reach the server.', 0);
    }
    clearTimeout(timer);

    let data = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    }

    if (!response.ok) {
      const message = (data && data.message) || describeFailure(response.status);
      throw new ApiError(message, response.status);
    }
    if (data === null) {
      throw new ApiError('Server returned an unexpected (non-JSON) response.', response.status);
    }
    return data;
  }

  function get(path, options) {
    return request(path, { ...options, method: 'GET' });
  }

  function post(path, json, options) {
    return request(path, { ...options, method: 'POST', json });
  }

  function patch(path, json, options) {
    return request(path, { ...options, method: 'PATCH', json });
  }

  function del(path, options) {
    return request(path, { ...options, method: 'DELETE' });
  }

  global.Un1queApi = { request, get, post, patch, del, ApiError, base };
})(window);

/**
 * Temporary debug logger for outgoing client HTTP requests.
 * Remove this file and its import in main.jsx when done debugging.
 */

const SENSITIVE_KEYS = new Set([
  "password",
  "newpassword",
  "otp",
  "apikey",
  "api_key",
  "authorization",
  "token",
  "secret",
  "privatekey",
]);

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : redact(v);
    }
    return out;
  }
  return value;
}

function summarizeBody(body) {
  if (body == null) return undefined;
  if (typeof body === "string") {
    try {
      return redact(JSON.parse(body));
    } catch {
      return `<string length=${body.length}>`;
    }
  }
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return "<FormData>";
  }
  return `<${typeof body}>`;
}

export function installDebugFetchLogger() {
  if (typeof window === "undefined" || window.__debugFetchInstalled) return;
  window.__debugFetchInstalled = true;

  const originalFetch = window.fetch.bind(window);
  let seq = 0;

  window.fetch = async (input, init = {}) => {
    const id = ++seq;
    const method = (
      init.method ||
      (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const url = input instanceof Request ? input.url : String(input);
    const start = performance.now();
    const body = summarizeBody(init.body);

    if (body !== undefined) {
      console.log(`[DEBUG][CLIENT] --> #${id} ${method} ${url}`, body);
    } else {
      console.log(`[DEBUG][CLIENT] --> #${id} ${method} ${url}`);
    }

    try {
      const response = await originalFetch(input, init);
      const ms = Math.round(performance.now() - start);
      console.log(
        `[DEBUG][CLIENT] <-- #${id} ${method} ${url} ${response.status} ${response.statusText} (${ms}ms)`,
      );
      return response;
    } catch (error) {
      const ms = Math.round(performance.now() - start);
      console.error(
        `[DEBUG][CLIENT] <-- #${id} ${method} ${url} FAILED (${ms}ms)`,
        error,
      );
      throw error;
    }
  };
}

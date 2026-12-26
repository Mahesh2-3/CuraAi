/**
 * Temporary debug logger for incoming Express requests and outgoing Axios requests.
 * Remove this file and its references in app.js when done debugging.
 */

const axios = require("axios");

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
  "pass",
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

function nowIso() {
  return new Date().toISOString();
}

let incomingSeq = 0;
let outgoingSeq = 0;

function requestLoggerMiddleware(req, res, next) {
  const id = ++incomingSeq;
  const start = Date.now();
  const method = req.method;
  const url = req.originalUrl || req.url;
  const hasBody =
    req.body && typeof req.body === "object" && Object.keys(req.body).length > 0;

  if (hasBody) {
    console.log(
      `[${nowIso()}][DEBUG][SERVER] --> #${id} ${method} ${url}`,
      JSON.stringify(redact(req.body)),
    );
  } else {
    console.log(`[${nowIso()}][DEBUG][SERVER] --> #${id} ${method} ${url}`);
  }

  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(
      `[${nowIso()}][DEBUG][SERVER] <-- #${id} ${method} ${url} ${res.statusCode} (${ms}ms)`,
    );
  });

  next();
}

function installAxiosDebugLogger() {
  if (axios.__debugLoggerInstalled) return;
  axios.__debugLoggerInstalled = true;

  axios.interceptors.request.use(
    (config) => {
      const id = ++outgoingSeq;
      config._debugId = id;
      config._debugStart = Date.now();
      const method = (config.method || "GET").toUpperCase();
      const url = config.baseURL ? `${config.baseURL}${config.url}` : config.url;
      console.log(
        `[${nowIso()}][DEBUG][SERVER][OUT] --> #${id} ${method} ${url}`,
      );
      return config;
    },
    (error) => {
      console.error(
        `[${nowIso()}][DEBUG][SERVER][OUT] request setup FAILED:`,
        error.message,
      );
      return Promise.reject(error);
    },
  );

  axios.interceptors.response.use(
    (response) => {
      const { _debugId: id, _debugStart: start, method, url } = response.config;
      const ms = start ? Date.now() - start : 0;
      console.log(
        `[${nowIso()}][DEBUG][SERVER][OUT] <-- #${id} ${(method || "GET").toUpperCase()} ${url} ${response.status} (${ms}ms)`,
      );
      return response;
    },
    (error) => {
      const cfg = error.config || {};
      const id = cfg._debugId || "?";
      const ms = cfg._debugStart ? Date.now() - cfg._debugStart : 0;
      const status = error.response ? error.response.status : "NO_RESPONSE";
      console.error(
        `[${nowIso()}][DEBUG][SERVER][OUT] <-- #${id} ${(cfg.method || "GET").toUpperCase()} ${cfg.url} ${status} (${ms}ms) ${error.message}`,
      );
      return Promise.reject(error);
    },
  );
}

module.exports = { requestLoggerMiddleware, installAxiosDebugLogger };

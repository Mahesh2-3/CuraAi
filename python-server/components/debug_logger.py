"""
Temporary debug logger for incoming Flask requests and outgoing HTTP (OpenAI/Groq) calls.
Remove this file and its references when done debugging.
"""

import time
import itertools
from datetime import datetime, timezone
import httpx
from flask import request, g

SENSITIVE_KEYS = {
    "password",
    "newpassword",
    "otp",
    "apikey",
    "api_key",
    "authorization",
    "token",
    "secret",
    "privatekey",
}

_in_seq = itertools.count(1)
_out_seq = itertools.count(1)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def _redact(value):
    if isinstance(value, list):
        return [_redact(item) for item in value]
    if isinstance(value, dict):
        return {
            k: ("[REDACTED]" if k.lower() in SENSITIVE_KEYS else _redact(v))
            for k, v in value.items()
        }
    return value


def install_flask_debug_logger(app):
    @app.before_request
    def _log_incoming_request():
        g._debug_id = next(_in_seq)
        g._debug_start = time.perf_counter()
        payload = request.get_json(silent=True)
        if payload:
            print(
                f"[{_now_iso()}][DEBUG][PYTHON-SERVER] --> #{g._debug_id} {request.method} {request.path} {_redact(payload)}",
                flush=True,
            )
        else:
            print(
                f"[{_now_iso()}][DEBUG][PYTHON-SERVER] --> #{g._debug_id} {request.method} {request.path}",
                flush=True,
            )

    @app.after_request
    def _log_outgoing_response(response):
        req_id = getattr(g, "_debug_id", "?")
        start = getattr(g, "_debug_start", None)
        ms = round((time.perf_counter() - start) * 1000) if start is not None else 0
        print(
            f"[{_now_iso()}][DEBUG][PYTHON-SERVER] <-- #{req_id} {request.method} {request.path} {response.status_code} ({ms}ms)",
            flush=True,
        )
        return response


def create_logged_httpx_client() -> httpx.Client:
    def _on_request(httpx_request: httpx.Request):
        req_id = next(_out_seq)
        httpx_request.extensions["debug_id"] = req_id
        httpx_request.extensions["debug_start"] = time.perf_counter()
        print(
            f"[{_now_iso()}][DEBUG][PYTHON-SERVER][OUT] --> #{req_id} {httpx_request.method} {httpx_request.url}",
            flush=True,
        )

    def _on_response(httpx_response: httpx.Response):
        req_id = httpx_response.request.extensions.get("debug_id", "?")
        start = httpx_response.request.extensions.get("debug_start")
        ms = round((time.perf_counter() - start) * 1000) if start is not None else 0
        print(
            f"[{_now_iso()}][DEBUG][PYTHON-SERVER][OUT] <-- #{req_id} {httpx_response.request.method} {httpx_response.request.url} {httpx_response.status_code} ({ms}ms)",
            flush=True,
        )

    return httpx.Client(
        event_hooks={
            "request": [_on_request],
            "response": [_on_response],
        }
    )

# Project Change Log

## 2026-12-26 | Conversation ID: `1cab58d7-decf-4a1f-9192-5eaadfe9f8f0`

- Fixed the ESLint config file in the client folder. It now matches the installed React Hooks plugin version. ESLint can now run without crashing.
- Fixed the CORS setting in the server folder to read `PYTHON_URL` instead of `PYTHON_SERVER_URL`.
- Added trailing slashes to the Python disease API URLs in the server folder.
- Handled missing user errors in `addDisease.js` so the route does not crash.
- Fixed threat percentage check in `chat.js` so a value of `0` is saved properly.
- Added safe optional checks in `analysis.js` for missing conversation data.
- Added missing input checks to `create-default.js` and `delete-convo.js`. Both routes now return error 400 when required IDs are missing.

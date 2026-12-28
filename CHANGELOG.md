# Project Change Log

## 2026-12-26 | Conversation ID: `1cab58d7-decf-4a1f-9192-5eaadfe9f8f0`

- Fixed the ESLint config file in the client folder. It now matches the installed React Hooks plugin version. ESLint can now run without crashing.
- Fixed the CORS setting in the server folder to read `PYTHON_URL` instead of `PYTHON_SERVER_URL`.
- Added trailing slashes to the Python disease API URLs in the server folder.
- Handled missing user errors in `addDisease.js` so the route does not crash.
- Fixed threat percentage check in `chat.js` so a value of `0` is saved properly.
- Added safe optional checks in `analysis.js` for missing conversation data.
- Added missing input checks to `create-default.js` and `delete-convo.js`. Both routes now return error 400 when required IDs are missing.
- Removed a duplicate `os` import in `python-server/main.py`.
- Cleaned up `python-server/analysis.py` so it reads JSON data only once.
- Allowed disease API routes in `python-server` to work with or without a trailing slash. This stops HTTP 308 redirects on POST requests.
- Stopped tracking Python cache files inside `__pycache__` folders. They are already listed in `.gitignore`.
- Added a temporary fetch debug logger in `client/src/utils/debugLogger.js` and enabled it in `client/src/main.jsx`. It logs every outgoing client request and response.
- Added a temporary debug logger in `server/debugLogger.js` and enabled it in `server/app.js`. It logs every incoming Express request and every outgoing Axios request.
- Added a temporary debug logger in `python-server/components/debug_logger.py`. It logs every incoming Flask request and every outgoing AI API request.
- All three debug loggers hide sensitive fields like passwords, OTPs, and API keys.
- Replaced unavailable Groq model `llama-3.3-70b-versatile` with `openai/gpt-oss-120b` in all five `python-server` files. It can also be changed using the `GROQ_MODEL` env variable.
- Fixed date and age calculation in `python-server/get_summary.py`. It now parses ISO and Firestore dates, computes the exact age, and sends today's date to the AI.
- Added an 18+ age restriction on account creation in `client/src/pages/auth/Signup.jsx` (both date picker max date and form validation).
- Updated the age check in `client/src/pages/EditProfile.jsx` from 15+ to 18+ so users cannot set an underage DOB after signup.
- Fixed `calculateAge` in `client/src/pages/Profile.jsx` to use exact calendar dates and handle invalid or future dates.
- Added `client/src/components/AutoGrowTextarea.jsx`. It grows smoothly as you type, stops at a fixed max height, and then shows a scrollbar.
- Replaced every `<textarea>` across `Home.jsx`, `DiseaseChat.jsx`, `Diseases.jsx`, `EditProfile.jsx`, and `ReportProblem.jsx` with `AutoGrowTextarea`.
- Added `client/src/utils/normalizeMarkdown.js` to fix escaped newlines, quotes, and code fences from AI replies so Markdown renders cleanly instead of raw text.
- Applied `normalizeMarkdown` in `DiseaseChat.jsx`, `DiseaseDetail.jsx` (recommendations and analysis), `Home.jsx`, `GetSummary.jsx`, and `ManageSummary.jsx`. Also added the loading dot in `DiseaseChat.jsx`.
- Added a Markdown cleanup step in `python-server/diseases/disease_analysis.py` before returning JSON replies.
- Added `.env.example` template files in `client/`, `server/`, and `python-server/` with placeholder values only. No real secrets were included.
- Rewrote `README.md` in the root folder, `client/`, `server/`, and `python-server/` with badges, architecture diagram, setup steps, endpoint tables, and blank screenshot placeholders.
- Fixed Report a Problem page to use `VITE_SERVER_URL` instead of missing `VITE_BACKEND_URL`. Replaced the browser alert with inline error messages and fixed the submitted typo.
- Reduced login, signup, and password reset latency by forcing IPv4 DNS order in `server/app.js`, pooling SMTP and sending OTP emails asynchronously, and running parallel Firebase requests in `authContext.tsx` and `Signup.jsx`.
- Switched OTP generation to `crypto.randomInt` and escaped HTML inside report emails.
- Improved profile image upload in `uploadCloudinary.js` and `EditProfile.jsx` with file type/size checks (max 5 MB), timeout, retry on network errors, clear error messages, and merge-safe Firestore writes.
- Added strict input validation across login, signup, forgot password, onboarding, profile editing, diseases, chat, and report forms as well as backend auth and report routes.
- Redesigned the UI with a cohesive slate-and-teal clinical theme, Plus Jakarta Sans & Inter fonts, split-panel auth layout (`AuthShell.jsx`), starter chat prompts, severity progress bars on disease cards, and dark-mode error states. Fixed the white divider bug in `Settings.jsx` and removed `alert()` in Delete Account.
- Enabled `trust proxy` and silenced proxy header validation errors in `server/app.js` for Vercel.
- Stopped swallowing errors silently in `ai-response.js`, `getdeaultData.js`, `analysis.js`, `get-summary.js`, `addDisease.js`, and `disease/chat.js`. They now log the exact failure reason and return HTTP 500 when something breaks.
- Ran message queries in parallel inside `ai-response.js` and trimmed trailing slashes on `PYTHON_URL`.
- Hardened `server/firebase.js` to strip accidental outer quotes, normalize escaped newlines, and log non-secret `projectId` and `clientEmail` on startup to diagnose Vercel auth errors.

## 2026-12-28 | Conversation ID: `1cab58d7-decf-4a1f-9192-5eaadfe9f8f0`

- Removed temporary debug loggers from `client/`, `server/`, and `python-server/`.
- Removed temporary diagnostic logs and raw payload dump from `server/components/ai-response.js`, `server/components/get-summary.js`, and `server/firebase.js`.
- Added `*.log` and `CHANGELOG.md` to `.gitignore`.
- Updated folder trees in all four `README.md` files to match the cleaned codebase.
- Embedded the 6 captured screenshots from `docs/screenshots/` into `README.md` and `client/README.md` with accurate captions, and removed empty screenshot placeholders from `server/README.md` and `python-server/README.md`.

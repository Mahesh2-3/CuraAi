<div align="center">

# CuraAi — AI Microservice (`python-server/`)

**Python Flask + Waitress microservice powering personalized medical chat, clinical analysis, health summaries, and condition recommendations via Groq LLM API.**

![Python](https://img.shields.io/badge/Python-3.8%2B-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)
![Waitress](https://img.shields.io/badge/Waitress-3.0.2-4B8BBE)
![OpenAI SDK](https://img.shields.io/badge/OpenAI_SDK-1.63.1-412991?logo=openai&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-openai%2Fgpt--oss--120b-F55036)

[What It Does](#-what-it-does) • [Screenshots](#-screenshots) • [API Endpoints](#-api-endpoints) • [Setup](#-local-setup) • [Env Vars](#-environment-variables) • [Main README](../README.md)

</div>

---

## 📖 What It Does

The `python-server/` microservice handles all LLM inference and prompt engineering for CuraAi using the OpenAI Python SDK pointed at the Groq API (`https://api.groq.com/openai/v1`):

- **Personalized Chat (`/chat`)**: Injects user profile details and AI behavior settings into [`prompts/prompt.txt`](./prompts/prompt.txt) and returns structured Markdown responses.
- **Conversation Analysis (`/analysis`)**: Converts a chat transcript into a concise, single-paragraph clinical summary stored for long-term health tracking.
- **Health Summary (`/get-summary`)**: Combines user basic info, conversation reports, and disease records for a given time range (`7d`, `30d`, `overall`). Computes **exact server-side Current Date, formatted Date of Birth, and Age** (supporting ISO strings, `YYYY-MM-DD`, and Firestore timestamp dicts) so the AI never guesses dates or age.
- **Disease Recommendations (`/disease/recommendations`)**: Generates safe, non-prescriptive lifestyle recommendations returned as strict JSON.
- **Disease Analysis & Chat (`/disease/disease_analysis`)**: Analyzes ongoing condition chats and returns strict JSON containing a Markdown `reply`, new `analysis` bullet points, and optional `threatUpdate` percentage. Strips accidental outer code fences and normalizes escaped newlines before returning.

Default model: **`openai/gpt-oss-120b`** (configurable via `GROQ_MODEL` environment variable).

---

## 📸 Screenshots

> Replace the placeholder comments below with screenshots of your Waitress terminal logs, health check, or AI response tests.

| Waitress Server / Debug Logs | Sample `/get-summary` or `/chat` Output |
| :---: | :---: |
| <!-- ![Python Server Logs](../docs/screenshots/python-logs.png) --> *Add screenshot here* | <!-- ![AI Output](../docs/screenshots/python-output.png) --> *Add screenshot here* |

---

## 📂 Folder Structure

```text
python-server/
├── components/
│   ├── baseSystemPrompt.py         # Injects basicInfo & aiBehavior into prompt template
│   ├── loadBasePrompt.py           # Loads prompts/prompt.txt safely via pathlib
│   └── debug_logger.py             # Temporary Flask & httpx request/response logger (redacts secrets)
├── diseases/
│   ├── disease_analysis.py         # Blueprint: /disease/disease_analysis
│   └── recommendations.py          # Blueprint: /disease/recommendations
├── prompts/
│   └── prompt.txt                  # Core personalized healthcare AI persona
├── analysis.py                     # Blueprint: /analysis
├── get_summary.py                  # Blueprint: /get-summary (with exact date/age helpers)
├── main.py                         # Flask app, CORS config, /chat & /health routes
├── run.py                          # Waitress WSGI server runner (port 5001)
├── requirements.txt                # Pinned Python dependencies
└── .env.example
```

---

## 🔌 API Endpoints

| Method | Endpoint | Body | Response |
| :---: | :--- | :--- | :--- |
| `GET` | `/health` | — | `200` `{"status": "ok"}` |
| `POST` | `/chat` | `message`, optional `basicInfo`, `aiBehavior` | `{"reply": "<markdown>"}` |
| `POST` | `/analysis` | `conversation` (list), optional `basicInfo`, `aiBehavior` | `{"report": "<paragraph>"}` |
| `POST` | `/get-summary` | `range`, `basicInfo`, `aiBehavior`, `reports`, `diseases` | Raw Markdown string |
| `POST` | `/disease/recommendations` *(or `/`)* | `diseaseName`, `details` | `{"recommendations": [...]}` |
| `POST` | `/disease/disease_analysis` *(or `/`)* | `disease`, `conversation` | `{"reply": "...", "analysis": [...], "threatUpdate": ...}` |

> Both `/disease/*` endpoints use `strict_slashes=False`, so requests work with or without a trailing slash (no `308` redirect).

---

## 🚀 Local Setup

### 1. Create a virtual environment & install dependencies

```bash
cd python-server
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and add your Groq API key:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

### 3. Run the server

```bash
# Production-style WSGI server via Waitress (recommended, port 5001)
python run.py

# OR Flask development server (debug mode with auto-reload, port 5001)
python main.py
```

Verify it is running:

```bash
curl http://127.0.0.1:5001/health
# Expected: {"status":"ok"}
```

> Waitress (`python run.py`) does **not** auto-reload when code or `.env` changes — restart it after edits.

---

## 🔑 Environment Variables

Defined in [`python-server/.env.example`](./.env.example):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | Optional | Server port (defaults to `5001`) |
| `FRONTEND_URL` | Optional | Primary allowed frontend origin for CORS |
| `FRONTEND_URL_ALT` | Optional | Secondary allowed frontend origin for CORS |
| `GROQ_API_KEY` | Yes | Groq API key from [console.groq.com](https://console.groq.com) |
| `GROQ_MODEL` | Optional | Model override (defaults to `openai/gpt-oss-120b`) |
| `API_KEY_EMAIL` | Optional | Reference email associated with the API key |

---

## 🛠 Troubleshooting

- **`401 Invalid API Key`**: Verify `GROQ_API_KEY` in `.env` is valid and active, then restart the server.
- **`404 model_not_found`**: Set `GROQ_MODEL` in `.env` to a model enabled for your Groq account (e.g. `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, or `qwen/qwen3.8-27b`).
- **CORS error**: Add your frontend origin to `FRONTEND_URL` / `FRONTEND_URL_ALT` (`localhost` and `127.0.0.1` on any port are allowed automatically).

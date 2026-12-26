<div align="center">

# CuraAi — Backend API (`server/`)

**Node.js & Express 5 REST API gateway handling OTP authentication, Firestore orchestration, email delivery, rate limiting, and AI microservice routing.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white)
![Firebase Admin](https://img.shields.io/badge/Firebase_Admin-13.6-FFCA28?logo=firebase&logoColor=black)
![Nodemailer](https://img.shields.io/badge/Nodemailer-8.0-22B573)
![Axios](https://img.shields.io/badge/Axios-1.13-5A29E4?logo=axios&logoColor=white)

[What It Does](#-what-it-does) • [Screenshots](#-screenshots) • [API Endpoints](#-api-endpoints) • [Setup](#-local-setup) • [Env Vars](#-environment-variables) • [Main README](../README.md)

</div>

---

## 📖 What It Does

The `server/` service sits securely between `client/` and `python-server/`:

- **OTP Auth & Account Management**: Generates 6-digit OTPs, stores them in Firestore with a 10-minute expiration, emails them via Nodemailer (Gmail SMTP), verifies/consumes OTPs, handles password resets, and deletes Firebase Auth accounts.
- **Chat & Analysis Pipeline**: Loads user profile + AI preferences from Firestore, sends chat history to `python-server` `/chat`, saves replies back to Firestore, and triggers `/analysis` to maintain long-term conversation reports.
- **Health Summary Orchestration**: Collects conversation reports and disease records across `7d`, `30d`, or `overall`, forwards them to `python-server` `/get-summary`, and caches the generated Markdown in Firestore.
- **Disease Tracker Bridge**: Calls `/disease/recommendations/` when adding a condition and `/disease/disease_analysis/` during disease chat, updating Firestore analysis arrays and threat-percentage history.
- **History Management & Default Settings**: Initializes default user settings, deletes single conversations (batch), and recursively deletes all user conversations.
- **Problem Reporting**: Saves bug reports to Firestore and emails both the admin and submitting user.
- **Security Middleware**: Enforces CORS allowlist (`localhost`, `127.0.0.1`, `FRONTEND_URL`, `FRONTEND_URL_ALT`, `PYTHON_URL`) and `express-rate-limit` (`100` requests / `15` minutes per IP).

---

## 📸 Screenshots

> Replace the placeholder comments below with screenshots of your server terminal logs, Postman/Thunder Client tests, or Firestore collections.

| Server Terminal / Debug Logs | API Test (Postman / curl) |
| :---: | :---: |
| <!-- ![Server Logs](../docs/screenshots/server-logs.png) --> *Add screenshot here* | <!-- ![API Test](../docs/screenshots/server-api.png) --> *Add screenshot here* |

---

## 📂 Folder Structure

```text
server/
├── components/
│   ├── auth/
│   │   └── otp.js                  # /send-otp, /verify-otp, /reset-password, /delete-account
│   ├── delete/
│   │   ├── delete-convo.js         # Delete one conversation & its messages
│   │   └── delete-all-convo.js     # Recursive delete of all conversations
│   ├── disease/
│   │   ├── addDisease.js           # Create condition + AI recommendations
│   │   └── chat.js                 # Disease chat AI reply, analysis & threat updates
│   ├── ai-response.js              # General chat AI dispatcher + triggers analysis
│   ├── analysis.js                 # Conversation clinical summary builder
│   ├── create-default.js           # Default user settings scaffold
│   ├── get-summary.js              # 7d / 30d / overall health summary generator
│   ├── getdeaultData.js            # Fetches basicInfo & settings from Firestore
│   └── report.js                   # Problem report Firestore save + emails
├── app.js                          # Express entrypoint, CORS, rate limit & route mounting
├── firebase.js                     # Firebase Admin SDK initialization (via env vars)
├── debugLogger.js                  # Temporary Express & Axios debug logger (redacts secrets)
├── package.json
└── .env.example
```

---

## 🔌 API Endpoints

| Method | Endpoint | Required Body Fields | Description |
| :---: | :--- | :--- | :--- |
| `GET` | `/` | — | Basic health check (`Hello World!`) |
| `POST` | `/auth/send-otp` | `email` | Generates & emails 6-digit OTP (10-min expiry) |
| `POST` | `/auth/verify-otp` | `email`, `otp` | Verifies and deletes OTP document |
| `POST` | `/auth/reset-password` | `email`, `otp`, `newPassword` | Resets Firebase Auth user password |
| `POST` | `/auth/delete-account` | `email` | Deletes Firestore user doc & Firebase Auth user |
| `POST` | `/ai-response` | `userId`, `conversationId` | Sends chat to `python-server /chat`, saves reply, runs `/analysis` |
| `POST` | `/analysis` | `userId`, `conversationId` | Generates & stores single-paragraph conversation report |
| `POST` | `/get-summary` | `userId`, `param` (`7d` \| `30d` \| `overall`) | Generates & stores Markdown health summary |
| `POST` | `/add-disease` | `userId`, `diseaseName`, `details` | Fetches AI recommendations and creates disease record |
| `POST` | `/disease-chat` | `userId`, `diseaseId` | Sends disease chat to AI and updates analysis/threat history |
| `POST` | `/delete-conversation` | `userId`, `conversationId` | Batch deletes conversation and its `messages` subcollection |
| `POST` | `/delete-all-conversations` | `userId` | Recursively deletes all conversations for a user |
| `POST` | `/create-default-settings` | `userId` | Creates default `settings/preferences` document if absent |
| `POST` | `/report` | `issue`, `details` (+ optional user info) | Saves bug report and emails admin & user |

---

## 🚀 Local Setup

### 1. Install dependencies

```bash
cd server
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

> Make sure `PYTHON_URL` is a full URL with scheme, e.g. `http://localhost:5001` (not `https:localhost:5001`), and `FIREBASE_PRIVATE_KEY` preserves `\n` escape sequences inside double quotes.

### 3. Run the server

```bash
# Development (auto-restarts on JS changes with nodemon)
npm run dev

# Production
npm start
```

Server listens on `http://localhost:5000` by default (or `PORT`).

> Remember to restart `npm run dev` manually after editing `.env` — `nodemon` does not reload `.env` changes automatically.

---

## 🔑 Environment Variables

Defined in [`server/.env.example`](./.env.example):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | Optional | Server port (defaults to `5000`) |
| `FRONTEND_URL` | Yes | Primary allowed frontend origin for CORS |
| `FRONTEND_URL_ALT` | Optional | Secondary allowed frontend origin for CORS |
| `PYTHON_URL` | Yes | Base URL of `python-server` (e.g. `http://localhost:5001`) |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `EMAIL_USER` | Yes | Gmail address used by Nodemailer |
| `EMAIL_PASS` | Yes | Gmail App Password used by Nodemailer |
| `ADMIN_EMAIL` | Optional | Bug report recipient (defaults to `EMAIL_USER`) |
| `FIREBASE_PROJECT_ID` | Yes | Firebase Admin project ID |
| `FIREBASE_CLIENT_EMAIL` | Yes | Firebase Admin service account email |
| `FIREBASE_PRIVATE_KEY` | Yes | Firebase Admin PEM private key (with `\n` escapes) |

---

## 📜 Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Runs `nodemon app.js` for local development |
| `npm start` | Runs `node app.js` for production |

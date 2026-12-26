<div align="center">

# CuraAi — Web Client (`client/`)

**Modern React 19 + Vite frontend for CuraAi, styled with Tailwind CSS and powered by Firebase Realtime Firestore.**

![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.13-CA4245?logo=reactrouter&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-12.9-FFCA28?logo=firebase&logoColor=black)

[Features](#-what-it-does) • [Screenshots](#-screenshots) • [Setup](#-local-setup) • [Scripts](#-available-scripts) • [Env Vars](#-environment-variables) • [Main README](../README.md)

</div>

---

## 📖 What It Does

The `client/` app is the user-facing web interface of CuraAi. It handles:

- **Authentication & Onboarding**: Email/password signup with 6-digit OTP verification, login, forgot password reset, **18+** age enforcement, and a first-time health profile onboarding wizard.
- **General AI Chat (`/`)**: Real-time Firestore listener (`onSnapshot`) for instant message updates, Markdown rendering (`react-markdown` + `remark-gfm`), and optimistic loading states.
- **Disease Tracker (`/diseases`, `/diseases/:id`, `/diseases/:id/chat`)**: Add conditions, inspect threat-level history line charts (`Chart.js`), view AI recommendations & analysis in rendered Markdown, and chat inside a condition-specific thread.
- **Health Summary (`/get-summary`)**: Displays AI-generated `7d`, `30d`, and `overall` Markdown summaries with 2-day Firestore caching and manual regeneration.
- **Care Nearby (`/care-near-by`)**: Uses browser geolocation and multiple public OpenStreetMap Overpass API mirrors to find nearby hospitals, calculate distances (Haversine formula), filter by radius, sort, and launch Google Maps directions.
- **Profile & Settings (`/profile`, `/profile/edit`, `/profile/settings/*`)**: Manage health profile (enforces `18+` DOB), customize AI behavior, manage/delete stored conversations, diseases, and summaries, review FAQs/disclaimer/terms, and submit problem reports.
- **Auto-Growing Text Inputs**: Every `<textarea>` uses the shared [`AutoGrowTextarea`](./src/components/AutoGrowTextarea.jsx) component, expanding smoothly up to a fixed max height before showing a scrollbar.

---

## 📸 Screenshots

> Replace the placeholder comments below with your screenshot files (for example inside `client/docs/screenshots/` or `../docs/screenshots/`).

| Login / Signup (18+ Check) | General AI Chat |
| :---: | :---: |
| <!-- ![Signup](../docs/screenshots/signup.png) --> *Add screenshot here* | <!-- ![Chat](../docs/screenshots/chat.png) --> *Add screenshot here* |

| Disease Detail Chart | Care Nearby |
| :---: | :---: |
| <!-- ![Disease Detail](../docs/screenshots/disease-detail.png) --> *Add screenshot here* | <!-- ![Care Nearby](../docs/screenshots/care-nearby.png) --> *Add screenshot here* |

---

## 🛠 Tech Stack

| Category | Packages |
| :--- | :--- |
| Framework & Routing | `react` 19, `react-dom` 19, `react-router-dom` 7, `vite` 7 |
| Styling & Icons | `tailwindcss` 3, `@tailwindcss/typography`, `lucide-react`, `clsx`, `tailwind-merge`, `sonner` |
| Data & Auth | `firebase` 12 (Auth, Firestore, Storage, Functions) |
| Charts & Markdown | `chart.js`, `react-chartjs-2`, `react-markdown`, `remark-gfm` |
| Quality | `eslint` 9, `eslint-plugin-react-hooks` 5, `typescript` 5 |

---

## 📂 Folder Structure

```text
client/
├── public/                 # Static assets, logo, robots.txt, sitemap.xml
├── src/
│   ├── components/
│   │   ├── AutoGrowTextarea.jsx   # Smooth auto-resizing textarea with max-height scroll
│   │   ├── ChatAttachment.jsx     # Image and file attachment renderer
│   │   ├── ConfirmModal.jsx       # Reusable confirmation/alert dialog
│   │   └── Layout.jsx             # Sidebar navigation & responsive shell
│   ├── context/
│   │   ├── authContext.tsx        # Firebase Auth session & profile state
│   │   └── conversationContext.tsx
│   ├── lib/
│   │   ├── auth.js                # Auth helpers & Firestore user initialization
│   │   ├── firebaseConfig.js      # Firebase Web SDK setup
│   │   └── storage.ts             # Browser storage helper
│   ├── pages/
│   │   ├── auth/                  # Login, Signup, Onboarding, ForgotPassword
│   │   ├── settings/              # AboutUs, AiBehavior, DataControl, Permissions, SupportInfo
│   │   │   ├── history-dataControl/  # ManageConversation, ManageDiseases, ManageSummary
│   │   │   └── support-info/         # FAQs, ReportProblem, AiDisclaimer, TermsPolicies
│   │   ├── Home.jsx
│   │   ├── Diseases.jsx
│   │   ├── DiseaseDetail.jsx
│   │   ├── DiseaseChat.jsx
│   │   ├── GetSummary.jsx
│   │   ├── CareNearBy.jsx
│   │   ├── Profile.jsx
│   │   ├── EditProfile.jsx
│   │   └── Settings.jsx
│   └── utils/
│       ├── normalizeMarkdown.js   # Cleans escaped newlines/quotes/fences for Markdown rendering
│       ├── uploadCloudinary.js    # Profile image upload helper
│       └── debugLogger.js         # Temporary outgoing fetch debug logger (redacts secrets)
├── .env.example
├── eslint.config.js
├── tailwind.config.js
├── vercel.json                    # SPA rewrites & sitemap headers
└── vite.config.js
```

---

## 🚀 Local Setup

### 1. Install dependencies

```bash
cd client
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

### 3. Start the dev server

```bash
npm run dev
```

App runs at **`http://localhost:5173`**. Make sure `server/` (`:5000`) and `python-server/` (`:5001`) are running for AI chat, OTP emails, and summaries.

---

## 🔑 Environment Variables

Defined in [`client/.env.example`](./.env.example):

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key | `your_firebase_api_key` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain | `your_project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID | `your_firebase_project_id` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket | `your_project.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID | `your_messaging_sender_id` |
| `VITE_FIREBASE_APP_ID` | Firebase app ID | `your_firebase_app_id` |
| `VITE_FIREBASE_MEASUREMENT_ID` | Firebase Analytics measurement ID | `your_measurement_id` |
| `VITE_SERVER_URL` | Express API base URL | `http://localhost:5000` |

---

## 📜 Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Vite dev server with HMR |
| `npm run build` | Builds production bundle into `dist/` |
| `npm run preview` | Previews the production `dist/` bundle locally |
| `npm run lint` | Runs ESLint across JS/JSX source files |

---

## ☁ Deployment (Vercel)

Includes [`vercel.json`](./vercel.json) with SPA fallback rewrites to `/index.html`, `X-Robots-Tag` headers, and proper `application/xml` Content-Type for `sitemap.xml`. Set all `VITE_*` environment variables in your Vercel project settings and point `VITE_SERVER_URL` to your deployed `server/` URL.

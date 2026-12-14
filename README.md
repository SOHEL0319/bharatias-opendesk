# BharatIAS OpenDesk

**An Official Initiative by M.R.S. — MINDS REIMAGINING SOCIETY**  
> *"We Don't Follow the Future. We Create It."*  
> **Imagine. Innovate. Transform.**

Created by **NS Sohel Mahiniyaz** ([@SOHEL0319](https://github.com/SOHEL0319))

---

## Overview & Mission

**BharatIAS OpenDesk** is an open-access, zero-paywall UPSC Civil Services Examination (CSE) preparation platform engineered for self-study aspirants across India. It combines a structured **730-Level GS + CSAT progression engine** with topic-locked CBT examinations, AI-assisted handwritten Mains evaluation, interactive spatial GIS maps, authoritative NCERT & Government Policy repositories, and isolated cloud progress persistence per candidate.

---

## Core Features

- **730-Level Curriculum Across 6-Subject Rotation (`src/data/canonicalLevelProjector.ts`):**
  - Calibrated **Group A / Group B** 6-subject rotation covering Indian Polity, History & Culture, Physical & Indian Geography, Indian Economy, Environment & Ecology, Science & Tech, International Relations, Ethics (GS-IV), and CSAT.
  - Every subject reading card includes a dual-view **Subject Focus Reader (`SubjectFocusReaderModal.tsx`)**: beginner-friendly Plain-English Summaries, Everyday Analogies, Prelims Traps, Key Terms, Checkable Revision Bullets, Mains Analytical Dimensions, and Built-In Reference Textbooks.
- **5-Tier Rank Progression System (`src/data/rankSystem.ts`):**
  - **Gold:** Levels 1–180 (Foundation & NCERT Core)
  - **Platinum:** Levels 181–420 (Standard Reference Depth)
  - **Diamond:** Levels 421–570 (Mains Analysis, Governance & Ethics)
  - **Heroic:** Levels 571–730 (Prelims Consolidation & CSAT Mastery)
  - **Master 1–5:** Unlocked after clearing Level 730, scaling progressively to Apex IAS Ranker analytical difficulty.
- **Proctored Topic-Locked Assessments (`FullScreenCbtExam.tsx`, `QuizGateSection.tsx`):**
  - **30-Question Level Gates:** Drawn exclusively from the active level's 3 reading topics (`>= 65.0%` required to clear and immediately unlock `Level N + 1`).
  - **10-Level & 50-Level Recaps:** Cumulative 50-MCQ (every 10th level) and 100-MCQ (every 50th level) checkpoints.
  - **250-Question Prelims Mega Boss Challenges:** Tier graduation mocks (Levels 180, 420, 570, 730) & weekly all-GS simulations in an authentic two-column NTA/UPSC CBT terminal with 3-strike focus proctoring.
- **Interactive Spatial GIS Maps Studio (`VisualMapsStudio.tsx`, `LeafletGisCanvas.tsx`):**
  - **India Political:** 36 States & UTs GeoJSON boundaries with constitutional governance dossiers.
  - **India Physical & Protected Areas:** Rivers, mountain passes, plateaus, plains & National Parks / Tiger Reserves.
  - **Historical Empires Atlas:** Cartographic era overlays, capitals, routes & rock/pillar edicts.
  - **World Geopolitics:** 6-shade Political Atlas across **196 sovereign nations**, zoom-tiered country labels, multilateral bloc filters (`QUAD`, `BRICS+`, `INSTC`, `IMEC`), maritime chokepoints & Pin-Drop Quizzes.
- **Daily Mains Exam Desk & UPSC Interview Board (`DailyMainsExamDesk.tsx`, `InterviewBoardSimulator.tsx`):**
  - Real-time 10-Mark (7 min) & 15-Mark (11 min) Mains timer with multi-page handwritten sheet capture/upload evaluated via multi-key Gemini Vision rubric scoring (`mainsExaminerAgent.ts`).
  - Staged & Final UPSC Personality Test / Interview Board Simulator with DAF profiling and live A/V or text interaction.
- **Open Library & Policy Hub (`LibraryVault.tsx`, `ResearchPapersHub.tsx`):**
  - Curated **Classes 6–12 NCERTs**, standard UPSC references, IGNOU eGyanKosh, NIOS, CCRT & official Union Budget/RBI portals with module checklists.
  - Authoritative **Policy Hub** organizing Verified Primary Portals (`PRS`, `PIB`, `India Budget`, `NITI Aayog`, `India Code`, `MEA`, `RBI/MoSPI`), Flagship Policy Dossiers (`BNS/BNSS/BSA`, `DPDP Act`, `NEP 2020`, `16th FC`, `Panchamrit`, etc.), and 2nd ARC / Commission digests.
- **Student Mailbox, Cadre Profile & Admin Control Center (`StudentMailboxModal.tsx`, `AdminControlModal.tsx`, `StudentProfileModal.tsx`):**
  - Verified Google-only Firebase Auth with per-candidate Firestore data isolation under `users/{uid}`, Aspirant Roll ID (`IAS-YYYY-...`), Marks Card export, Support Ticket Inbox, and Founder Command Console.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend Framework | React 19 (`react` ^19.0.0) + TypeScript (`~5.7.2`) |
| Build Tooling | Vite 6 (`^6.2.0`) |
| Styling & Icons | Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` |
| Spatial GIS Engine | `leaflet` (`^1.9.4`) + Real GeoJSON Boundaries |
| Authentication & Cloud DB | Firebase (`^13.4.0`) — Google OAuth & Cloud Firestore |
| AI Vision / Mentor | Google Gemini Vision & Text REST API (`VITE_GEMINI_API_KEYS`) |
| Deployment | Vercel (`vercel.json`) / Firebase Hosting (`firebase.json`) |

---

## Project Structure

```text
├── public/                    # Logos, static assets & GeoJSON boundaries (India + World)
├── scripts/                   # Data synchronization & curriculum utilities
├── src/
│   ├── components/            # CBT Exam, Daily Workspace, GIS Maps, Library, Policy Hub, Admin & Modals
│   ├── config/                # Brand & attribution constants (brandConfig.ts)
│   ├── data/                  # 730-level curriculum, tier units, quizzes, Open Library & Policy dossiers
│   ├── hooks/                 # Auth hydration, local cache & Firestore sync (useLocalStorageState.ts)
│   ├── lib/                   # Firebase app init, Google OAuth & Firestore persistence (firebase.ts)
│   ├── services/              # Gemini Mains examiner, mistake vault, tickets, presence & overrides
│   ├── types/                 # Curriculum, quiz, profile & assessment TypeScript schemas
│   └── utils/                 # Unlock gate (>=65%), sanitization, pace estimator & cadre helpers
├── firebase.json              # Firebase Hosting headers, CSP, COOP & rewrites
├── firestore.rules            # Strict per-UID & verified-admin Firestore security rules
├── vercel.json                # Vercel Auth proxy rewrites, COOP & CSP headers
└── package.json
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**  
   Copy `.env.example` to `.env` and populate your Firebase Web App credentials and Gemini API keys:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=bharatias-opendesk.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=bharatias-opendesk
   VITE_FIREBASE_STORAGE_BUCKET=bharatias-opendesk.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id

   # Optional free Google AI Studio Gemini key pool for Mains Answer Evaluation
   VITE_GEMINI_API_KEYS=key_1,key_2
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## Vercel Deployment & Firebase Authorized Domains Checklist

1. **Deploy on Vercel:**
   - Import `https://github.com/SOHEL0319/bharatias-opendesk` in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
   - Add all `VITE_FIREBASE_*` (using `VITE_FIREBASE_AUTH_DOMAIN=bharatias-opendesk.firebaseapp.com` or your custom verified auth domain) and `VITE_GEMINI_API_KEYS` variables in **Vercel Project Settings -> Environment Variables**.
   - `vercel.json` automatically proxies `/__/auth/*` and `/__/firebase/*` to Firebase Auth and sets `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `X-Frame-Options: SAMEORIGIN`, and Google OAuth CSP headers.
2. **Firebase Console Checklist:**
   - Open **Firebase Console -> Authentication -> Settings -> Authorized domains** and add `localhost`, your `*.vercel.app` production/preview domains, and any custom domain.
   - Verify **Authentication -> Sign-in method -> Google** is enabled with valid OAuth Web Client ID & Secret.
   - Verify your `VITE_FIREBASE_API_KEY` restrictions in Google Cloud Console allow **Identity Toolkit API** and **Token Service API**.

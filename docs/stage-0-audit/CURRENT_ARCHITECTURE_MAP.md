# Stage 0 — Current Architecture Map (`BharatIAS OpenDesk`)

> **Snapshot Date:** `2026-12-23` • Read-only architectural mapping of `src/`, `public/`, `scripts/`, and deployment boundaries.

---

## 1. High-Level System Topology

```text
+-------------------------------------------------------------------------+
|                       Browser Client (React 19 + Vite 6)                |
|                                                                         |
|  src/main.tsx (127.0.0.1 -> localhost redirect)                         |
|   └─ src/App.tsx                                                        |
|       ├─ Auth Gate -> HomeLandingPage.tsx (Google OAuth + ETA Preview)  |
|       ├─ Top Nav   -> Navbar.tsx (6 primary tabs + Dossier + Modals)    |
|       ├─ Views:                                                         |
|       │   ├─ daily     -> DailyWorkspace.tsx (Levels 1-730 & Master 1-5)|
|       │   ├─ maps      -> VisualMapsStudio.tsx + LeafletGisCanvas.tsx   |
|       │   ├─ library   -> LibraryVault.tsx (NCERTs + Books + Overrides) |
|       │   ├─ research  -> ResearchPapersHub.tsx (Portals/Briefs/Reports)|
|       │   ├─ roadmap   -> Roadmap730.tsx (Tier Grid + Pace + Backup)    |
|       │   └─ interview -> InterviewBoardSimulator.tsx (DAF + A/V/Voice) |
|       └─ Portals (z-[9999] document.body):                              |
|           ├─ StudentProfileModal.tsx  ├─ StudentMarksCardModal.tsx      |
|           ├─ CertificateModal.tsx     ├─ StudentMailboxModal.tsx        |
|           └─ AdminControlModal.tsx (Founder Verified Only)              |
+-----------------------------------+-------------------------------------+
                                    |
         +--------------------------+--------------------------+
         |                                                     |
         v                                                     v
+-----------------------------+               +-----------------------------+
| Local Browser Persistence   |               | External Cloud & Open APIs  |
| - localStorage (UID/RollId  |               | - Firebase Auth (Google)    |
|   & global keys)            |               | - Cloud Firestore (+IDB)    |
| - sessionStorage (OAuth TS, |               | - Gemini REST v1beta API    |
|   celebration dedupe)       |               | - World Bank Open Data API  |
| - Firestore IndexedDB Cache |               | - Esri ArcGIS Map Tiles     |
+-----------------------------+               | - YouTube (nocookie/watch)  |
                                              +-----------------------------+
```

---

## 2. Directory & Module Responsibility Map

### 2.1 Root & Configuration Layer
- [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json): Build (`tsc -b && vite build`), dev (`vite`), `ship`, and manual data-sync scripts (`sync:research`, `sync:parks`).
- [vite.config.ts](file:///e:/IAS%20Preparation/IAS%20Website/vite.config.ts): React + Tailwind CSS v4 Vite plugin, `sourcemap: false`, `localhost` server bindings.
- [firebase.json](file:///e:/IAS%20Preparation/IAS%20Website/firebase.json) & [vercel.json](file:///e:/IAS%20Preparation/IAS%20Website/vercel.json): SPA rewrites, Vercel `/__/auth/*` Firebase OAuth proxy, COOP (`same-origin-allow-popups`), CSP headers, and (in `firebase.json`) restrictive `Permissions-Policy`.
- [firestore.rules](file:///e:/IAS%20Preparation/IAS%20Website/firestore.rules): Schema-validated owner/admin rules for `users/{uid}`, `active_students/{uid}`, `ias_podcasts`, `podcasts`, `topic_overrides`, `student_tickets`, and `collectionGroup` queries on `profile` & `progress`.
- [src/config/brandConfig.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/config/brandConfig.ts): Brand attribution (`M.R.S. — MINDS REIMAGINING SOCIETY`), tagline, and philosophy.

### 2.2 Curriculum & Assessment Data Pipeline
```text
src/data/tiers/{goldUnits, platinumUnits, diamondUnits, heroicUnits}.ts (248 seeds)
   └─ materializeTierUnit() [src/data/tiers/tierTypes.ts]
       └─ weeklyRotationEngine.ts (getWeeklyRotationForDay: Group A/B parity & tier offset)
           └─ canonicalLevelProjector.ts (buildCanonicalDayCurriculum: Single Source of Truth)
               ├─ curriculum730.ts (DAYS_1_TO_30 + Levels 31-730 -> DAY_CURRICULUM[730])
               ├─ questionSelector.ts
               │   ├─ selectQuestionsForMicroUnits (Daily 30Q: 10+10+10 from banks + shortNotes drills)
               │   ├─ selectCumulativeRangeQuestions (10-Lvl 50Q, 50-Lvl 100Q, Tier 250Q)
               │   └─ buildMasterRankQuestions (Master 1-5: 100Q full-syllabus scaled)
               ├─ deepUpscNotes.ts (buildDeepUpscNotes -> 8-part study pack)
               ├─ quickExamCheck.ts (3 statement Prelims MCQs/unit)
               └─ mainsQuestionsGenerator.ts (10M + 15M Mains questions & rubrics)
```
- Supporting rank/gate utilities:
  - [rankSystem.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/rankSystem.ts): `RANK_TIERS`, `MASTER_RANK_META`, `MASTER_LEVEL_SPECS`, `getLevelExamSpec`.
  - [unlockGate.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/unlockGate.ts): `PASS_THRESHOLD_PERCENT = 65`, `evaluateDayQuiz`.
  - [paceEstimator.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/paceEstimator.ts): `estimateLevel730Completion` (`2 | 3 | 4.5 | 6` hrs/day, target vs. observed pace).
  - [spacedRevision.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/spacedRevision.ts): 3 / 7 / 30-day review intervals derived from subject completion & `dayProgress.completedAt`.
  - **Orphaned modules:** [WeeklyMegaTest250.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/WeeklyMegaTest250.tsx), [weeklyPrelims250.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/weeklyPrelims250.ts), and `src/data/generatedResearchPapers.json` (`[]`).

### 2.3 UI Workspace Components (`src/components/`)
| Component Area | Files | Core Role |
| :--- | :--- | :--- |
| **Daily Study & Readers** | `DailyWorkspace.tsx`, `LevelNavigatorBar.tsx`, `StudyTimer.tsx`, `DeepUpscNotesView.tsx`, `SubjectFocusReaderModal.tsx`, `SubjectQuickExamCheck.tsx`, `EarlyStarterTrackBanner.tsx`, `IndiaMacroWidget.tsx` | Compact timeline accordion for 3 subjects/level, 8-part notes, quick exam checks, spaced revision banner, embedded podcasts, live World Bank macro metrics, and focus reader drawer |
| **Assessments & Repair** | `QuizGateSection.tsx`, `FullScreenCbtExam.tsx`, `WeaknessRepairQueue.tsx`, `Roadmap730.tsx` | Proctored two-column NTA/UPSC CBT terminal (`30Q`/`50Q`/`100Q`/`250Q`), mistake vault redemption drills, 730-level + Master 1-5 progress map, and JSON backup/restore |
| **AI Mentors & Evaluators** | `SocraticDoubtTutor.tsx`, `DailyMainsExamDesk.tsx`, `InterviewBoardSimulator.tsx` | Topic-locked Socratic chat, handwritten/PDF Mains evaluation, multi-turn DAF personality test simulator with Web Speech + camera PiP |
| **Spatial, Library & Policy** | `VisualMapsStudio.tsx`, `LeafletGisCanvas.tsx`, `LibraryVault.tsx`, `ResearchPapersHub.tsx` | Leaflet GeoJSON India/World maps & historical overlays + pin-drop quizzes, free NCERT/reference book catalog, GoI Policy & Commission repository |
| **Account, Admin & Credentials** | `Navbar.tsx`, `HomeLandingPage.tsx`, `StudentProfileModal.tsx`, `StudentMailboxModal.tsx`, `AdminControlModal.tsx`, `CertificateModal.tsx`, `StudentMarksCardModal.tsx` | Google Auth landing, Candidate Dossier, Support Ticket submission, 4-tab Founder Command Suite, Obsidian Certificates & Ivory Marks Card |

### 2.4 Services, Cloud Persistence & Export Pipeline
- [src/lib/firebase.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/lib/firebase.ts): Firebase initialization with multi-tab persistent IndexedDB cache, Google popup/redirect auth, hydration (`loadStudentHydration`), and cloud writers for `profile/main`, `progress/state`, `quiz_attempts`, `weekly_mocks`, `micro_notes`, and `interview_reports`.
- [src/hooks/useLocalStorageState.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/hooks/useLocalStorageState.ts): Central `AppUserState` reducer/hook, localStorage caching (`bharatias_opendesk_state_v2_${uid|local}`), schema-validated 2 MB backup import/export, and best-effort Firestore sync triggers.
- **Domain Services (`src/services/`):**
  - `mainsExaminerAgent.ts` & `geminiFreeTier.ts`: Client-side Gemini key pool + model rotation + offline rubric fallback.
  - `mistakeVaultService.ts`: LocalStorage mistake tracking (`bharatias_mistake_vault_v1`) + custom DOM event bus (`bharatias:mistake-vault-updated`) + spaced 2ⁿ redemption scheduling.
  - `podcastAndPresenceService.ts`: 45s student heartbeat (`active_students`), `collectionGroup` admin roster assembly, YouTube podcast management (`ias_podcasts`).
  - `topicOverrideService.ts`: Live per-topic textbook/YouTube link overrides (`topic_overrides`).
  - `ticketService.ts`: Support ticket creation + local offline fallback queue (`bharatias_local_ticket_queue_v1`) + admin triage.
- **Export Utilities (`src/utils/`):** `downloadNotes.ts`, `certificateGenerator.ts`, `marksCardGenerator.ts` (self-contained `.html`, `.md`, and HTML5 Canvas `.png` generators).

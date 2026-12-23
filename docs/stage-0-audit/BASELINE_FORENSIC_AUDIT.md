# Stage 0 — Baseline Forensic Audit (`BharatIAS OpenDesk`)

> **Audit Mode:** Strictly read-only inspection conducted on `E:\IAS Preparation\IAS Website` on `2026-12-23`.  
> **Non-Modification Guarantee:** Zero source, asset, dependency, or config files (`src/`, `public/`, `package.json`, `vite.config.ts`, `firestore.rules`, `.env*`) were edited, moved, or deleted. `.env` and `.env.local` contents were never read or logged.  
> **Evidence Policy:** Every claim below comes directly from files inspected in this workspace. Unverified runtime metrics are explicitly marked `UNVERIFIED` or `NOT FOUND`.

---

## 1. Repository, Toolchain & Build Baseline

| Item | Observed Fact | Source |
| :--- | :--- | :--- |
| **Application Name / Version** | `bharat-ias-opendesk` (`v1.0.0`, `"type": "module"`) | [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json#L2-L5) |
| **Core Stack** | React `^19.0.0`, React DOM `^19.0.0`, TypeScript `~5.7.2`, Vite `^6.2.0`, Tailwind CSS v4 (`@tailwindcss/vite` `^4.0.9`), `lucide-react` `^0.475.0` | [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json#L14-L30) |
| **Data & Mapping SDKs** | `firebase` `^13.4.0`, `leaflet` `^1.9.4`, `@types/leaflet` `^1.9.23` | [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json#L14-L20) |
| **TypeScript Strictness** | `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noEmit: true` (`tsc -b && vite build`) | [tsconfig.json](file:///e:/IAS%20Preparation/IAS%20Website/tsconfig.json#L11-L18), [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json#L8) |
| **Vite Configuration** | `build: { sourcemap: false }`, dev server bound strictly to `localhost:5173`, preview `localhost:4173` | [vite.config.ts](file:///e:/IAS%20Preparation/IAS%20Website/vite.config.ts#L5-L9) |
| **Production Build Status** | Latest prior build (`tsc -b && vite build`, `5f2e7f0`) transformed `1689` modules cleanly (`dist/assets/index-DO0xrun8.js` `3,261.65 kB` / gzip `980.53 kB` — single large JS chunk warning); not re-run in Stage 0 | Observed build logs |
| **Hosting Targets** | Dual deployment definitions: Vercel (`vercel.json` proxying `/__/auth/*` & `/__/firebase/*`) and Firebase Hosting (`firebase.json`) | [vercel.json](file:///e:/IAS%20Preparation/IAS%20Website/vercel.json#L1-L46), [firebase.json](file:///e:/IAS%20Preparation/IAS%20Website/firebase.json#L1-L55) |
| **Automated Test Runner** | `NOT FOUND` in `package.json` (no Jest/Vitest/Playwright suite; only manual CLI audit scripts `scripts/deepCurriculumAudit.mjs` & `scripts/deepQuizAudit.mjs`, not executed in Stage 0) | [package.json](file:///e:/IAS%20Preparation/IAS%20Website/package.json#L6-L13) |
| **Git Working Tree Baseline** | Clean except untracked `.firebaserc` | `git status --short` |

---

## 2. 730-Level Curriculum & Assessment Architecture Findings

### 2.1 Level Coverage & 3-Units-Per-Level Projection
- **Total Core Levels:** `730` levels projected via `DAY_CURRICULUM` (`Levels 1–30` from `DAYS_1_TO_30` + `Levels 31–730` from `buildCanonicalDayCurriculum`) plus `5` Master Rank apex levels (`731–735`). Both paths call `buildCanonicalDayCurriculum` ([curriculum730.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/curriculum730.ts#L11-L16), [canonicalLevelProjector.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/canonicalLevelProjector.ts#L96-L192)).
- **Tier Partitioning (`weeklyRotationEngine.ts` & `rankSystem.ts`):**
  - **Gold (`1–180`):** `60` tier units (`10` per subject across 6 subjects). Page ranges `5–7` pp/unit; `0/60` include `mainsDimensions`.
  - **Platinum (`181–420`):** `80` tier units (`14` each in Polity, History & Culture, Geography, Economy; `12` each in Environment & Ecology, Science/IR/Ethics). `80/80` include `mainsDimensions`.
  - **Diamond (`421–570`):** `54` tier units (`9` per subject). `54/54` include `mainsDimensions`.
  - **Heroic (`571–730`):** `54` tier units (`9` per subject; Science/IR/Ethics slot holds 9 CSAT Paper-II modules). `54/54` include `mainsDimensions`.
  - **Total Tier Seed Units:** **`248` distinct units** across `src/data/tiers/{goldUnits,platinumUnits,diamondUnits,heroicUnits}.ts` and indexed by `topicShortNotes.ts`.
- **Rotation Mechanics (`getWeeklyRotationForDay`):**
  - Odd levels (`Group A`): `Indian Polity` + `History & Culture` + `Geography`.
  - Even levels (`Group B`): `Indian Economy` + `Environment & Ecology` + `Science, IR & Ethics`.
  - **Observed Repetition:** Because Gold has `10` units per subject across `90` odd and `90` even levels (`appearanceIdx % 10`), the exact same 3-unit tuple repeats every `20` levels (`9×` across Gold; `8–10×` across Platinum/Diamond/Heroic), shifting only `anchorUnitId`.
  - **Reading Synthesis:** `0` of `248` units specify hand-authored `detailedOverview`; all `248` synthesize 3 `overviewParagraphs` deterministically via `buildTopicLockedMicroPageReading` ([tierTypes.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/tiers/tierTypes.ts#L40-L116)). All `248` expand into 8-part UPSC study notes via `buildDeepUpscNotes` ([deepUpscNotes.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/deepUpscNotes.ts#L103-L299)).
- **Master Rank (`Master 1–5`):** Unlocks only when Level `730` is passed (`unlockedMasterLevel = 1`). Has **no 3-unit reading briefs**; each Master level runs a `100`-MCQ, `120`-minute negative-marked exam scaling complexity I–V ([rankSystem.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/rankSystem.ts#L116-L184), [DailyWorkspace.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/DailyWorkspace.tsx#L582)).

### 2.2 Dynamic Timeline & `dailyStudyHours`
- Implemented in [paceEstimator.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/paceEstimator.ts#L1-L162) (`HOURS_PER_LEVEL = 3`, options `2 | 3 | 4.5 | 6` hrs/day, default `3`).
- Supports `target` pace (`dailyStudyHours / 3` levels/day) vs. `actual` pace (enabled once `clearedLevelsCount >= 2`, blending `70%` observed velocity + `30%` target floored at `0.25` levels/day).
- **Gaps Observed:**
  - `dailyStudyHours` only calculates completion ETA; it does not dynamically scale `targetMinutes` (`180` fixed) or `totalDailyPages` (`15–20` pp).
  - Changing hours on `HomeLandingPage.tsx` / `Roadmap730.tsx` writes only `localStorage` (`bharatias_daily_study_hours_v1`) and does not sync back to Firestore `cadre.dailyTargetHours` (whereas `StudentProfileModal.tsx` syncs both).
  - `EarlyStarterTrackBanner.tsx` toggles `isSchoolFoundationMode` (`localStorage` only), which adapts `SocraticDoubtTutor.tsx` prompts and surfaces beginner pacing notes, without altering curriculum page caps.

### 2.3 Assessments, Recaps, Cumulative 250Q Checks & Proctoring
- **Active Assessment Cadence (`getLevelExamSpec`, [rankSystem.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/rankSystem.ts#L199-L292)):**
  - **250Q Cumulative Tier Prelims Mock (`TIER_PRELIMS_250Q`):** Wired at Levels **`180` (Gold Graduation)**, `420`, `570`, and `730`. `120` mins, `+1.0 / -0.33` negative marking, `>= 65%` threshold, drawing `[tier.minLevel..tier.maxLevel]` (`250` MCQs split across 6 subjects via `selectCumulativeRangeQuestions`).
  - **50-Level Grand Recap (`RECAP_50_100Q`):** Wired at **`lvl % 50 === 0`** (Levels `50, 100, 150, 200, ...` excluding graduation levels). `100` MCQs, `90` mins, non-negative, `[lvl - 49 .. lvl]`.
  - **10-Level Cumulative Recap (`RECAP_10_50Q`):** Wired at **`lvl % 10 === 0`** (Levels `10, 20, 30, 40, 60, ...`). `50` MCQs, `45` mins, non-negative, `[lvl - 9 .. lvl]`.
  - **Daily 30Q Gate (`DAILY_30Q`):** All remaining levels. `30` MCQs (`10 + 10 + 10` per assigned unit), `30` mins, non-negative, `>= 65%` (`20/30`).
- **Curated MCQ Bank vs. Procedural Generation:**
  - `src/data/quizzes/*.ts` contains **`274` curated static MCQs** across 8 bank files (`matchedQuestionIds` sum `758` references across `248` units; avg `3.06`/unit).
  - Remaining slots up to `10`/unit (and `250` for graduation mocks) are populated deterministically by `buildTopicLockedUnitDrills` ([questionSelector.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/data/quizzes/questionSelector.ts#L265-L437)) from each unit's `shortNotes`, glossary, and `prelimsTrapNote`.
- **Proctoring (`FullScreenCbtExam.tsx`):** Enforces fullscreen, logs tab-switch/blur/viewport-shrink/copy/context-menu/devtool keys/DOM-injection; `3` warnings tolerated, **4th strike** (`nextCount > 3`) auto-submits as failed (`terminatedByMalpractice: true`).
- **Verified Bugs & Stale UI Copy:**
  1. **Rounding Pass Threshold Leak:** `evaluateDayQuiz` (`unlockGate.ts:21`) checks unrounded `exactPercent >= 65`, while `recordQuizAttempt` (`useLocalStorageState.ts:798`) and `recordMasterAttempt` (`line 669`) compute `effectivePassed = !terminatedByMalpractice && (passed || scorePercent >= 65)` using `Math.round(exactPercent)`. Consequently, `64.5%–64.99%` (e.g., `162 / 250 = 64.8%`) rounds to `65`, shows FAIL in `scorecard`, yet unlocks the next level in state.
  2. **Orphaned `WeeklyMegaTest250.tsx` & Stale Copy:** `WeeklyMegaTest250.tsx` and `weeklyPrelims250.ts` are **unused** in the component tree, yet `HomeLandingPage.tsx:53-59` and `DailyWorkspace.tsx:811` still advertise *"EVERY 7TH LEVEL"* as a `250-Mark Prelims Mega Exam` and `HomeLandingPage.tsx:41,49` states `15 Mins` instead of `30 Mins`.
  3. **Cloud Metadata / Sync Discrepancies:** `QuizGateSection.tsx:266` writes `scoreOutOf30: correctCount` even for 50Q/100Q/250Q tests (`firestore.rules:97` caps `scoreOutOf30 <= 30`, causing silent Firestore write rejection on recap/tier exams!). Also `recordMasterAttempt` updates `localStorage` without calling `pushProgressToCloud`.

---

## 3. AI Mentors, Student/Admin Workflows, Content & Offline Baseline

- **AI Modules (`geminiFreeTier.ts`, `mainsExaminerAgent.ts`, `SocraticDoubtTutor.tsx`, `DailyMainsExamDesk.tsx`, `InterviewBoardSimulator.tsx`):**
  - Dual-model Gemini REST integration executed **directly from browser client** (`VITE_GEMINI_API_KEYS` / `VITE_GEMINI_API_KEY` / student browser `localStorage` key), with deterministic offline rubric fallbacks across Socratic Tutor, Mains Evaluator (up to 4 sheets / 12 MB PDF / `1600px` JPEG resize), and Interview Board (`Easy`/`Mid`/`Hard`/`Graduation`).
  - **Model Drift Risk:** `geminiFreeTier.ts:4-5` configures `['gemini-3.8-flash', 'gemini-3.5-flash-lite']`, whereas `mainsExaminerAgent.ts:8-9` configures `['gemini-2.5-flash', 'gemini-2.0-flash']`. (Runtime live API availability is `UNVERIFIED` without executing live requests.)
- **Current Affairs, Policy Hub, Research & Macro (`DailyWorkspace.tsx`, `ResearchPapersHub.tsx`, `IndiaMacroWidget.tsx`, `LibraryVault.tsx`, `VisualMapsStudio.tsx`):**
  - Daily current affairs (`editorial45m`), Policy Hub (`8` portals, `12` briefs, `12` research papers), Open Library, and Historical/Physical map layers are **curated static TypeScript data**, with only `IndiaMacroWidget.tsx` fetching live World Bank API indicators (with fallback baseline), Esri map tiles in physical/satellite modes, and live Firestore `topic_overrides` / `ias_podcasts`.
  - `src/data/generatedResearchPapers.json` is empty (`[]`, `3` bytes) and unconsumed.
- **Firebase Student/Admin Suite (`firebase.ts`, `podcastAndPresenceService.ts`, `ticketService.ts`, `topicOverrideService.ts`, `AdminControlModal.tsx`, `StudentProfileModal.tsx`, `StudentMailboxModal.tsx`):**
  - Google-only primary login (note `ticketService.ts:62` still imports `signInAnonymously`), strict `users/{uid}` rules, 45s presence heartbeat (`active_students`), 4-tab Founder Command Suite (`Tickets`, `Topic Overrides`, `Podcasts`, `Student Directory & Levels`).
- **Credentials (`CertificateModal.tsx`, `certificateGenerator.ts`, `StudentMarksCardModal.tsx`, `marksCardGenerator.ts`):**
  - Cohesive Obsidian/Gold credential gallery + 6 SVG/Canvas/HTML certificates (`digital signature only`, zero `/assets/founder-signature.png` lookup in certificates) and Ivory/Gold Marks Card PNG (`1600×2200`) + HTML exports (which still attempt `/assets/founder-signature.png`, missing on disk in `public/` -> falls back cleanly to static text).
- **PWA & True Offline Readiness:**
  - **`manifest.webmanifest` / `manifest.json`: `NOT FOUND`**.
  - **Service Worker (`sw.js`, `vite-plugin-pwa`, Workbox): `NOT FOUND`**.
  - Offline relies on Firestore IndexedDB `persistentLocalCache`, `localStorage` caches, portable `.bharatias` JSON backup/restore (`2 MB` cap), and client-generated `.html`/`.md`/`.png` exports.

---

## 4. Verification Status Summary (Stage 0)
- **Inspected Directly:** Configs, security rules, `App.tsx`, auth/state hooks, all data engine cores, AI services, mistake vault, ticket/presence/override services, credential generators, and audit scripts.
- **Not Executed (Read-Only Guarantee):** `npm run build`, `scripts/deepCurriculumAudit.mjs` (writes temporary bundle to `node_modules/.cache/`), `scripts/deepQuizAudit.mjs`, live network API calls, and headless browser viewport tests (`UNVERIFIED` live runtime execution).

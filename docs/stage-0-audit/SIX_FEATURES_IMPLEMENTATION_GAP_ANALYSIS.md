# Stage 0 — Six Features Implementation Gap Analysis

> **Transparency Note on Scope:** A standalone external 6-feature specification document was `NOT FOUND` in this workspace beyond [readme_anti_gravity_upsc_ias_730_day_platform_specification.md](file:///e:/IAS%20Preparation/IAS%20Website/readme_anti_gravity_upsc_ias_730_day_platform_specification.md) and the user prompt's Stage 0 inspection matrix (which explicitly names **Stage 1: Academic Foundation & QA** and **Stage 2: AI Academic Mentor** and enumerates the core platform pillars). Accordingly, the six stages below map strictly to those 6 inspected capability pillars without inventing unrequested scope.

---

## Stage-by-Stage Matrix: What Exists vs. Missing Gaps

### Stage 1 — Academic Foundation & QA (Curriculum, Pace, Recaps, Assessments & Alignment)
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **730-Level + 5 Master Architecture** | `DAY_CURRICULUM` (`730` levels) + `MASTER_LEVEL_SPECS` (`5` apex mocks) deterministically projected from `248` tier units (`canonicalLevelProjector.ts`, `weeklyRotationEngine.ts`). | **High tuple repetition:** Gold (`10` units/subject) cycles identical 3-unit combinations every `20` levels (`9×`). **Thin authored prose:** `0/248` units have hand-authored `detailedOverview` (`tierTypes.ts` synthesizes generic 3-paragraph templates). |
| **Dynamic Timeline (`dailyStudyHours`)** | `paceEstimator.ts` supports `2 \| 3 \| 4.5 \| 6` hrs/day + `target` vs. `actual` pace blend (`>= 2` cleared levels). | Does **not** scale `targetMinutes` (`180` fixed) or daily pages; changing hours in `Roadmap730` / `HomeLandingPage` does **not** sync back to Firestore `cadre.dailyTargetHours`; `EarlyStarterTrackBanner` preference lives only in `localStorage`. |
| **10-Level, 50-Level & 250Q Assessments** | `getLevelExamSpec` wires `RECAP_10_50Q` (`50Q`), `RECAP_50_100Q` (`100Q`), `TIER_PRELIMS_250Q` (`250Q` at `180, 420, 570, 730`), and `DAILY_30Q` (`30Q`). | **Pass rounding leak:** `recordQuizAttempt` / `recordMasterAttempt` evaluate `Math.round(exactPercent) >= 65`, unlocking next levels at `64.5%–64.99%`. **Orphaned code & stale copy:** `WeeklyMegaTest250.tsx` & `weeklyPrelims250.ts` are unused while UI copy still claims *"Every 7th Level = 250Q"* and *"15 Mins"* for 30Q gates. |
| **Question Bank Depth & Cloud Telemetry** | `274` curated MCQs in `src/data/quizzes/*.ts` + procedural `shortNotes` MCQs (`questionSelector.ts`). | `QuizGateSection.tsx` writes `scoreOutOf30: correctCount` even for `50Q`/`100Q`/`250Q` exams, colliding with `firestore.rules` `<= 30` limit. `recordMasterAttempt` skips Firestore sync (`pushProgressToCloud`). No automated CI test suite (`npm test` missing; audit scripts are manual and partially skip topic overlap on `Master 1–5`). |

---

### Stage 2 — AI Academic Mentor (Socratic Doubt Tutor, Mains Examiner & Interview Board)
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **Socratic Doubt Tutor** | `SocraticDoubtTutor.tsx` locks prompts to active Level + unit excerpt + academic stage (`10–12`, `UG`), with offline keyword fallback. | **No persistence:** Chat history is ephemeral React state (lost on close/reload). Uses `gemini-3.8-flash` / `gemini-3.5-flash-lite` while `mainsExaminerAgent.ts` uses `gemini-2.5-flash` / `gemini-2.0-flash` (split model config & stale comments). |
| **Handwritten Mains Evaluator** | `DailyMainsExamDesk.tsx` + `mainsExaminerAgent.ts`: up to 4 sheets (`1600px` JPEG / 12 MB PDF), 4-criterion rubric, JSON normalization, offline deterministic fallback, feeds `mistakeVaultService`. | `MAX_FALLBACK_ATTEMPTS = 12` can lag across multiple failed keys despite timeout; submissions stored **only** in `localStorage` (`bharatias_mains_submissions_v1_${rollId}`), never synced individually to Firestore. |
| **Interview Board Simulator** | `InterviewBoardSimulator.tsx`: DAF auto-load, `Easy/Mid/Hard/Graduation` tracks, `getUserMedia` camera/mic, Web Speech confidence & filler tracking, TTS, Firestore `interview_reports`. | Blocked on Firebase Hosting due to `firebase.json` header `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Web Speech API fails on browsers without `SpeechRecognition` (e.g., Firefox / some mobile WebViews). |
| **API Key Architecture** | Reads `VITE_GEMINI_API_KEYS`, `VITE_GEMINI_API_KEY`, or user-entered `bharatias_user_gemini_key`. | Shared project keys are **bundled into client JS** and sent directly in URL query strings (`?key=...`), creating severe quota/abuse exposure with zero server-side proxy or per-user rate limiting. |

---

### Stage 3 — Current Affairs, Policy Hub, Research Papers & Active Mistake Repair
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **Daily Editorial & Current Affairs (Slot 01)** | Curated static `editorial45m` mapped to each level's `anchorUnitId`. | **Static only:** No live curated current affairs feed / dated PIB-PRS digest pipeline or bookmarking/search across past daily briefs. |
| **Policy Hub & Research Papers** | `ResearchPapersHub.tsx`: static `8` portals, `12` policy briefs, `12` research papers (`policyHubData.ts`, `researchPapers.ts`). | `generatedResearchPapers.json` (`[]`) from `scripts/fetchUpscResearchPapers.ts` is **unused** in UI; no automated refresh/GitHub Action or verification status badge for external URLs. |
| **India Macro Widget** | `IndiaMacroWidget.tsx` + `indiaMacroIndicators.ts`: fetches live World Bank v2 API on mount with cached static baseline fallback. | No local timestamp cache across reloads (re-fetches World Bank on every mount of `DailyWorkspace`); limited to 5 annual macro indicators. |
| **Mistake Vault & Spaced Revision** | `mistakeVaultService.ts` + `WeaknessRepairQueue.tsx` (Prelims/Mains misses, 15Q Redemption Drill); `spacedRevision.ts` (3/7/30d intervals). | `bharatias_mistake_vault_v1` is **global in `localStorage`** (not UID/rollId-scoped — leaks between accounts on shared devices!) and is **never synced to Firestore** or included in `.bharatias` JSON backup export. |

---

### Stage 4 — Student/Admin Firebase Workflows & Official Credentials
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **Student Auth, Profile & Tickets** | Google OAuth (`firebase.ts`), `StudentProfileModal.tsx`, `StudentMailboxModal.tsx` -> `student_tickets` + offline ticket queue. | `ticketService.ts:62` still uses `signInAnonymously()` fallback (conflicting with strict Google-only policy and failing `data.studentEmail == request.auth.token.email` checks if token email differs/is absent unless null); `subscribeToMyTickets` exists in service code but **no Student Ticket History / Status UI** exists in `StudentMailboxModal.tsx`; local ticket queue never auto-flushes online. |
| **Admin Command Console** | `AdminControlModal.tsx`: 4 tabs (`Tickets`, `Topic Overrides`, `Podcasts`, `Student Directory & Levels`), single-email founder gate. | Single hardcoded admin email (`sohelpersonal319@gmail.com`) in `firestore.rules` with no role-based custom claims / multi-reviewer support; `collectionGroup` roster queries have no pagination (scaling bottleneck as user count grows). |
| **Certificates & Marks Card Credentials** | `CertificateModal.tsx` (Obsidian/Gold + 5 tiers, Canvas `1800×1260` PNG, offline HTML, digital signature only); `StudentMarksCardModal.tsx` (Ivory/Gold Marks Card PNG `1600×2200` + HTML). | Marks Card PNG/HTML still reference `/assets/founder-signature.png`, which is **NOT FOUND** in `public/` (`MarksCard` degrades to fallback text). Certificate `Verification ID` / `MarksCard ID` are deterministic hashes — **no public/authenticated verification endpoint** exists to validate an ID externally. |

---

### Stage 5 — Interactive Spatial Maps, Open Library, Video Engine & Performance
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **Visual Maps Studio** | `VisualMapsStudio.tsx` + `LeafletGisCanvas.tsx`: Local India/World GeoJSON, Esri tiles, 5 historical eras, pin-drop quiz, `indiaProtectedAreas.json`. | Map quiz results are ephemeral (not logged to `dayProgress` / mastery stats). Esri tile layers fail offline without graceful auto-fallback to `'political'` clean vector layer. |
| **Open Library & Video Launcher** | `LibraryVault.tsx` (`libraryBooks.ts`), `youtubeCatalog.ts`, live `topic_overrides`. | Static external NCERT/portal URLs can rot over time without link-health checks; `Watch Concept Video` opens external YouTube tabs (dependent on internet connectivity). |
| **Bundle Performance & Code Splitting** | Vite builds a **single JS bundle of `3,261.65 kB` (`980.53 kB` gzip)** containing all 248 tier units, `topicShortNotes.ts`, GeoJSON/gazetteers, `Leaflet`, and `Firebase`. | Zero route/modal lazy-loading (`React.lazy` / `manualChunks` `NOT FOUND`), causing heavy initial parse time on low-end mobile devices in rural areas. |

---

### Stage 6 — PWA, True Offline-First Architecture & Hardening
| Capability | Current Baseline (Verified in Code) | Verified Gaps / Missing Elements |
| :--- | :--- | :--- |
| **Installable PWA & App Shell Cache** | `index.html` links `/ias-opendesk-logo.png` icon + Google Fonts; Firestore enables multi-tab IndexedDB cache (`persistentLocalCache`). | **`manifest.webmanifest` / `manifest.json`: `NOT FOUND`**. **Service Worker / `vite-plugin-pwa`: `NOT FOUND`**. Reloading the app offline fails completely because HTML/JS/CSS and `/geojson/*.geojson` are not cached by a Service Worker. |
| **Offline Conflict & Storage Hygiene** | UID-scoped `bharatias_opendesk_state_v2_${uid}`, rollId-scoped Mains/unit checks, manual `.bharatias` 2 MB JSON export/import. | Mixed un-scoped keys (`bharatias_mistake_vault_v1`, `bharatias_interview_reports_v1`, `bharatias_daily_study_hours_v1`, `bharatias_local_ticket_queue_v1`) risk cross-user leakage on shared devices. Static backup export omits Mistake Vault, Spaced Revisions, and Interview Reports. |

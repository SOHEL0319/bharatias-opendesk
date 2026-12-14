# BharatIAS OpenDesk — Curriculum Remediation Plan V1

> **Status:** PROPOSAL ONLY — Awaiting Explicit Owner Authorization before any source code edit.  
> **Safety Rules Verified:** Zero edits made to `src/`, `EXP04`, passing threshold (`>= 65%`), level unlocking (`unlockGate.ts`), quiz selection, or production build (`dist/`).

---

## 1. Stage 1 — Read-Only Root Cause Analysis & Dependency Map

### 1.1 Quantified Root Causes Observed Across Source Files

| Root Cause | Quantitative Evidence | Primary Source |
| :--- | :--- | :--- |
| **RC-1: Split-Brain Level Generation** | `489 / 730` Levels (`67.0%`) have **zero topical overlap** between `dayData.topicTitle` / `editorial45m` / `mainsPrompt` and the 3 `rotationSubjects` + 30 `quizQuestions`. `438 / 730` Levels have `dayData.gsPaper` matching none of the 3 active subject cards. | `days1to30.ts`, `curriculum730.ts`, `weeklyRotationEngine.ts` |
| **RC-2: 47-Slice Recycling Across All 4 Rank Tiers** | Only `47` canonical `MicroSliceSpec` entries exist (`16` Polity, `10` History, `8` Geography, `5` Economy, `4` Environment, `4` Science/IR/Ethics). Environment/Science repeat `91–92×`, Economy `73×`, Geography `45–46×`, History `36–37×`, Polity `22–23×` across `2,190` slots. | `src/data/weeklyRotationEngine.ts:23-902` |
| **RC-3: Complete Absence of Phase 2 / 3 / 4 Reading Libraries** | Platinum (`240` Levels), Diamond (`150` Levels), and Heroic (`160` Levels) (`550` Levels total) contain **zero** tier-specific standard-book, Optional, Mains, Ethics, Security, CSAT, or rapid-revision slices inside `rotationSubjects`. | `src/data/weeklyRotationEngine.ts`, `src/data/curriculum730.ts` |
| **RC-4: Premature Phase Drift in Gold Tier (Levels 1–180)** | `81` unit slots across Gold Phase 1 (`Levels 2, 4, 6, 8...`) introduce post-2020 statutes (`BNS Sec. 152`, `DPDP Act 2023`), `GS-IV 2nd ARC/Rawls`, and `IBC 2016` on Days 2–8 ahead of NCERT basics. | `src/data/weeklyRotationEngine.ts` (even parity Group B) |
| **RC-5: Stale Weekly Metadata & Partial Inline Depth** | `days1to30.ts` Levels `7, 14, 21, 28` still carry obsolete `"Sunday Consolidation"` titles; `DailyWorkspace.tsx` `Full Textbook Reading` tab lacks inline detailed study prose and unit-level Mains dimensions. | `src/data/days1to30.ts`, `src/components/DailyWorkspace.tsx:761-824` |
| **RC-6: Authoritative Factual Issues (`FV-01`–`FV-08`)** | 2 HIGH constitutional misstatements (`Art. 54` J&K UT MLAs; `Art. 243F` age 21 marked Voluntary), 1 HIGH nested grouping error (18 BRs vs 13 UNESCO MAB), 2 MEDIUM precision gaps (`NDC` vs `Panchamrit`; `CEC Act 2023` panel), 3 LOW issues. | `src/data/topicShortNotes.ts` |

### 1.2 File Control & Dependency Map

```
+-----------------------------+      provides DaySeed (1..30)       +-----------------------------+
| src/data/days1to30.ts       | ----------------------------------> |                             |
| (headline, editorial45m,    |                                     | src/data/curriculum730.ts   |
|  mainsPrompt, mapLayer)     |  <-- builds DAY_CURRICULUM[730] --> | (BlockTopicTemplate 31..730 |
+-----------------------------+                                     |  + getDayCurriculum(lvl))   |
                                                                    +--------------+--------------+
                                                                                   |
       +---------------------------------------------------------------------------+
       | calls getWeeklyRotationForDay(day) [IGNORES Level headline/phase!]        | calls selectQuestionsForMicroUnits()
       v                                                                           v
+-------------------------------------+                          +----------------------------------+
| src/data/weeklyRotationEngine.ts    |                          | src/data/quizzes/                |
| - 47 MicroSliceSpec entries         |                          | questionSelector.ts              |
| - Odd=Group A, Even=Group B         |                          | - 30Q bound to rotationSubjects  |
| - Overrides Slot 2 book & Slot 3 YT | -- lookups shortNotes -> | - 50Q/100Q/250Q cumulative units |
+------------------+------------------+                          +-----------------+----------------+
                   |                                                               |
                   v                                                               v
+-------------------------------------+                          +----------------------------------+
| src/data/topicShortNotes.ts         |                          | src/data/rankSystem.ts           |
| - 47 SubjectShortNotes entries      |                          | - Gold/Platinum/Diamond/Heroic   |
| - Keyed strictly by topicFocus      |                          | - Exam cadence (30/50/100/250/M) |
+------------------+------------------+                          +-----------------+----------------+
                   |                                                               |
                   +---------------------------+-----------------------------------+
                                               |
                                               v
+----------------------------------------------------------------------------------------------------+
| src/components/DailyWorkspace.tsx & QuizGateSection.tsx & Roadmap730.tsx                           |
| - Header & Slot 1 & Slot 4 display days1to30 / curriculum730 BlockTopicTemplate (MISMATCHED!)      |
| - 3 Subject Cards & Slot 2 & Slot 3 display weeklyRotationEngine + topicShortNotes (GROUP A/B!)    |
| - QuizGateSection & FullScreenCbtExam test strictly the 3 rotationSubjects!                        |
+----------------------------------------------------------------------------------------------------+
                                               |
                                               v
+----------------------------------------------------------------------------------------------------+
| src/hooks/useLocalStorageState.ts & src/utils/unlockGate.ts & src/lib/firebase.ts                  |
| - Stores progress keyed strictly by numeric day (1..730) & masterProgress (1..5) — NO BREAKAGE!    |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Prioritised Remediation Roadmap & Exact File Scope

| Phase | Target Files | Exact Changes Planned | Risk & Mitigation |
| :--- | :--- | :--- | :--- |
| **Step 1 (P0): Factual Fixes** | `src/data/topicShortNotes.ts` | Resolve `FV-01` through `FV-08` per `FACTUAL_CORRECTION_REGISTER.md`. | **Low Risk:** Text-only fixes inside `TOPIC_SHORT_NOTES`; zero schema or ID impact. |
| **Step 2 (P0): Canonical Level Schema & Metadata Sync** | `src/types/curriculum.ts`, `src/data/curriculumSourceOfTruth.ts` (new), `src/data/days1to30.ts`, `src/data/curriculum730.ts`, `src/components/Roadmap730.tsx` | Derive `dayData.topicTitle`, `gsPaper`, `slots.editorial45m`, `slots.staticBook90m`, `slots.visualVideoAndMap30m`, and `slots.quizAndMains15m` directly from the Level's assigned canonical `unitIds` + phase goals; retire stale `"Sunday Consolidation"` titles on Levels `7, 14, 21, 28`. | **Medium Risk:** Level titles change on mismatched days. Mitigate by preserving numeric `day` (`1..730`) keys so all saved `localStorage` and Firestore `dayProgress[day]` records remain 100% compatible. |
| **Step 3 (P1): 4-Tier Reading Expansion** | `src/data/readingLibrary/` (tiered banks: `goldSlices.ts`, `platinumSlices.ts`, `diamondSlices.ts`, `heroicSlices.ts`), `src/data/weeklyRotationEngine.ts`, `src/data/topicShortNotes.ts` | Expand from `47` Phase-1 slices to `190+` distinct tier-aligned slices across **Gold (1–180)**, **Platinum (181–420)**, **Diamond (421–570)**, and **Heroic (571–730)**; move premature 2023 statutes & Ethics out of Gold Days 2–8; add `detailedStudyNote` + `mainsDimensions`. | **High Complexity:** Must keep all 6 subjects covered within each `[N-9..N]`, `[N-49..N]`, and Tier range so cumulative/graduation quizzes (`50Q/100Q/250Q`) always have verified matched bank/drill questions. |
| **Step 4 (P1): Reader UI Enhancement** | `src/components/DailyWorkspace.tsx` | Render `detailedStudyNote` inline inside `Full Textbook Reading`, display unit-level `mainsDimensions` badges cleanly, keep `checkedRevisionBullets` & `checkedSubheadings` persistence intact, and verify deep-linked `freeSourceUrl` targets. | **Low Risk:** Additive UI sections inside existing Dual-View cards; `QuizGateSection`, `FullScreenCbtExam`, `EXP04`, and `65%` unlock gate untouched. |
| **Step 5 (P2): Automated Regression Suite** | `scripts/` / Vitest audit checks (as designed in `REGRESSION_TEST_PLAN.md`) | Enforce zero headline-card mismatch, zero Phase-drift, strict topic-locking (`levelNumber === activeLevel`), `65%` unlock parity, and `tsc -b && vite build` zero errors. | **Zero Risk:** Verification gate only. |

---

## 3. Explicit Safety & Non-Impact Boundaries

- **EXP04 / Unrelated Modules:** Visual Maps Studio (`LeafletGisCanvas.tsx`, `VisualMapsStudio.tsx`, `realGeoCoordinates.ts`, `mapsLayersData.ts`), `HomeLandingPage.tsx` (except unchanged auth), `ResearchPapersHub.tsx`, `LibraryVault.tsx`, `brandConfig.ts`, and any EXP04 components remain **strictly untouched**.
- **Assessment & Unlock Mechanics Preserved:** `PASS_THRESHOLD_PERCENT = 65` (`src/utils/unlockGate.ts`), `FullScreenCbtExam.tsx` proctoring & `Proceed to Level N+1 →` flow, `recordQuizAttempt` / `proceedToNextLevel` in `useLocalStorageState.ts`, and `Master 1–5` gate after Level 730 remain unchanged.
- **No Premature Deployment or Bulk Rewrites:** Implementation awaits explicit written owner authorization after reviewing these 5 design & verification documents.

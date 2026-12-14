# BharatIAS OpenDesk — Regression Test & Verification Plan

> **Purpose:** Guarantee that implementing Curriculum Remediation V1 fixes all reading alignment, duplication, phase progression, and factual defects **without disturbing progression logic, the 65% threshold, proctoring, or unrelated features**.

---

## 1. Automated Structural & Curriculum Integrity Suite (Node / TypeScript)

| Test ID | Assertion Target | Pass Criteria |
| :--- | :--- | :--- |
| **REG-01** | **Full 730-Level Zero Headline-to-Unit Mismatch** | Across all `730` `DAY_CURRICULUM` records, token-overlap and canonical ID linkage confirm **100% (`730/730`)** alignment between `dayData.topicTitle` / `gsPaper` / `editorial45m` / `mainsPrompt` and `dayData.rotationSubjects`. |
| **REG-02** | **Distinct Tier Pools & Duplication Ceiling** | Zero Phase-1 (`Gold`) units appear inside `Platinum (181–420)`, `Diamond (421–570)`, or `Heroic (571–730)` reading schedules. Maximum repetition across all `2,190` unit slots drops from `92×` to `<= 10×` (spaced solely inside its own tier). |
| **REG-03** | **Zero Premature Statutory / Ethics Drift** | Levels `1–120` contain **zero** references to `BNS Sec. 152`, `DPDP Act 2023`, `2nd ARC Ethics Reports`, `John Rawls`, or `CEC Act 2023` inside primary learning units. |
| **REG-04** | **100% Schema Completeness** | All `2,190` subject reading units have non-empty `shortNotes` (`plainEnglishSummary`, `everydayAnalogy`, `5–7 crispRevisionBullets`, `prelimsTrapNote`, `3–4 keyTermsGlossary`, `mainsDimensions`, and `detailedStudyNote.overviewParagraphs`) with **0 generic fallback hits**. |
| **REG-05** | **Strict Topic-Locked Assessment Integrity** | • Daily 30Q (`level` not multiple of 10 or Graduation): `30` MCQs (`10 + 10 + 10`) strictly from `[u1, u2, u3]` with `levelNumber === activeLevel` and **zero future-level questions**.<br>• Every 10th Level (`10, 20...`): `50` MCQs drawn strictly from `[N-9..N]`.<br>• Every 50th Level (`50, 100...`): `100` MCQs drawn strictly from `[N-49..N]`.<br>• Tier Graduation (`180, 420, 570, 730`): `250` MCQs drawn strictly from `[tier.minLevel..tier.maxLevel]`.<br>• Master `1–5`: `100` MCQs mixed full syllabus scaling complexity `1 -> 5`. |
| **REG-06** | **65% Pass Threshold & Unlock Monotonicity Preserved** | • `20/30` (`66.7%`) and `29/30` (`96.7%`) mark `passed: true` and bump `unlockedUpToDay >= dayNumber + 1`.<br>• `19/30` (`63.3%`) marks `passed: false` and leaves `unlockedUpToDay` unchanged.<br>• Clearing Level `730` (`>= 65%`) unlocks `Master Level 1`. |
| **REG-07** | **Factual Register Regression Checks** | Automated substring assertions verify corrected facts (`FV-01` Art. 54 excludes settled J&K UT until constitutional amendment; `FV-02` age `21` inside compulsory `73rd Rules`; `FV-03` `13` UNESCO MAB; `FV-04` NDC vs. Panchamrit; `FV-05` CEC Act Sec. 7; `FV-06` clean Ganga bullet). |

---

## 2. UI, Persistence & Isolation Verification Checklist

1. **Dual-View Reader (`DailyWorkspace.tsx`):**
   - Switch between **`Easy Summary & Short Notes`**, **`Full Textbook Reading`** (verifying inline `detailedStudyNote` renders cleanly), and **`Split / Print Notes`** + **`Print Notes`** popup sanitization (`escapeHtml`).
   - Toggle checkboxes in `crispRevisionBullets` & `subheadings` on Level `N`, navigate to Level `N+1`, reload browser, return to Level `N` — verify checkmarks persist in `localStorage` and `unitReaderModes` resets cleanly per Level.
2. **State Migration Safety (`useLocalStorageState.ts`):**
   - Hydrate a mock pre-remediation `bharatias_opendesk_state_v2_*` payload (`unlockedUpToDay: 185`, `dayProgress` populated, `unlockedMasterLevel` omitted) and confirm lossless upgrade without crashes or lost unlocks.
3. **Unrelated Component & EXP04 Isolation Check:**
   - Verify `git diff --stat` after authorized implementation shows **zero modifications** to `VisualMapsStudio.tsx`, `LeafletGisCanvas.tsx`, `realGeoCoordinates.ts`, `mapsLayersData.ts`, `ResearchPapersHub.tsx`, `LibraryVault.tsx`, `brandConfig.ts`, and any EXP04 components.
4. **Build Gate:**
   - `npm.cmd run build` (`tsc -b && vite build`) exits with code `0`, zero TypeScript errors, zero Vite warnings breaking bundle chunks.

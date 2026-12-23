# Stage 0 — Security & Privacy Audit (`BharatIAS OpenDesk`)

> **Audit Scope:** Client secret exposure, authentication boundaries, Firestore security rules, XSS/injection protections, hosting headers, and browser storage privacy across `E:\IAS Preparation\IAS Website`.  
> **Confidentiality:** `.env` and `.env.local` were never opened or printed.

---

## 1. Critical & High-Severity Findings

### SEC-01 (CRITICAL): Client-Side Gemini API Keys Exposed in Bundle & Query Strings
- **Where:** [mainsExaminerAgent.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/mainsExaminerAgent.ts#L86-L87), [geminiFreeTier.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/geminiFreeTier.ts#L42).
- **Finding:** `VITE_GEMINI_API_KEYS` and `VITE_GEMINI_API_KEY` are injected at build time into client JavaScript (`dist/assets/*.js`) and appended directly to HTTPS URLs (`?key=...`). Any anonymous visitor inspecting the JS bundle or browser Network tab can extract the project's Gemini keys, exhaust quotas, or incur unexpected billing if any linked key ever upgrades off free tier.
- **Current Mitigations:** `sanitizeDiagnosticText` redacts `AIza...` / `?key=` from surfaced UI error strings (`mainsExaminerAgent.ts:355-360`), and `isValidCandidateKey` filters placeholders. This prevents UI text leakage only—it cannot hide `VITE_*` secrets shipped to browsers.
- **Required Target Fix:** Move project-owned Gemini calls behind a verified server-side endpoint (Firebase Cloud Function or Vercel Serverless Function verifying Firebase ID tokens + enforcing per-UID rate limits), keeping client-only direct calls strictly opt-in for student-provided BYOK keys (`bharatias_user_gemini_key`).

### SEC-02 (HIGH): `firebase.json` `Permissions-Policy` Blocks Camera & Microphone for Interview Board
- **Where:** [firebase.json](file:///e:/IAS%20Preparation/IAS%20Website/firebase.json#L33).
- **Finding:** `Permissions-Policy: camera=(), microphone=(), geolocation=()` is set globally for Firebase Hosting. Because `InterviewBoardSimulator.tsx` calls `navigator.mediaDevices.getUserMedia({ video, audio })`, Firebase-hosted deployments block webcam/mic access at the browser policy level (Vercel deployment omits this blocking header).

### SEC-03 (HIGH): Anonymous Ticket Fallback Conflicts with Google-Only Auth & Ticket Rules
- **Where:** [ticketService.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/ticketService.ts#L62-L89) vs. [firestore.rules](file:///e:/IAS%20Preparation/IAS%20Website/firestore.rules#L276-L300).
- **Finding:** While login was hardened to Google-only in `firebase.ts` and `HomeLandingPage.tsx`, `ticketService.ts` still imports `signInAnonymously` and uses `activeUser.email ?? input.studentEmail` as `studentEmail`. If `auth.currentUser` is absent/anonymous, anonymous tickets bypass Google identity; conversely if `Anonymous` sign-in is disabled in Firebase Console, `submitStudentTicket` throws before hitting local queue fallback unless caught cleanly.
- **Recommendation:** Since `StudentMailboxModal.tsx` is only accessible after Google authentication, remove `signInAnonymously` fallback cleanly and require verified `auth.currentUser?.email`.

### SEC-04 (MEDIUM): `quiz_attempts` Firestore Rule Rejects Valid Recap/Tier Exam Payloads
- **Where:** [firestore.rules](file:///e:/IAS%20Preparation/IAS%20Website/firestore.rules#L97) (`data.scoreOutOf30 >= 0 && data.scoreOutOf30 <= 30`) vs. [QuizGateSection.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/QuizGateSection.tsx#L266) (`scoreOutOf30: correctCount`).
- **Finding:** For `10-Level Recap` (50Q), `50-Level Recap` (100Q), and `Tier Prelims Mock` (250Q), passing `correctCount > 30` triggers a **Firestore `PERMISSION_DENIED`** rejection on `syncQuizAttemptToCloud`, silently dropping cloud quiz telemetry for milestone exams while local state succeeds.

### SEC-05 (MEDIUM): Cross-User Privacy Leakage in Un-Scoped `localStorage` Keys
- **Where:**
  - `bharatias_mistake_vault_v1` ([mistakeVaultService.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/mistakeVaultService.ts#L1))
  - `bharatias_interview_reports_v1` ([InterviewBoardSimulator.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/InterviewBoardSimulator.tsx#L1654))
  - `bharatias_local_ticket_queue_v1` ([ticketService.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/ticketService.ts#L28))
  - `bharatias_daily_study_hours_v1` / `bharatias_pace_mode_v1` / `bharatias_campaign_started_at_v1` ([paceEstimator.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/paceEstimator.ts#L8-L10))
- **Finding:** Unlike `AppUserState` (`_${uid}`) and `readUnits`/`mainsSubmissions` (`_${rollId}`), Mistake Vault, Interview Reports (which include spoken transcripts & DAF metrics), Ticket Queue, and Pace prefs are stored globally in `localStorage`. On shared household/library computers, switching Google accounts exposes another candidate's mistakes, interview transcripts, and pending support tickets.

### SEC-06 (MEDIUM): Hardcoded Single-Email Admin Gate & Broad `connect-src https:` CSP
- **Where:** [firestore.rules](file:///e:/IAS%20Preparation/IAS%20Website/firestore.rules#L8-L12), [App.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/App.tsx#L106-L119), [firebase.json](file:///e:/IAS%20Preparation/IAS%20Website/firebase.json#L41), [vercel.json](file:///e:/IAS%20Preparation/IAS%20Website/vercel.json#L39).
- **Findings:**
  1. `isVerifiedAdmin()` hardcodes `"sohelpersonal319@gmail.com"` in `firestore.rules`. Supporting additional academic reviewers in future requires Firebase Custom Auth Claims (`request.auth.token.admin == true`) or a protected `/admins/{uid}` allowlist rather than static string equality.
  2. CSP allows `'unsafe-inline'` in `script-src`/`style-src` and broad `connect-src ... https:` (wide outbound surface if any XSS ever occurred).

---

## 2. Positive Security & Sanitization Controls Already Verified
- **strict Owner/Admin Firestore Boundaries ([firestore.rules](file:///e:/IAS%20Preparation/IAS%20Website/firestore.rules#L18-L351)):** Strict field allowlists (`keys().hasOnly(...)`), immutable `uid`/`email`/`aspirantRollId` on profile updates, bounded string/array/map sizes, verified email check on admin (`email_verified == true`), HTTPS-only `photoURL`, and catch-all deny (`match /{document=**} { allow read, write: if false; }`).
- **URL & Embed Sanitization ([security.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/security.ts#L1-L150)):**
  - `sanitizeHttpsUrl` rejects `javascript:`, `data:`, non-HTTPS, credentials-in-URL, and control characters.
  - `sanitizeYouTubeEmbedUrl` pins embeds strictly to `https://www.youtube-nocookie.com/embed/{11-char-id}` with numeric-only query allowlist (`rel`, `start`, `end`, `autoplay`).
  - `sanitizeAssetUrl` blocks protocol-relative `//`, backslashes, and cross-origin `blob:` URLs.
- **Prototype-Pollution & Backup Import Defense ([useLocalStorageState.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/hooks/useLocalStorageState.ts#L120-L320), [security.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/security.ts#L135-L150)):**
  - `parseSafeJson` recursively strips `__proto__`, `constructor`, and `prototype`.
  - `importBackupJson` enforces a `2 MB` size limit and strict `hasExactKeys` + range validation across all fields, including Mains evaluation schemas.
- **Generated HTML Export Escaping ([downloadNotes.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/downloadNotes.ts#L5-L11), [certificateGenerator.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/certificateGenerator.ts#L285-L291), [marksCardGenerator.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/marksCardGenerator.ts)):**
  - All user/curriculum strings interpolated into downloadable `.html` reports pass through `escapeHtml()` (`&`, `<`, `>`, `"`).
- **Secret Hygiene ([.gitignore](file:///e:/IAS%20Preparation/IAS%20Website/.gitignore#L11-L16)):** `.env`, `.env.local`, `.env.*` (except `.env.example`), `*serviceAccount*.json`, and `*.pem` are gitignored.

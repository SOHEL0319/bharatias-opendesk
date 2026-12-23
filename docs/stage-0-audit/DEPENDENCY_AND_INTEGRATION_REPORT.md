# Stage 0 — Dependency & Integration Report (`BharatIAS OpenDesk`)

> **Audit Scope:** Observed NPM packages, build scripts, runtime external APIs, browser Web APIs, CSP/CORS/hosting headers, and internal module coupling.

---

## 1. NPM Dependencies (`package.json`)

| Package | Version Spec | Usage Scope & Files |
| :--- | :--- | :--- |
| `react` | `^19.0.0` | UI components, portals, hooks across `src/` |
| `react-dom` | `^19.0.0` | Root mount (`src/main.tsx`), `createPortal(..., document.body)` in modals (`z-[9999]`) |
| `firebase` | `^13.4.0` | `firebase/app`, `firebase/auth` (Google + anonymous ticket fallback), `firebase/firestore` (`persistentLocalCache`, `collectionGroup`, `onSnapshot`, `serverTimestamp`) across `src/lib/firebase.ts` and `src/services/` |
| `leaflet` | `^1.9.4` | Interactive GIS canvas, GeoJSON rendering, tile layers, markers, tooltips ([LeafletGisCanvas.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/LeafletGisCanvas.tsx)) |
| `lucide-react` | `^0.475.0` | UI iconography across components |
| `vite` (dev) | `^6.2.0` | Bundler, dev server (`localhost:5173`) |
| `typescript` (dev) | `~5.7.2` | Type checking (`tsc -b`) |
| `@vitejs/plugin-react` (dev) | `^4.3.4` | React fast refresh & JSX transform |
| `tailwindcss` & `@tailwindcss/vite` (dev) | `^4.0.9` | Utility styling |
| `@types/react`, `@types/react-dom`, `@types/leaflet` (dev) | `^19.0.10`, `^19.0.4`, `^1.9.23` | Type definitions |

### Script / Tooling Dependencies (`scripts/`)
- `npm run sync:research` -> `node scripts/fetchUpscResearchPapers.ts` (queries OpenAlex `https://api.openalex.org/works`, writes `src/data/generatedResearchPapers.json`).
- `npm run sync:parks` -> `node scripts/fetchIndiaProtectedAreas.ts` (queries Overpass API `https://overpass-api.de/api/interpreter`, writes `src/data/indiaProtectedAreas.json`).
- `scripts/deepCurriculumAudit.mjs` & `scripts/deepQuizAudit.mjs`: Node/TypeScript audit runners that dynamically invoke `esbuild` from `node_modules` to bundle app data into a temporary `.mjs` under `node_modules/.cache/` (not registered as `package.json` scripts).

---

## 2. Runtime External API & Asset Integrations

| Integration | Endpoint / Origin | Calling Module(s) | Auth / Quota / Failure Behavior |
| :--- | :--- | :--- | :--- |
| **Google Gemini Text API** | `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` (`gemini-3.8-flash`, `gemini-3.5-flash-lite`) | [geminiFreeTier.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/geminiFreeTier.ts#L41-L55) (used by `SocraticDoubtTutor.tsx`, `InterviewBoardSimulator.tsx`) | Client-side API key (`?key=`); 12s timeout, max 6 attempts; falls back to offline deterministic tutor/board responses |
| **Google Gemini Vision API** | `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` (`gemini-2.5-flash`, `gemini-2.0-flash`) | [mainsExaminerAgent.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/services/mainsExaminerAgent.ts#L681-L683) (used by `DailyMainsExamDesk.tsx`) | Client-side key pool (`bharatias_user_gemini_key` -> `VITE_GEMINI_API_KEYS` -> `VITE_GEMINI_API_KEY`); 15s timeout, max 12 attempts; falls back to deterministic offline rubric (`buildDeterministicOfflineMainsEvaluation`) |
| **Firebase Auth & OAuth Proxy** | `accounts.google.com`, `*.googleapis.com`, Vercel `/__/auth/*` rewrite -> `bharatias-opendesk.firebaseapp.com` | [firebase.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/lib/firebase.ts#L168-L194), [vercel.json](file:///e:/IAS%20Preparation/IAS%20Website/vercel.json#L6-L15) | Google OAuth popup with automatic redirect fallback (`consumeGoogleRedirectResult`) |
| **Cloud Firestore + Local IDB** | `*.googleapis.com` / Firestore endpoints + IndexedDB `persistentLocalCache` | `firebase.ts`, `podcastAndPresenceService.ts`, `ticketService.ts`, `topicOverrideService.ts` | Per-UID rules + `isVerifiedAdmin()` founder email check (`firestore.rules`) |
| **World Bank Open Data API** | `https://api.worldbank.org/v2/country/IND/indicator/{code}?format=json&per_page=6` | [indiaMacroIndicators.ts](file:///e:/IAS%20Preparation/IAS%20Website/src/utils/indiaMacroIndicators.ts#L64-L66) (`IndiaMacroWidget.tsx`) | Unauthenticated JSON GET on mount/refresh; falls back to static `getCachedMacroBaseline()` |
| **Esri ArcGIS Map Tiles** | `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/...` & `World_Imagery/...` | [LeafletGisCanvas.tsx](file:///e:/IAS%20Preparation/IAS%20Website/src/components/LeafletGisCanvas.tsx#L127-L140) | Used in `'physical'` and `'satellite'` layers; `'political'` vector layer works offline with local `/geojson/*.geojson` |
| **YouTube Embeds & Watch Links** | `https://www.youtube-nocookie.com/embed/{id}`, `https://www.youtube.com/watch?v={id}` | `youtubeCatalog.ts`, `DailyWorkspace.tsx`, `SubjectFocusReaderModal.tsx`, `AdminControlModal.tsx`, `podcastAndPresenceService.ts` | Topic concept videos open externally (`target="_blank"`); Admin Podcasts use sandboxed `youtube-nocookie.com` iframe embeds |
| **Google Fonts** | `https://fonts.googleapis.com`, `https://fonts.gstatic.com` | [index.html](file:///e:/IAS%20Preparation/IAS%20Website/index.html#L9-L14), `certificateGenerator.ts` | `Cinzel`, `Cormorant Garamond`, `Inter`, `JetBrains Mono`, `Merriweather`; external CDN dependency (no local `.woff2` fallback) |
| **Static Assets (`public/`)** | `/ias-opendesk-logo.png`, `/mrs-logo.png`, `/geojson/india-states.geojson`, `/geojson/world-countries.geojson` | Multiple components + Canvas exporters | **Verified Missing Asset:** `/assets/founder-signature.png` referenced by `StudentMarksCardModal.tsx` & `marksCardGenerator.ts` is `NOT FOUND` in `public/` |

---

## 3. Browser Web APIs & Hosting Policy Matrix

| Browser API | Consuming Module | `vercel.json` Impact | `firebase.json` Impact |
| :--- | :--- | :--- | :--- |
| **`navigator.mediaDevices.getUserMedia` (`video`, `audio`)** | `InterviewBoardSimulator.tsx` (camera PiP + AudioContext voice meter) | No `Permissions-Policy` header blocking it | **CONFLICT:** Sets `Permissions-Policy: camera=(), microphone=(), geolocation=()` (`firebase.json:33`), disabling camera & mic on Firebase Hosting |
| **`SpeechRecognition` / `webkitSpeechRecognition` & `speechSynthesis`** | `InterviewBoardSimulator.tsx` | Works in Chromium/Edge/Safari; unavailable in Firefox / headless browsers | Same |
| **Fullscreen API (`requestFullscreen`) & `MutationObserver`** | `FullScreenCbtExam.tsx` (proctoring + iOS fallback in `InterviewBoardSimulator.tsx`) | Works cleanly | Works cleanly |
| **`localStorage` / `sessionStorage` / `Blob` Downloads** | State persistence, Canvas `.png` (`toBlob`), `.html` / `.md` / `.bharatias` downloads | Allowed (`img-src 'self' data: blob: https:`) | Allowed |

---

## 4. Internal Coupling & Performance Bottlenecks

1. **Monolithic Eager Bundle (`~3.26 MB` JS):** `App.tsx` statically imports every primary view (`VisualMapsStudio`, `LibraryVault`, `InterviewBoardSimulator`, `Roadmap730`, `AdminControlModal`, etc.), bundling all `248` curriculum units (`~911 KB` source TS across `src/data/tiers/`), `topicShortNotes.ts` (`122 KB`), gazetteers/coordinates (`~147 KB`), `Leaflet`, and `Firebase` into a single entrypoint chunk.
2. **Dual Generator Coupling (`certificateGenerator.ts` -> `marksCardGenerator.ts`):** `StudentMarksCardModal.tsx` and `marksCardGenerator.ts` directly import `FOUNDER_SIGNATURE_PATH`, `PRIMARY_LOGO_PATH`, `buildScallopedSealPoints`, `drawCanvasArcText`, `loadPrimaryLogoDataUrl`, `loadPrimaryLogoImage`, and `loadTintedSignatureCanvas` from `certificateGenerator.ts`. Refactoring `certificateGenerator.ts` must preserve those exports.
3. **Split Gemini Model Lists:** `geminiFreeTier.ts` targets `['gemini-3.8-flash', 'gemini-3.5-flash-lite']` while `mainsExaminerAgent.ts` targets `['gemini-2.5-flash', 'gemini-2.0-flash']`, creating inconsistent behavior if a key's quota/model tier differs across Socratic Tutor vs. Mains Vision.
4. **Inconsistent `topicFocus` / `subject` Join Keys:** Reading completion (`readUnits`) and spaced revision keys join on `${dayNumber}-${unit.subject}`, while `topicOverrides` uses `${levelId}__${topicId}` (`unitId`), creating two different key schemes for level content tracking.

# Daily Path — Rose, Manhwa & 30-Day Practice Upgrade

A calm, responsive, offline-friendly personal growth web application for students who follow an egg-free vegetarian (or fully plant-based) diet. Combines **Rose** (glowing Fibonacci-sphere voice orb, bounded Gemini AI/Live fallback with quota cooldown recovery, optional local **Piper + SoX** TTS, holographic web search/weather panel), an upgraded **Exercise Library with 21 original animated stick-figure tutorials across 8 beginner-friendly categories** (plus verified NHS/ACE references and a **30-Day Learning Calendar**), a dedicated **30-Day Practice Journal**, a camera-free **Skin Care check-in**, **6 original manhwa-inspired themes**, a **Character Wallpaper Gallery**, **interactive practice quizzes**, **murim-inspired manuals**, and **user-controlled durable memory**.

## Local Run, Test & Build Commands

```bash
cd /home/monarch/.gemini/antigravity/scratch/daily-path
npm install
npm test         # Run Vitest suite (12 test files, 55 tests — zero API credits spent)
npm run build    # Type-check, build dist/, and inject dist/sw.js precache manifest

# Terminal 1: Optional local Rose/AI backend (Gemini token/chat/search + local Piper/SoX TTS)
node server/token-server.mjs

# Terminal 2: Production preview (proxies /api -> http://127.0.0.1:8787)
npm run preview -- --port 4173 --host 127.0.0.1 --strictPort
```

## Key Features

1. **Rose — Quota-Resilient AI & Dedicated Orb Experience (`RoseExperience.tsx`, `RoseOrb.tsx`)**:
   - Full-screen orb view opened from **Talk to Rose** (desktop) / **Rose** (mobile) with a Fibonacci-sphere glowing canvas orb (`2,200` points standard / `720` points in `Light` performance mode) reacting to `AnalyserNode` levels across **Idle**, **Listening**, **Thinking**, **Speaking**, and **Disconnected**.
   - **Quota & outage hardening (`server/token-server.mjs`, `geminiLiveClient.ts`)**:
     - Classifies `quota_exceeded`, `service_unavailable`, `model_unavailable`, `network_error`, and `auth_error` distinctly across **both** `/api/ai-chat` and `/api/gemini-live-token` / WebSocket close codes.
     - Uses a bounded fallback sequence (max 3 models), parses upstream `Retry-After` / `retryDelay` hints, and stops early when shared project quota is hit so requests do not spam exhausted models or enable paid billing.
     - Shows a calm status banner with cooldown countdown, **Manual Retry**, and **Switch to Local Mode**; **preserves conversation history and unsent input text** on remote errors; keeps local commands and local speech playback usable while clearly labeling that local answers are limited.
   - **Separate transparent pills**: distinguishes AI mode (`Local Rule Mode` vs `Gemini AI` vs `Gemini Live`) from speech playback (`Speech: Local Piper` vs `Speech: Browser` vs `Speech: Gemini Live`).
   - **Rose Voice Matching (read-only)**: `/api/rose-tts` references `/home/monarch/jarvis` strictly read-only (`en_GB-jenny_dioco-medium`, speed `0.95`, pitch `+60 cents` SoX, effect `soft` = SoX `reverb 12`). Gemini Live cloud voices (`Aoede`, `Kore`, `Puck`, `Charon`) have a different timbre from local Piper.
   - **New Rose actions**: `"Open the movement library"`, `"Play the sit-to-stand tutorial"`, `"Show my saved activities"`, `"Open my 30-day journal"`, `"Which AI mode is active?"`, `"Show me today's tutorial."`, `"How do I do cat-cow comfortably?"`, `"What can I do instead if my neck feels sore?"`, `"What did I complete this week?"`, and `"Can I make today a rest day?"` — answered from actual saved progress and built-in tutorial data even when remote AI is unavailable.

2. **Upgraded Exercise Library with 21 Original Animated Tutorials (`MovementView.tsx`, `movement.ts`, `ExerciseAnimation.tsx`)**:
   - **Reference reel attribution (`@uncurled.app`, read-only on `2026-12-28`)**: Inspected `https://www.instagram.com/reel/DgFU1IzI2XX/` (caption: *"What would happen if you did 100 neck curls, 100 scapular push ups and 100 cat-cows every day for 30 days? #posture"*) plus public reels `Df9jTiiIsCM` (*bird dogs, T-poses*) and `DgP3CeDIQPH` (*child’s pose*). **Safety adaptations**: 100-rep hanging neck curls and "fix posture in 30 days" guarantees are deliberately excluded in favor of calm low-rep practice, easier wall/chair variations, and rest days. Zero video footage is copied.
   - **8 beginner-friendly categories (21 cards total)**: Gentle Neck Mobility (2), Shoulder-Blade Control (2, incl. *Gentle standing T-raise*), Scapular Push-Ups (2), Cat-Cow Mobility (2), Upper-Back Mobility (2), Balance & Coordination (3, incl. *Gentle bird-dog*), Beginner Calisthenics (3), and Warm-Ups & Recovery (5, incl. *Child’s pose gentle recovery* and rest day).
   - **Original animated stick-figure SVG on every card**: Play/Pause, Replay, **`0.5×` slow-motion** toggle, step-by-step captions (4 steps per animation), starting & finishing positions, common mistakes, easier variation, and stop guidance for pain, dizziness, tingling, or numbness — plus bookmarks, search, category chips, posture filter, and no-equipment toggle.
   - **5 built-in Guided Routines + Custom Routine Builder (`movementRoutines.ts`, `GuidedRoutinePlayer.tsx`, `RoutineBuilderModal.tsx`)**: step-by-step animated session player with pre-session comfort check, gentler variation toggle, auto-starting work & rest timers (`-15s`/`+15s`, Pause/Skip), optional Web Audio transition chimes and browser spoken step cues, discomfort safe-stop button, effort/comfort session summary, and optional 1-tap sync to the 30-Day Journal.
   - **Progress & History insights (`MovementInsightsPanel.tsx`)**: weekly KPI cards (sessions, gentle minutes, rest days honored, comfortable %), 7-day SVG practice-and-rest bar chart (zero streak penalties), category balance bars, per-exercise `Last practiced` history, and editable session logbook.
   - **Expanded filters**: search, 8 movement categories, **target body area** chips (Neck, Shoulders, Upper back, Spine, Balance & core, Legs & hips, Full body, Rest & recovery), difficulty selector, posture preference, no-equipment toggle, and saved bookmarks.
   - **Flexible 30-Day Learning Calendar tab** (synced with `state.practiceJournal`): movement learning, comfortable practice, rest/recovery, weekly reflections, and optional gradual progression — explicitly noting results vary, promising zero height/facial/posture changes, and never rewarding exercising through pain.
   - **Verified official tutorial links & click-to-load embeds** (never autoplay, zero invented video IDs; checked `2026-12-21` / `2026-12-28`):
     - NHS Strength and Flex Brightcove player (`79855382001/EkC1XU82e`, verified HTTP `200`, `X-Frame-Options: None`): sit-to-stand (`1763916272001`), standing press-up (`1763919379001`), warm-up (`1763945815001`), posture (`1763467654001`), chest stretch (`1763467661001`), upper back stretch (`1763945821001`), calf stretch (`1763467667001`), beginner squat (`1763919389001`).
     - Official NHS Trust YouTube (`youtube-nocookie.com` with `cc_load_policy=1`, verified via oEmbed): *10 minute seated exercise* — West Suffolk NHS Foundation Trust (`vbXJGR4zd4o`); *Balance Class MSK Physiotherapy Loughborough Hospital* — Leicestershire Partnership NHS Trust (`Hx9vAAoERCQ`).
     - Written guide links including NHS *Walking for health*, *Flexibility exercises*, *Neck pain and stiff neck*, and ACE *Cat-Cow* / *Scapular Stabilization* guides.
   - No height/weight/photo prescriptions, calorie targets, 100-rep neck curls, cobra-height promises, or pain-pushing language. Encourages learning technique with a knowledgeable adult or qualified coach.

3. **Dedicated 30-Day Practice Journal (`PracticeJournalView.tsx`, `practiceJournal.ts`)**:
   - Prominent **30-Day Journal** entry in both desktop sidebar and mobile bottom navigation.
   - Optional 30-day calendar covering learning, reading, reflection, gentle movement, rest, and custom projects (no daily exercise requirement, zero missed-day penalties, zero guaranteed physical transformations).
   - Includes the editable **30-day sample calendar** (Weeks 1–4 focus notes, Day 1 to Day 30 prompts), clearly labeled `Sample`.
   - Choose a project, start date, flexible schedule, per-day states (`planned`, `completed`, `rest`, `skipped`), optional day notes, and Week 1–4 reflections. **Pause, edit, reschedule, or end** without losing earlier entries.
   - Progress tracks activities completed, reflections saved, and rest days honored. Optional modest participation XP (`+5 XP`, **shared inside the single `30 XP`/day cap** alongside quests and quizzes).
   - Persists locally across browser reloads/PC restarts and round-trips inside JSON backup exports/imports.

4. **Unified Private Wellness Section (`WellnessView.tsx`, `OptionalCameraMirror.tsx`, `MovementCheckInPanel.tsx`, `SkinView.tsx`, `wellnessRecommendations.ts`)**:
   - Accessible under **Private Wellness** (sidebar / mobile More menu) while keeping the standalone **Skin Care** route intact.
   - **Overview & Privacy tab**: lists exact browser `localStorage` keys saved locally, explains what optional remote AI receives (and never receives — **zero camera images**), and notes honestly that `localStorage` is unencrypted and no web app is guaranteed impossible to hack.
   - **Skin Check-In tab**: camera-free self-reported comfort tags covering **Dryness**, **Breakouts**, **Irritation**, **Sensitivity**, **Discomfort**, **Oiliness / shine**, **Dark marks**, **Extra sun exposure**, and **Comfortable today** — plus **current products & reactions** inputs, general **ingredient education** (ceramides/glycerin, colloidal oatmeal/panthenol, mineral/gentle SPF 30+, low-strength niacinamide, ask-first acne cautions), gentle care options, and explicit **dermatologist/pharmacist guidance** (no anti-aging treatments, photo diagnosis, symmetry/attractiveness scoring, or facial exercises).
   - **Movement Check-In tab**: choose **experience level**, **available equipment**, **comfort**, and **interests** to receive beginner-friendly recommendations showing **why each suggestion was made**, **Skip / swap** controls, quick **Core movement lessons** (beginner calisthenics, mobility, cat-cow, scapular push-ups), original animated SVG tutorials, easier variations, and verified video/guide links (recommends rest when sore, painful, or dizzy). Persists via `movement.lastCheckIn` / `movement.checkInHistory` (preserved cleanly across reloads in `loadAppState()` and backups).
   - **Optional Live Mirror tab**: explicit permission prompt before opening, clear **Stop camera** button, stops tracks on close/tab-hide/pagehide/unmount, zero capture/storage/upload, and graceful denial/no-camera handling.
   - **Rose Wellness & History commands**: `"What activities have I completed?"`, `"How many rest days did I take?"`, `"Why did you suggest that?"`, `"Give me a different suggestion"`, `"What are my saved movement preferences?"`, `"What gentle skin ingredients help dryness?"`, `"How do I do bird-dog?"` (plus all 21 exercises), `"Open Private Wellness"`, and `"Do you see my camera?"` — answered from actual saved history and non-camera `movementSummary` context.

5. **All Earlier Features Preserved Losslessly**:
   - Today dashboard, Quests, Calendar, 6 original Murim Manuals, 6 Manhwa-Inspired Themes (`Shadow System`, `Murim Sanctuary`, `Regression Archive`, `Hunter Interface`, `Celestial Library`, `Neon Arena` + 4 classic themes), Character Wallpaper Gallery (separate Dashboard & Rose backgrounds, favorites rotation, local uploads), Interactive Quizzes (`School`, `General`, `Vocabulary`, `Reading`, `Logic`, optional `Manhwa`), Study Timer, Hobbies, Vegetarian Food Ideas (strictly egg-free, meat-free, fish-free; 12 dairy-free plant-based ideas), Reflection & Spiritual Practice, Personal Memory, Progress/Badges, and 14 verified AAP/AAD/NHS Trusted Resources (`2026-12-21`).

## Data Storage & Lossless Migration (v1 → v2 → v3 → v4)

All user data stays strictly on this device in separate versioned `localStorage` keys:
- `daily-path:v1:*` (meta, preferences, quests, completions, timer, study, hobbies, movement incl. `bookmarkedIds`, skin, reflections, unlocks)
- `daily-path:v2:*` (memories, conversation, manuals, wallpaper, ai-settings)
- `daily-path:v3:quizzes` (quiz history & XP)
- `daily-path:v4:practice-journal` (30-Day Practice Journal projects, entries & weekly reflections)

Existing users retain all quests, quizzes, lifetime XP, study sessions, memories, themes, wallpapers, and preferences on upgrade. JSON backup import accepts v1, v2, v3, and v4 exports, rejects unsafe/disallowed keys, previews counts before replacing, and resets sensitive remote AI consent toggles. **First-save reliability fix**: `meta` is always written on the first save from any section (even before onboarding is dismissed), and `useAppState` surfaces a clear warning banner if browser storage fails to save.

## Optional Backend Setup, API Keys & Costs

Keep `GEMINI_API_KEY` solely inside gitignored, `chmod 600` `.env.server` (never in browser code or `localStorage`). Use the **Live AI status & local server key** panel inside **Settings → Optional AI & Live Voice setup** (or inside Rose's settings drawer) to run live diagnostics and save/replace/remove your key securely on localhost (`127.0.0.1:8787`, hot-reloaded with zero restart). If a key was pasted in chat earlier, rotate it in Google AI Studio after testing.
- Endpoints: `GET /api/health`, `GET /api/config/status` (localhost-only, masked hint), `POST /api/config/key` (localhost-only, writes `chmod 600 .env.server`), `POST /api/test-ai` (live diagnostics for Chat, Live Token, Search, and Piper TTS), `POST /api/gemini-live-token`, `POST /api/ai-chat` (default chain reordered to fastest live models: `gemini-3-flash-preview` → `gemini-3.5-flash-lite` → `gemini-3.8-flash`), `POST /api/search` (Gemini Google Search grounding with improved Wikipedia Search API fallback when grounding quota returns `429`), `POST /api/rose-tts` (optional local Piper + SoX).
- Character Wallpaper Gallery (`wallpapers.ts`): includes 4 original fantasy landscapes plus **4 original manhwa-style main character archetype wallpapers** (`Shadow Sovereign`, `Murim Plum Swordsman`, `Constellation Tactician`, `Gate Hunter Twilight`) — zero copyrighted or scraped panels from scanlation sites.
- Official references checked (`2026-12-21`): Gemini Live API (`https://ai.google.dev/gemini-api/docs/live`), Gemini Live tools (`https://ai.google.dev/gemini-api/docs/live-tools`), AAP Strength Training (`https://www.healthychildren.org/English/healthy-living/sports/Pages/Strength-Training.aspx`), AAP Types of Exercise (`https://www.healthychildren.org/English/ages-stages/teen/fitness/pages/Types-of-Exercise.aspx`), AAD Youth Skin Care (`https://www.aad.org/news/dermatologist-guide-skincare`), NHS Strength and Flex how-to videos (`https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/`), Open-Meteo CC BY 4.0 (`https://open-meteo.com/`).

## Known Limitations & Manual Verification Items
- Local Piper TTS (`en_GB-jenny_dioco-medium`) applies to spoken text replies; live bidirectional WebSocket audio (`gemini-4-live`) uses Google's built-in cloud voices.
- Google Search grounding requires billing/quota on Google AI Studio; free fallback uses Wikipedia Search API transparently.
- Embedded video tutorials require internet access and depend on third-party player availability; written cues and direct source links always remain available offline. Verify NHS Brightcove iframe playback inside your regular browser (`Blocked? Open source page` fallback sits beneath every player).
- Physical microphone barge-in/audio hardware capture should be tested manually in your browser.
- Rotate any Gemini API key previously shared in chat in Google AI Studio.
- Browser `localStorage` is not encrypted; export periodic JSON backups via Settings.

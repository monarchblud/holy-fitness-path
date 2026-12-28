# Daily Path — Desktop Run & Android / Google Play Release Guide

> **Note:** Daily Path has **not** been published to Google Play automatically. Review every checklist item below before submitting a release.

---

## 1. Running the Desktop Browser Version

```bash
cd /home/monarch/.gemini/antigravity/scratch/daily-path
npm install
npm test         # Run automated tests (14+ files, zero API credits spent)
npm run build    # Type-check & build clean production bundle into dist/
npm run preview -- --port 4173 --host 127.0.0.1 --strictPort
```

**Optional local Rose AI & Piper TTS server** (never bundled into Android APKs/AABs or `dist/`):
```bash
node server/token-server.mjs
```
Keep `GEMINI_API_KEY` solely in gitignored, `chmod 600` `.env.server`. Never place master API keys in frontend source code, `localStorage`, or Android assets.

---

## 2. Packaging Approach Evaluation (Android)

| Option | Pros | Cons | Recommendation |
|---|---|---|---|
| **Capacitor** (`capacitor.config.ts` included) | Wraps the exact offline-first React `dist/` bundle inside a native Android `.aab`/`.apk`; works fully offline with zero hosting required; clean plugin path for native storage, notifications, and haptics; native splash screen & icons. | Requires Android Studio / Android SDK to build `.aab`. | **Recommended** for Daily Path. |
| **Trusted Web Activity (TWA)** | Smaller APK; updates automatically when hosted website updates. | Requires public HTTPS domain + Digital Asset Links (`assetlinks.json`); depends on Chrome installed on device. | Good alternative only if hosting Daily Path publicly online. |

---

## 3. Preparing the Android Project (Capacitor)

Prerequisites on your build machine:
- **Node.js 20+** and **npm**
- **Android Studio** (includes Android SDK, Build Tools, and Emulator)
- **JDK 17+** (included with recent Android Studio)

Steps to generate and test the Android build:

```bash
# 1. Build the clean web bundle (contains NO personal data or .env.server)
npm run build

# 2. Install Capacitor dependencies
npm install @capacitor/core
npm install -D @capacitor/cli
npm install @capacitor/android @capacitor/splash-screen @capacitor/status-bar

# 3. Create the Android native project using capacitor.config.ts
npx cap add android

# 4. Copy icons & splash screen into android/app/src/main/res/
#    Source assets ready in public/icons/icon-512.png & public/splash.png
#    (Optional: npx @capacitor/assets generate --android)

# 5. Sync web assets into Android project
npx cap sync android

# 6. Open in Android Studio to run on emulator/device and build signed .aab
npx cap open android
```

In Android Studio:
1. Verify **`android/app/src/main/AndroidManifest.xml`** only declares optional permissions you actually want (`INTERNET`, and optionally `CAMERA` / `RECORD_AUDIO` — remove any unused permission).
2. Add **Version Code** (`1`) and **Version Name** (`1.1.0`) matching `package.json`.
3. Run **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** and store your upload keystore securely **outside** the repo!

---

## 4. Accounts & Services You Will Need to Arrange

| Item | Why Needed | Cost / Notes |
|---|---|---|
| **Google Play Console Developer Account** | Publish & run closed testing on Google Play | **$25 one-time fee** + identity verification |
| **Public Privacy Policy URL** | Required by Google Play Store listing & Data Safety form | Free via GitHub Pages / Netlify / static site |
| **Optional: Backend AI Proxy Host** | Only if you want public users to have remote Gemini AI without running `token-server.mjs` locally | **Do NOT ship your personal API key** — use a hosted serverless proxy with rate limiting & abuse protection, OR keep **Local Rule Mode** as the zero-cost default! |
| **Optional: Cross-Device Cloud Sync Service** | Only if adding login + multi-device sync later (e.g., Supabase / Firebase Auth + RLS) | Each user must have an isolated account, encrypted transport, clear online-storage notice, and one-tap account/data deletion. |

---

## 5. Google Play Testing & Publication Checklist

- [ ] **Clean release audit**: Verify `dist/` contains **zero** `.env`, `.env.server`, API keys, personal journals, or personal conversation history.
- [ ] **Fresh install test**: Confirm a new user starts with blank display name, empty skin/journal/conversation history, and first-time onboarding.
- [ ] **Upgrade persistence test**: Install `v1.1.0` over a prior build and verify quests, XP, levels, quizzes, 30-Day Journal, and settings survive intact.
- [ ] **Backup & Restore test**: Export `.json` backup, wipe data / switch profile, import `.json` backup, confirm counts match and sensitive remote AI consent toggles reset.
- [ ] **Permissions review**: Verify camera & microphone prompts only trigger when the user taps Start, and the app works completely when both permissions are denied.
- [ ] **Offline test**: Enable Airplane Mode on Android device; confirm Today, Quests, Exercise SVG animations, Skin Check-In, and Rose Local Rule Mode work cleanly.
- [ ] **Privacy Policy & Data Safety form**: Declare truthfully what stays on-device (`localStorage`) vs optional remote AI calls (camera images are NEVER sent or stored!).
- [ ] **Target Audience & Content Rating**: Complete IARC questionnaire honestly; confirm zero medical diagnosis, appearance scoring, or calorie/weight tracking claims.
- [ ] **Store Listing Assets**: App icon (`512×512`), feature graphic (`1024×500`), phone screenshots (dark fantasy dashboard, Movement animated tutorial, Private Wellness, Rose), short & full descriptions.
- [ ] **Closed Testing**: Personal Google Play accounts created after Nov 2023 must run a **14-day closed test with at least 12 opted-in testers** before applying for production access.
- [ ] **Final Review**: Test signed `.aab` via **Internal testing** track before submitting to Production.

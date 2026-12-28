# Daily Path — Free Public Web Release Guide

> **Status:** Prepared locally inside `dist/`. **Nothing has been published publicly and no paid service has been activated.** Review this guide and approve before uploading.

---

## 1. How to Build Daily Path

```bash
cd /home/monarch/.gemini/antigravity/scratch/daily-path
npm install
npm test         # Run all automated tests (15+ files, zero API credits spent)
npm run build    # Type-check, build production files into dist/, inject offline sw.js
```

Output folder to publish: **`dist/`** (static HTML, CSS, JS, original wallpapers, icons, `og-preview.png`, `privacy.html`, `_redirects`, and `_headers`). It contains **zero** `.env.server` files, **zero** API keys, **zero** personal journals, and **zero** hardcoded personal names.

---

## 2. How to Preview the Production Version Locally

```bash
npm run preview -- --port 4173 --host 127.0.0.1 --strictPort
```
Open `http://127.0.0.1:4173/` in your browser. To simulate a brand-new visitor without touching your own progress, open an **Incognito / Private window**.

---

## 3. Recommended Free Hosting Provider Comparison

| Provider | Free Allowance | Credit Card Required? | Vite/React Support | Free HTTPS URL | Commercial Use? |
|---|---|---|---|---|---|
| **Cloudflare Pages** *(Recommended)* | **Unlimited** static bandwidth, **500 builds/mo**, 20,000 files, 25 MiB/file | **No** | Official Vite preset + Direct Upload | `<project>.pages.dev` | Yes |
| **Netlify Free** | **300 credits/mo** hard cap (~15 GB bandwidth or ~20 prod deploys) | **No** | Official Vite preset + drag-and-drop | `<site>.netlify.app` | Yes |
| **GitHub Pages** | 100 GB/mo soft limit, 1 GB site limit, static only | **No** | Via GitHub Actions | `<user>.github.io/<repo>` | **No** (personal/non-commercial only) |
| **Vercel Hobby** | 100 GB/mo bandwidth, 1M function calls | **No** | Official Vite preset | `<project>.vercel.app` | **No** (personal/non-commercial only) |

**Why Cloudflare Pages is our top pick:**
- **Unlimited free static bandwidth** — friends can load the 8 original wallpapers and app smoothly with zero surprise bills or hard bandwidth pauses.
- **No payment card required** to sign up or deploy.
- Already configured with `public/_redirects` (SPA routing + direct `/privacy.html`) and `public/_headers` (security + cache headers).

**Official documentation links:**
- Cloudflare Pages limits & Direct Upload: https://developers.cloudflare.com/pages/platform/limits/ and https://developers.cloudflare.com/pages/get-started/direct-upload/
- Netlify Free & pricing: https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Vercel Hobby limits: https://vercel.com/docs/plans/hobby

---

## 4. How to Create a Free Cloudflare Pages Account

1. Go to https://dash.cloudflare.com/sign-up
2. Register with your email address and confirm your email.
3. **Skip** any optional paid add-ons — **no credit card is needed** for Cloudflare Pages Free.

---

## 5. How to Upload `dist/` (Zero Git Required — Direct Upload)

1. In the Cloudflare dashboard, open **Workers & Pages** → **Create** → **Pages** → **Upload assets** (Direct Upload).
2. Enter a project name (e.g., `daily-path`).
3. Drag and drop the **entire `dist/` folder** (or upload a `.zip` of `dist/` contents).
4. Click **Deploy site**.

*(Alternative — automatic updates from GitHub: connect a repo, set **Framework preset** to `Vite`, **Build command** to `npm run build`, and **Build output directory** to `dist`.)*

---

## 6. How to Obtain Your Public Website Link

Once deployed, Cloudflare gives you an instant free HTTPS link like:
```
https://daily-path.pages.dev
```
(If `daily-path` is already taken, Cloudflare assigns a unique name like `daily-path-abc.pages.dev`.) Your standalone privacy page is live immediately at:
```
https://<your-site>.pages.dev/privacy.html
```

---

## 7. How to Share the Link with Friends

Send the HTTPS URL directly over chat/email. Social apps (WhatsApp, Discord, Telegram) will automatically display the generated preview card (`public/og-preview.png`, title **`Daily Path — Calm Personal Growth`**). Visitors do **not** need to install anything or create an account.

---

## 8. How Individual Browser Progress Works

- Every visitor starts completely fresh with the onboarding screen (`displayName` blank, `0 XP`, zero personal data).
- All progress (quests, XP, quizzes, study timer, movement preferences/logs/routines, 30-day journal, skin check-ins, reflections, Rose history, themes, wallpapers) saves locally inside **that visitor’s own browser `localStorage`**.
- **Important:** `localStorage` is tied to **both the browser and the website address**. If a friend switches phones, clears browser data, uses Incognito, or switches from Chrome to Safari, they see a separate empty copy until they import their backup.

---

## 9. How to Publish Future Updates Without Resetting Progress

1. Keep the **same project name and URL** (so visitors keep the same browser origin!).
2. Never change existing `localStorage` key names (`daily-path:v1..v4:*`). Daily Path safely migrates older slices on load.
3. Re-run `npm test && npm run build`.
4. Upload the new `dist/` folder as a new deployment in Cloudflare Pages (**Deployments → Create new deployment**). Visitors keep all their existing quests, XP, journals, and settings.

---

## 10. How Users Restore a Backup

1. Open **Settings → Data, backups & privacy**.
2. Click **Export backup (.json)** anytime to save a personal copy.
3. On a new device/browser, click **Import backup (.json)**, pick the `.json` file, review the preview counts, and click **Replace current data with backup**.
4. For safety, remote AI consent switches reset after import.

---

## 11. Limitations of Free Hosting & Rose AI on the Public Website

- **No local PC required & zero owner cost:** On the public website, Rose automatically runs in **Local Rule Mode** directly in the visitor’s browser (answers progress summaries, rest days, movement instructions, backup help, themes, quizzes, weather via Open-Meteo, and browser speech synthesis). **Nobody pays** for this default mode.
- **Optional individual AI access (Bring Your Own Key — session only):**
  - If an individual visitor wants open-ended Gemini AI chat, they can optionally paste **their own** Gemini API key in **Settings → AI Setup** (or Rose's settings drawer).
  - That key lives strictly in `sessionStorage`/memory for the current tab (cleared on tab close; **never** saved to `localStorage`, JSON backups, or any server). Requests go straight from that visitor's browser to Google and count only toward **that visitor's** Google AI Studio account (free-tier limits or paid billing only if they enabled it).
  - Your personal API key is **never** included in `dist/`.
- **Features that require an optional hosted backend (NOT enabled in the free static release):**
  - **Gemini Live voice** (short-lived ephemeral tokens), **Google Search grounding**, and **local Piper + SoX TTS** (`en_GB-jenny_dioco-medium`). Hosting a shared proxy with your own key would bill **your** API account for every visitor — do not do this without authentication and strict rate limits.
- **Third-party video embeds:** NHS Brightcove/YouTube tutorial links require internet access and depend on those third parties; original animated SVG stick-figure demos and written cues always work offline.
- **Security & storage:** Browser `localStorage` is **unencrypted** on the user’s device, and no web app can be guaranteed impossible to hack.

---

## Release Checklist & Screenshot Suggestions

- [ ] `npm run build` succeeds with zero TypeScript errors.
- [ ] `dist/` contains zero `.env` files, API keys, or personal data.
- [ ] Test live link in a **fresh Incognito window** (confirm blank onboarding, zero `'Jay'`).
- [ ] Test desktop (`1280×800`) and phone (`390×844`) navigation & animated tutorials.
- [ ] Test `/privacy.html` loads cleanly.
- [ ] Test Backup Export → Delete/New Profile → Backup Import.
- [ ] Optional: Keep `ANDROID_RELEASE_GUIDE.md` & `capacitor.config.ts` ready for future Google Play publication!

**Recommended screenshots for sharing / future Google Play listing:**
1. **Today Dashboard** (fantasy dark theme, `Quick actions`, gentle XP bar)
2. **Exercise Library** (original animated stick-figure tutorial with `0.5× Slow` captions)
3. **Guided Routine Player** (countdown timer + rest bar)
4. **Private Wellness** (camera-free skin check-in & ingredient education)
5. **Rose Voice Orb** (glowing Fibonacci sphere in calm indigo/jade)
6. **Character Wallpaper Gallery** (4 original manhwa-style archetype backgrounds)

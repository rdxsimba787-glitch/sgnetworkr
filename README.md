# Drift Development — Minecraft Server & Store

A full-stack Minecraft server website and store featuring a 7-theme atmospheric UI (`requestAnimationFrame` glowing rising bubble canvas), live Minecraft (`api.mcsrvstat.us/3/`) & Discord status polling, Bangladesh (`BDT ৳` bKash / Nagad / Rocket) & India (`INR ₹` PayPal / UPI) manual payment checkout, Admin control dashboard, installable PWA, GitHub Pages / static hosting support, and a real **Capacitor Android WebView APK** setup.

---

## Quick Start (Local / VPS Full-Stack)

```bash
npm install
cp .env.example .env
npm run dev
```

- Web app runs on `http://localhost:3000`
- Admin Dashboard: `/admin` (configure server IP, theme, categories, packages, payments, PWA, and APK builder)

### Production Build & Start (Node.js / Render / Railway / VPS)

```bash
npm run build
npm start
```

---

## Deploying to GitHub Pages / Vercel / Netlify

### GitHub Pages (Automated)
1. Push this repository to GitHub (`main` or `master` branch).
2. In your GitHub repo settings: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` automatically builds with the repository subpath (`VITE_BASE_PATH`) and deploys `dist/` with SPA route fallback (`public/404.html`).

### Vercel / Netlify / Cloudflare Pages
- Build command: `npm run build`
- Output directory: `dist`
- SPA rewrites are pre-configured in `vercel.json` and `public/_redirects`.

> Note: Static hosts (GitHub Pages, Netlify static) serve the frontend store, live Minecraft & Discord counters, cart, and animations cleanly using built-in default data (`src/data/defaultStore.ts`). For persistent order storage, file uploads, and `/admin` updates, run the Node Express backend (`npm start`) on Render, Railway, Fly.io, or a VPS.

---

## Building the Real Android APK (`<AppName>.apk`)

This project includes a genuine **Capacitor Android WebView** project in `android/` (no browser address bar, edge-to-edge dark splash screen, and custom app icons).

### Option A: Automated GitHub Actions APK Build (No Android Studio Needed)
1. Push this repository to GitHub (or download the ready-to-upload ZIP from **Admin → App & APK Builder** and upload to GitHub).
2. Open your repository on GitHub → **Actions** tab → **Build Android APK** → **Run workflow**.
3. Enter your desired **App Name** (for example `MyApp`).
4. Once complete, download `<AppName>.apk` from the workflow **Artifacts** section and install it on Android.

### Option B: Build Locally with Android Studio / Android SDK
Prerequisites: Node.js 20+, Java JDK 17/21, Android SDK (`ANDROID_HOME`).

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The compiled APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

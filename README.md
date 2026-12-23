<div align="center">
  <img src="public/icon.svg" alt="SBraille Logo" width="88" height="88" />
  <h1>SBraille</h1>
  <p><strong>Every Dot. Every Device. Everywhere.</strong></p>
  <p>
    A universal, offline-ready Braille transcriber and tactile publishing suite for Android, iPhone, iPad, Mac, Windows, Linux, ChromeOS, and standalone refreshable Braille displays — built with care by <strong>Shahid Sohail Zafar</strong>.
  </p>
  <p>
    <img src="https://img.shields.io/badge/version-1.0-0F172A?style=flat-square" alt="Version 1.0" />
    <img src="https://img.shields.io/badge/Braille%20Tables-372%20%2F%20331%20Languages-10B981?style=flat-square" alt="372 Braille Tables across 331 Languages" />
    <img src="https://img.shields.io/badge/Embossers-260%20Models-0EA5E9?style=flat-square" alt="260 Embossers" />
    <img src="https://img.shields.io/badge/Braille%20Displays-73%20Models-F59E0B?style=flat-square" alt="73 Refreshable Braille Displays" />
    <img src="https://img.shields.io/badge/PWA-Offline%20Ready-6366F1?style=flat-square" alt="Offline Ready PWA" />
  </p>
  <p>
    <a href="#highlights">Features</a> ·
    <a href="#supported-devices--browsers">Devices &amp; Browsers</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#github-pages-website">Website Setup</a> ·
    <a href="CHANGELOG.md">Changelog</a> ·
    <a href="#support--contact">Support</a>
  </p>
</div>

---

## Highlights

- **372 Braille Tables Across 331 Languages** — Offline Liblouis translation tables including refined **Urdu Pakistan Grade 1 & Grade 2** and **Arabic** diacritic, Lam-Alif, contraction, and word-ending rules.
- **SBraille-Standard Page Formatting** — Physical margins follow SBraille standards: left binding margins sit *outside* usable characters per line, and top/bottom blank margin lines sit outside usable lines per page. Includes presets for US FanFold (`11.5" × 12"` / `11.5" × 11"`), Standard US Braille (`11" × 11.5"`), European A4, and US Letter.
- **260 Embossers Across 33 Brands** — Every model maps to a dedicated hardware protocol profile (`index-v5`, `braillo`, `viewplus-tiger`, `enabling`, `mountbatten`, `thiel`, `esc-p-braille`, `swell-graphics`, `generic-esc`), plus thermal swell-paper guidance (Piaf, Zychem, TactileView), sheet-fit margin validation, manual duplex (**odd/even pages**, **reverse order**, **collate copies**), serial framing (`8N1`, `7E1`, `8E1`, `8O1`, `8N2`), readable initialization stream previews, and reset/eject controls.
- **73 Refreshable Braille Displays Across 19 Brands** — Live **USB-HID**, **WebSerial**, and **Bluetooth LE** hardware bridge, automatic active-line streaming, piezoelectric **pin-check patterns** (all up, checkerboard, ascending 1–8, clear), auto-advance speed, pan overlap, skip blank lines, expand current word to Grade 1, brand-specific physical button shortcut guides, and accurate 4-cell wearable geometry (e.g., Dot Watch).
- **Tactile Images from JPG & PNG** — Upload photos, maps, or classroom diagrams and convert them into raised-dot Braille cells right inside your document using outline detection or shading patterns, with vector **SVG** / **PNG** / **BRF** export for swell-paper heaters and Tiger embossers.
- **Built for Standalone Braille Devices** — Works directly inside **BrailleNote Touch Plus**, **BrailleNote Touch**, **Braille Sense 6 / 6 Mini / Polaris**, **ElBraille 40/14**, **InsideOne+**, **APH Monarch**, and **Eurobraille b.note**. Includes always-visible Install guidance, **Copy Link for Chrome**, one-tap **Save Offline Now**, Android 8.1 compatibility, and generous 48px accessible controls.
- **Accessible by Default** — High-contrast themes, extra-bold focus borders, system-wide text magnification, Perkins keyboard audio feedback, screen-reader-first announcements, and keyboard shortcuts (`P`/`N` for lines, `Alt + M` menu, `Alt + T` tables, `Alt + V` speech mode).
- **Cloud Library, Bookmarks & One-Time Trial** — Firebase-backed document sync, auto-resume reading bookmarks, and an automatic one-time 24-hour Pro trial request flow via WhatsApp.

---

## Supported Devices & Browsers

| Platform / Device | Screen Reader | Browser / Install Notes |
| --- | --- | --- |
| **BrailleNote Touch Plus / Touch** | KeySoft / TouchBraille | KeyWeb hides automatic install banners — use **Copy Link for Chrome** → menu → **Add to Home screen**, or tap **Save Offline Now**. |
| **Braille Sense 6 / 6 Mini / Polaris** | HIMS OS / TalkBack | Open in Google Chrome → menu → **Install app** for offline launching. |
| **ElBraille 40/14 & InsideOne+** | JAWS / NVDA / Narrator | Microsoft Edge or Chrome → Apps → **Install SBraille**. |
| **APH Monarch / Orbit / Focus / Mantis** | TalkBack / HID / USB-C | Direct USB-HID, WebSerial, or Bluetooth LE sync plus tactile graphics export on Monarch/Dot Pad. |
| **Android Phones & Tablets** | TalkBack (Android 8–17) | Chrome, Edge, or Samsung Internet → **Install app**. |
| **iPhone & iPad** | VoiceOver & BSI | Safari → **Share** → **Add to Home Screen**. |
| **macOS / Windows / Linux / ChromeOS** | VoiceOver / NVDA / JAWS / Orca / ChromeVox | Chrome, Edge, Brave, or Safari (*Add to Dock* on macOS Sonoma+). |

---

## Quick Start

### Prerequisites

- **Node.js** 20+ (22 recommended)
- **npm** 10+

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template (never commit real secrets)
cp .env.example .env

# 3. Start full-stack dev server (Express + Vite on port 3000)
npm run dev
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run lint` | Runs strict TypeScript checking (`tsc --noEmit`) |
| `npm run build` | Compiles the production Vite + PWA bundle into `dist/` |
| `npm run preview` | Previews the production `dist/` bundle locally |
| `npm start` | Starts the production Express server (`node server.ts`) |
| `npm run clean` | Removes `dist/` and `server.js` |

---

## Environment Variables

Configure secrets via your hosting environment or `.env` locally (see [`.env.example`](.env.example)):

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side key for AI-assisted features |
| `APP_URL` | Optional | Public URL of the deployed application |
| `ADMIN_USERNAME` | Optional | Server-side username for the admin portal |
| `ADMIN_PASSWORD` | Optional | Server-side password for the admin portal |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional | SMTP settings for account and licensing emails |
| `RESEND_API_KEY` | Optional | Alternative email delivery via Resend |
| `EMAIL_WEBHOOK_URL` | Optional | Alternative email webhook endpoint |

---

## Project Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/        # Bug report & Braille table/device request forms
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml       # Automated type-check & production build
├── public/                    # PWA icons, audio packs, and static assets
├── src/
│   ├── components/            # UI modals, hardware strip, install hub, tactile tools
│   ├── data/                  # Release changelog, tour data, and catalogs
│   ├── hooks/                 # usePWAInstall (offline cache, KeyWeb/WebView detection)
│   ├── types/                 # Shared TypeScript interfaces
│   └── utils/                 # Braille tables, SBraille formatter, embosser engine,
│                              # display catalog, hardware bridge, tactile image engine
├── firestore.rules            # Firebase Firestore security rules
├── firebase-blueprint.json    # Database schema blueprint
├── server.ts                  # Express backend & Vite dev middleware
├── vite.config.ts             # Vite + vite-plugin-pwa configuration
├── CHANGELOG.md               # Humanized release history
├── CONTRIBUTING.md            # Contribution & Braille-rule feedback guide
└── SECURITY.md                # Security policy & vulnerability reporting
```

---

## GitHub Pages Website

The complete, accessible public home page for SBraille is live at **[https://sbraille.github.io/](https://sbraille.github.io/)** and deploys automatically from [`docs/`](docs/) via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) whenever changes are pushed to `main`.

It includes:
- **Direct Welcome Message & Integrated Sign In / Sign Up Home** — Plays SBraille's studio welcome message automatically on load (matching the AI Studio app), with live **Sign In**, **Sign Up** (username availability check, math challenge, 6-digit email verification), and a **User Guide** button right on the home screen
- **Hero, Introduction & Core Features** (372 Braille tables across 331 languages, SBraille-standard margins, tactile images, 260 embossers, 73 displays, cloud library)
- **Interactive User Guide & Media Showcase** — quick-start guide, keyboard/Braille shortcuts, English & Urdu tour introductions, and 5-minute English & Urdu video showcases
- **Upgraded Installers Hub** — automatic visitor device detection, **Universal HTML Launcher (`.html`)**, **Windows `.url`**, **Mac `.webloc`**, **Linux `.desktop`**, **Copy Link for Chrome**, **Copy Bookmark**, and live **Device Readiness** checks
- **Plans & Pricing** — transparent PKR Annual Pro Plans (Personal Pro PKR 50k, NGO PKR 100k, Commercial Market PKR 150k with 50%-off extra seats & renewals + live seat calculator) and Pay-As-You-Go book conversion rates
- **Searchable Hardware Directory** — live filter across Displays (73), Embossers (260), and Standalone Notetakers (9)
- **Filterable Release Notes**, **FAQ Accordions**, **Light/Dark Theme Switch**, **PWA Manifest (`docs/site.webmanifest`)**, and **Direct Support Links**

## Native Standalone Installers (Windows `.exe`, Android `.apk`, macOS `.dmg`, Linux)

This repository includes an automated GitHub Actions build workflow ([`.github/workflows/build-installers.yml`](.github/workflows/build-installers.yml)) that compiles real offline-ready standalone installers from the production web bundle and publishes them to **[GitHub Releases](https://github.com/sbraille/sbraille.github.io/releases/latest)**:

- **Windows:** `SBraille-nsis-1.0.0-Windows.exe` (Desktop & Start Menu shortcuts) and `SBraille-portable-1.0.0-Windows.exe`
- **Android:** `SBraille-1.0.0-Android.apk` (phones, tablets, BrailleNote Touch Plus, Braille Sense 6 — enable *"Install unknown apps"* once to install)
- **macOS:** `SBraille-1.0.0-macOS.dmg` (unsigned — right-click → Open on first launch)
- **Linux:** `SBraille-1.0.0-Linux.AppImage` and `SBraille-1.0.0-Linux.deb`
- **iPhone / iPad:** Open [https://sbraille.github.io/](https://sbraille.github.io/) in Safari → Share → **Add to Home Screen** (free official offline app; direct `.ipa` sideloading requires a paid Apple Developer account)

### How to Build the Installers on GitHub (3 Clicks)

1. Push the repository updates to `main`.
2. Open **Actions → Build Native Installers (Windows, Android, macOS, Linux)** on GitHub.
3. Click **Run workflow** (or push a version tag such as `v1.0.0`). When finished (~5–10 minutes), all `.exe`, `.apk`, `.dmg`, `.AppImage`, and `.deb` files appear automatically under **Releases**.

> **Note:** Desktop and Android packages bundle SBraille offline locally and proxy `/api/*` requests to the live SBraille cloud server whenever internet is available.

---

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) (mirrored inside the app under **Settings → Updates / What's New**) for plain-language updates across every release.

## Contributing & Security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) to suggest Braille table fixes, new embossers, or display models.
- Read [SECURITY.md](SECURITY.md) to report security issues privately.

## Support & Contact

- **Website:** [https://sbraille.github.io/](https://sbraille.github.io/)
- **Repository:** [https://github.com/sbraille/sbraille.github.io](https://github.com/sbraille/sbraille.github.io)
- **Creator:** Shahid Sohail Zafar / SBraille Team
- **WhatsApp:** [+92 300 5155202](https://wa.me/923005155202)
- **Email:** [rjssz@live.com](mailto:rjssz@live.com)

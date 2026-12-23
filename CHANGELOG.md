# SBraille Changelog

All notable changes are written in plain, friendly language for transcribers, students, and teachers. This log mirrors the in-app **What's New & Updates** view (`src/data/releaseChangelog.ts`).

---

## [1.0] — December 2026 (Current Release)
**Complete Embosser Control, Live Braille Displays & Notetaker Support**

Every embosser and refreshable Braille display now ships with complete hardware profiles, live USB/Serial/Bluetooth display streaming, piezoelectric pin checks, and tailored installation inside standalone devices like BrailleNote Touch Plus.

### New Features
- **Live Braille Display Bridge & Pin Check Patterns** — Connect a physical refreshable Braille display directly via USB-HID, WebSerial, or Bluetooth LE, stream the active reading line automatically, and run pin checks (all up, checkerboard, ascending 1–8, clear) to spot stuck dots.
- **Built-In Browser & BrailleNote Touch Plus Install Support** — The Install App button now stays visible inside KeyWeb, Android WebView, and embedded browsers. Added tailored steps, a **Copy Link for Chrome** button, one-tap offline caching, Android 8.1 compatibility, and profiles for the original BrailleNote Touch, ElBraille 40/14, and InsideOne+ (73 displays total).
- **Full Embosser Protocols, Manual Duplex & Serial Framing** — All 260 embossers now map to proper hardware protocol profiles (including thermal swell-paper guidance for Piaf, Zychem, and TactileView). Added odd/even page subsets, reverse order, collate copies, serial data/parity/stop presets (`8N1`, `7E1`, `8E1`, `8O1`, `8N2`), readable init stream previews, and a quick reset-and-eject action.

### Improvements
- **Fine-Tuned Braille Reading & Wearable Controls** — Adjust auto-advance speed, pan overlap, skip blank lines, expand the current word to Grade 1, view brand-specific physical button shortcuts, and correctly configure compact 4-cell wearables like the Dot Watch.

---

## [1.0] — December 2026 (Tactile & Standards Update)
**Tactile Images from JPG, SBraille-Standard Pages & A Friendlier Updates View**

### New Features
- **Turn JPG & PNG Images into Tactile Graphics** — Upload photos, maps, or classroom diagrams and convert them into tactile Braille cells with outline or shading modes, preview dots, add captions, or export vector SVG for swell paper (PIAF, Zyfuse) and Tiger embossers.

### Standards & Fixes
- **Left Margin No Longer Eats Into Characters per Line** — Left binding margins sit outside usable characters per line, following SBraille standards.
- **SBraille-Standard Paper Presets & Top/Bottom Margins** — Updated presets for US FanFold, Standard US Braille, European A4, and US Letter; top and bottom blank lines sit outside the usable line count.

### Improvements
- **Humanized What's New Page** — Plain-language categories and filters (New Features, Improvements, Standards & Fixes).
- **Cleaner Layout & Dialog Spacing** — Sharper alignment and generous touch targets for screen-reader and keyboard users.

---

## [1.0] — December 2026 (Trial & Catalog Update)
**One-Time 1-Day Pro Trial & Expanded Global Hardware Library**

### New Features
- **Automatic One-Time 1-Day Pro Trial via WhatsApp** — New accounts can unlock full Pro features for 24 hours automatically when requesting their trial via WhatsApp.

### Improvements
- **372 Braille Tables Across 331 Languages** — Expanded built-in offline Liblouis language collection.
- **260 Embossers & 73 Refreshable Braille Displays** — Broadened device profiles spanning 33 embosser brands and 19 display brands.

---

## [1.0] — November 2026 (Urdu & Arabic Update)
**Sharper Urdu Pakistan & Arabic Braille Accuracy**

### Standards & Fixes
- **Distinct Arabic Vowel Marks Inside `==...==` Blocks** — Separated zabar (dot 2) vs khari zabar (dot 4), zair (dots 1-5) vs khari zair (dots 4-5), and paish (dots 1-3-6) vs ulta paish (dots 3-4-6).
- **Arabic Lam-Alif & Alif Hamza Corrections** — Updated Lam-Alif (`لا`) to dots `1-2-3-6`, alif zabar tanween variants to dots `1-2-3`, and Arabic alif hamza to dots `3-4` in Urdu Pakistan Grade 1 & Grade 2.
- **Urdu Grade 2 Contractions & Word Endings** — Fixed dots `5 + 1-2-5` (e.g., `انہیں`) and updated word-ending `یاں` to dots `1-3-4-5-6` followed by `5-6`.

---

## [1.0] — October 2026 (Cloud & Offline Update)
**Cloud Document Library, Bookmarks & Smooth Offline Access**

### New Features
- **Personal Cloud Library & Auto-Resume Bookmarks** — Save drafts securely and resume long books at the exact page and line.

### Improvements
- **Reliable Offline Caching with PKT Release Timestamps** — Offline tables, audio feedback, and interface with Pakistan Standard Time (PKT) update timestamps.

# Light A — iPhone version (PWA)

Same editor as the Android app, rebuilt for iPhone as an installable web app (PWA):
WebGL2 GPU pipeline, presets, brush/radial/linear/subject/sky masks, heal, crop, curves, HSL mix,
color grading, lens blur, AI prompt library (Magnific), history, Arabic/English, dark/light.

## Install on iPhone without a certificate (recommended)
1. Host this folder on any HTTPS static host (free): **GitHub Pages**, **Netlify Drop** (drag the folder onto app.netlify.com/drop) or **Cloudflare Pages**.
2. Open the link in **Safari** on the iPhone.
3. Tap **Share ⬆︎ → Add to Home Screen → Add**.
4. Open **Light A** from the home screen: full screen, works offline, no expiry, no Apple certificate.

Saving: Export → **Save / Share → Save Image** puts the photo in the Photos app.

## Cloud AI (Magnific) on iPhone
Browsers block direct calls to the API (CORS). Either:
- deploy `worker/cloudflare-worker.js` (free Cloudflare Worker) and paste its URL in Settings → *CORS proxy URL*, or
- use the native wrapper below (it uses native HTTP, no proxy needed).

## Optional: native .ipa (needs a Mac or GitHub Actions; NOT tested here)
`native/` holds a Capacitor wrapper and a GitHub Actions workflow that builds an **unsigned .ipa** on a macOS runner.
Unsigned apps can be installed with:
- **Sideloadly / AltStore** + a free Apple ID → the app must be re-signed every 7 days.
- **TrollStore** → permanent, only on the iOS versions it supports.
The PWA route above is simpler and has no 7-day limit.

## Limits vs. Android
- iPhone browsers cap images at ~16 MP; larger photos export scaled to fit.
- Subject detection downloads a small MediaPipe model the first time (needs internet once, then cached).

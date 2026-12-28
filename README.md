# TACTICAL // COMMS — Slim Phone

Slim's custom phone UI. **No Twilio, no server, no cost.** Calls and texts go out
from his **real iPhone number** through Apple Phone / Messages.

Live (once GitHub Pages is on): https://joshy146.github.io/custom-phone/

## Use it on iPhone

1. Open the link in **Safari**.
2. Tap **Share → Add to Home Screen**. Now it's an app icon.
3. Open it, dial or pick a contact, tap **CALL** or **TEXT**.
   - CALL opens Apple Phone with the number ready — tap call there.
   - TEXT opens Messages with the number (and your typed/quick message) filled in — tap send there.
   - FT opens FaceTime.
4. Works offline after the first load. Contacts/recents/quick texts save on the phone only.

## Features

- Tactical dialer: DTMF keypad tones, number formatting, hold 0 for +, paste/copy
- Contacts: add/edit/delete, search, favorites (★), tap to call/text/FaceTime
- Recents: every call/text/FaceTime started here, tap to redo it
- Quick texts: editable templates ("On my way", "At work, call later", …) that pre-fill the message
- PWA: home-screen icon, offline after first load

## Honest limits

- Calls/texts open Apple Phone/Messages — there are **no in-app text threads**,
  and incoming calls/texts arrive in Apple's apps like normal.
- People see **your real number**. This is not a second/anonymous number.
- Contacts live in this browser's localStorage. Deleting the home-screen icon /
  site data can wipe them. No numbers are hardcoded in the code.

## Files

- `index.html` — the phone (single static file, repo root = GitHub Pages)
- `manifest.webmanifest`, `sw.js`, `icon.svg` — PWA/offline
- `tactical-original.html` — Slim's original TACTICAL // COMMS UI, preserved as-is
- `server.js`, `public/`, `package.json`, `.env.example` — the earlier optional
  Twilio version, left in place, unused by the static phone. Delete anytime.

## Turn on GitHub Pages (one time)

Repo → **Settings → Pages → Build and deployment → Deploy from a branch →
Branch: `main`, folder: `/ (root)` → Save.** Live in a minute or two at
https://joshy146.github.io/custom-phone/

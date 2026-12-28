# 📱 Slim Phone

A real web phone that **texts and calls actual phone numbers** through Twilio.
Dialer, contacts, text threads, incoming calls, recents — installable on your
iPhone home screen. Code lives on GitHub; a tiny Node server holds the secrets
and talks to Twilio.

> ⚠️ **911 warning:** This cannot reliably call 911. Keep your real phone for emergencies.

## How it works

```
Your phone/browser ──► Slim Phone server (Node) ──► Twilio ──► real phone network
        ▲                       │  ▲
        └── incoming call/text ─┘  └── Twilio webhooks (your number rings/texts here)
```

- **Frontend** (`public/index.html`): phone UI, Twilio Voice JS SDK (WebRTC) for calls.
- **Backend** (`server.js`): access tokens, sending texts, webhooks for incoming
  calls/texts, PIN protection so strangers can't spend your Twilio credit.
- **GitHub Pages alone cannot run this** — Pages only serves static files. It
  can't run the server, receive webhooks, or hide your Twilio secrets. You need
  the Node server hosted somewhere (free options below). GitHub stores the code.

## Twilio trial limits (read first)

- Trial credit is free, but you can **only call/text numbers you verify** in
  Twilio Console (your own cell, Elise's, etc.). Unverified numbers will fail.
- Trial texts/calls include a short "sent from a Twilio trial account" prefix.
- When credit runs out or you upgrade: number ≈ **$1.15/mo**, texts ≈ **1.2¢**,
  calls ≈ **1.4¢/min** out, **0.85¢/min** in. Light use ≈ $3–6/mo.
- After upgrading, US texting needs **A2P 10DLC registration** (Twilio Console →
  Messaging → Regulatory Compliance) or carriers may filter your texts.

## Setup — Twilio Console (one time, in order)

Go to https://console.twilio.com and sign in.

1. **Get a number:** Phone Numbers → Manage → Buy a number (trial: claim one).
   Pick a local number with **Voice + SMS** capabilities.
2. **Verify numbers you want to reach (trial):** Phone Numbers → Manage →
   Verified Caller IDs → add your cell, Elise's, etc. Each gets a code by
   call/text to confirm.
3. **Create an API Key:** Account → API keys & tokens → Create API key
   (Standard). Copy the **SID** and **Secret** — the secret shows only once.
4. **Create a TwiML App:** Voice → TwiML → TwiML Apps → Create.
   - Voice Request URL: `https://YOUR-SERVER/api/voice/outgoing` (POST)
   - (Use your ngrok URL while testing locally, your host URL after deploying.)
5. **Point your number at the server:** Phone Numbers → your number →
   - Voice: "A call comes in" → Webhook → `https://YOUR-SERVER/api/voice/incoming` (POST)
   - Messaging: "A message comes in" → Webhook → `https://YOUR-SERVER/api/sms/incoming` (POST)
6. **Collect your values** (Console home page shows Account SID + Auth Token).
   Put them in `.env` — **never paste them in chat, never commit them.**

## Setup — run it

```bash
cp .env.example .env   # then fill in your values + pick an APP_PIN
npm install
npm start              # http://localhost:3000
```

`.env` values: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_API_KEY_SID`,
`TWILIO_API_KEY_SECRET`, `TWILIO_TWIML_APP_SID`, `TWILIO_NUMBER` (+1...),
`APP_PIN` (you invent this), `PORT`.

### Test locally with webhooks (incoming calls/texts)

Twilio needs a public URL to reach your computer:

```bash
npx ngrok http 3000
```

Use the `https://....ngrok-free.app` URL in steps 4–5 above while testing.
Outgoing calls/texts work without ngrok; incoming needs it (or a deployed server).

## Deploy free (so it works from anywhere)

Any Node host works. Free tiers change often — check before relying on one:

- **Render** (render.com): New → Web Service → connect GitHub repo →
  Build `npm install`, Start `npm start`. Free tier sleeps when idle
  (first load ~30–60s; incoming calls may miss while asleep).
- **Railway / Fly.io**: similar; small free allowances, may require a card.

On the host, set the same env vars as `.env` in its dashboard (Environment /
Variables), then update the Twilio webhook + TwiML App URLs to the host URL.
**Never put secrets in the GitHub repo.**

## Put it on GitHub

1. github.com → New repository → name it **`slim-phone`** → Public or Private → Create.
2. In the repo, if Muse needs access: GitHub Settings → Applications →
   Muse → select `slim-phone` (same as The Reading Room).
3. Push this folder (`.env` and `node_modules` are gitignored — they stay local):

```bash
git init && git add . && git commit -m "Slim Phone v1"
git branch -M main
git remote add origin https://github.com/Joshy146/slim-phone.git
git push -u origin main
```

4. On iPhone: open your deployed URL in Safari → Share → **Add to Home Screen**.
   Allow microphone access when it asks (needed for calls).

## Using it

- Unlock with your PIN → Keypad → dial → 📞 call or 💬 text.
- Incoming calls pop up with answer/decline (app must be open; browsers can't
  ring like a native phone when closed — that's a web limit, not a bug).
- Contacts/recents/messages: contacts live on your device; messages/recents
  live in `data.json` on the server (some free hosts wipe files on redeploy).

## Troubleshooting

| Problem | Fix |
|---|---|
| "Trial account" error calling someone | Verify their number (step 2) or upgrade |
| Texts fail after upgrading | Register A2P 10DLC in Twilio Console |
| Incoming call never rings | Webhook URLs wrong, server asleep, or app closed |
| "Wrong PIN" | `APP_PIN` on server ≠ what you typed |
| Calling won't register | Check API Key SID/Secret + TwiML App SID in `.env` |
| Webhook 403 | URL in Twilio must exactly match your server URL |

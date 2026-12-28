// Slim Phone server — texts + calls real numbers through Twilio.
// Secrets live in .env (local) or hosting env vars. Never commit .env.
require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const twilio = require('twilio');

const app = express();
app.set('trust proxy', true);
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const {
  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_API_KEY_SID,
  TWILIO_API_KEY_SECRET, TWILIO_TWIML_APP_SID, TWILIO_NUMBER,
  APP_PIN, PORT = 3000, VALIDATE_WEBHOOKS = 'true',
} = process.env;

const configured = Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_NUMBER);
const client = configured ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN) : null;

// ---- tiny JSON storage (fine for personal use; resets if host wipes disk) ----
const DATA_FILE = path.join(__dirname, 'data.json');
let store = { messages: [], recents: [] };
try { store = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch {}
function save() { try { fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2)); } catch {} }
function addMessage(m) { store.messages.push(m); if (store.messages.length > 2000) store.messages = store.messages.slice(-2000); save(); }
function addRecent(r) { store.recents.unshift(r); store.recents = store.recents.slice(0, 200); save(); }

// ---- PIN auth: stops strangers spending your Twilio credit ----
function requirePin(req, res, next) {
  if (!APP_PIN) return res.status(500).json({ error: 'APP_PIN not set on server' });
  if (req.get('x-app-pin') !== APP_PIN) return res.status(401).json({ error: 'Wrong PIN' });
  next();
}

// ---- Twilio webhook signature validation ----
function validateWebhook(req, res, next) {
  if (VALIDATE_WEBHOOKS !== 'true' || !TWILIO_AUTH_TOKEN) return next();
  const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  const ok = twilio.validateRequest(TWILIO_AUTH_TOKEN, req.get('x-twilio-signature') || '', url, req.body || {});
  if (!ok) return res.status(403).send('Bad signature');
  next();
}

const e164 = n => {
  const d = String(n || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d;
  if (d.length === 10) return '+1' + d;
  if (d.length === 11 && d.startsWith('1')) return '+' + d;
  return d;
};

app.get('/api/health', (req, res) => res.json({ ok: true, configured, number: TWILIO_NUMBER || null }));

// Browser calling access token (Twilio Voice JS SDK)
app.post('/api/token', requirePin, (req, res) => {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_API_KEY_SID || !TWILIO_API_KEY_SECRET || !TWILIO_TWIML_APP_SID)
    return res.status(500).json({ error: 'Twilio API Key / TwiML App not configured in .env' });
  try {
    const { AccessToken } = twilio.jwt;
    const token = new AccessToken(TWILIO_ACCOUNT_SID, TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET, { identity: 'slim', ttl: 3600 });
    token.addGrant(new AccessToken.VoiceGrant({ outgoingApplicationSid: TWILIO_TWIML_APP_SID, incomingAllow: true }));
    res.json({ token: token.toJwt(), identity: 'slim', number: TWILIO_NUMBER });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Send a text
app.post('/api/sms/send', requirePin, async (req, res) => {
  if (!client) return res.status(500).json({ error: 'Twilio not configured in .env' });
  const to = e164(req.body.to), body = String(req.body.body || '').trim();
  if (!to || !body) return res.status(400).json({ error: 'Need to + body' });
  try {
    const msg = await client.messages.create({ to, from: TWILIO_NUMBER, body });
    const rec = { id: msg.sid, dir: 'out', peer: to, body, at: Date.now() };
    addMessage(rec); res.json(rec);
  } catch (e) { res.status(502).json({ error: e.message, code: e.code }); }
});

// Incoming text webhook (set this URL on your Twilio number's Messaging webhook)
app.post('/api/sms/incoming', validateWebhook, (req, res) => {
  addMessage({ id: req.body.MessageSid || String(Date.now()), dir: 'in', peer: req.body.From, body: req.body.Body || '', at: Date.now() });
  res.type('text/xml').send('<Response></Response>');
});

app.get('/api/messages', requirePin, (req, res) => res.json(store.messages));
app.get('/api/recents', requirePin, (req, res) => res.json(store.recents));
app.post('/api/recents', requirePin, (req, res) => {
  addRecent({ peer: e164(req.body.peer), dir: req.body.dir || 'out', at: Date.now(), secs: req.body.secs || 0 });
  res.json({ ok: true });
});

// Outgoing browser call -> dial the real number, caller ID = your Twilio number.
// Set this as the TwiML App's Voice Request URL.
app.post('/api/voice/outgoing', validateWebhook, (req, res) => {
  const vr = new twilio.twiml.VoiceResponse();
  const to = e164(req.body.To);
  if (!to) { vr.say('No number given.'); }
  else vr.dial({ callerId: TWILIO_NUMBER, answerOnBridge: true }).number(to);
  res.type('text/xml').send(vr.toString());
});

// Incoming call to your Twilio number -> ring the browser client.
// Set this as the number's Voice webhook.
app.post('/api/voice/incoming', validateWebhook, (req, res) => {
  const vr = new twilio.twiml.VoiceResponse();
  vr.say({ voice: 'Polly.Matthew' }, 'Connecting you to Slim Phone.');
  vr.dial({ answerOnBridge: true, timeout: 30 }).client('slim');
  res.type('text/xml').send(vr.toString());
});

app.listen(PORT, () => console.log(`Slim Phone on http://localhost:${PORT} configured=${configured}`));

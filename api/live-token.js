import { LIVE_MODELS, LIVE_VOICE, buildLiveSetup } from './_live-profile.js';

/* Portfolio assistant — Gemini Live session tokens.
   POST /api/live-token { model? } -> { token, model, setup, expireTime }

   Mints a short lived ephemeral token with GEMINI_API_KEY (server side
   only) so the browser can open a Gemini Live WebSocket directly,
   without the key ever reaching the page. The whole session setup
   (model, voice, the system instruction carrying Aryan's real profile,
   and the show_section tool) is locked into the token's
   bidiGenerateContentSetup, so a visitor cannot change who the
   assistant is or what it knows. The browser only adds
   sessionResumption when it connects. */

const TOKEN_URL = 'https://generativelanguage.googleapis.com/v1beta/auth_tokens';

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(503).json({ error: 'no key' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const requested = String((body && body.model) || '');
  const model = LIVE_MODELS.includes(requested) ? requested : LIVE_MODELS[0];
  const setup = buildLiveSetup(model, LIVE_VOICE);
  const now = Date.now();
  const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();
  try {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uses: 1,
        expireTime,
        newSessionExpireTime,
        bidiGenerateContentSetup: setup
      })
    });
    if (!r.ok) { res.status(502).json({ error: 'token failed' }); return; }
    const data = await r.json();
    if (!data || !data.name) { res.status(502).json({ error: 'bad token reply' }); return; }
    res.status(200).json({ token: data.name, model, setup, expireTime });
  } catch (e) {
    res.status(502).json({ error: 'token unreachable' });
  }
}

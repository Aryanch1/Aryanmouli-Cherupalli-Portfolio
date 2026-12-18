import { SYSTEM } from './_profile.js';

/* Portfolio assistant ears — receives a short audio recording of the
   visitor speaking, transcribes it with Gemini, and answers it in the
   same call. POST { audio: base64, mime, name, history }
   -> { transcript, answer, section }
   The API key lives in the GEMINI_API_KEY environment variable, server side only. */

const HEAR_SYSTEM = SYSTEM + `

FOR THIS AUDIO REQUEST: the visitor's message arrives as AUDIO, not text. First transcribe their speech exactly, word for word. Then answer what they said using the same profile rules. Respond with ONLY a JSON object like {"transcript": "their exact words", "answer": "...", "section": "stack"} and nothing else. If the audio is silent or unintelligible, respond with {"transcript": "", "answer": "", "section": null}.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(503).json({ error: 'no key' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const audio = String((body && body.audio) || '');
  const mime = String((body && body.mime) || 'audio/webm').slice(0, 60);
  const name = String((body && body.name) || '').slice(0, 60).trim();
  if (!audio || audio.length < 200) { res.status(400).json({ error: 'no audio' }); return; }
  if (audio.length > 4_500_000) { res.status(413).json({ error: 'audio too large' }); return; }
  const history = Array.isArray(body && body.history) ? body.history.slice(-4) : [];

  const contents = [];
  for (const turn of history) {
    if (turn && turn.q && turn.a) {
      contents.push({ role: 'user', parts: [{ text: String(turn.q).slice(0, 300) }] });
      contents.push({ role: 'model', parts: [{ text: JSON.stringify({ transcript: String(turn.q).slice(0, 300), answer: String(turn.a).slice(0, 600), section: null }) }] });
    }
  }
  contents.push({
    role: 'user',
    parts: [
      { text: (name ? `The visitor's name is ${name}. ` : '') + 'Here is the audio of the visitor speaking:' },
      { inlineData: { mimeType: mime, data: audio } }
    ]
  });

  try {
    let r = null; try { r = await Promise.any(['gemini-3.5-flash-lite', 'gemini-3.8-flash'].map(async (model) => { const rr = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), { signal: AbortSignal.timeout(6000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: HEAR_SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 420, responseMimeType: 'application/json' }
      })
    });
    if (!rr.ok) throw new Error('ai failed'); return rr; })); } catch (e) { r = null; } if (!r || !r.ok) { res.status(502).json({ error: 'ai failed' }); return; }
    const data = await r.json();
    const text = (((data.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
    let parsed = null;
    try { parsed = JSON.parse(text); } catch (e) {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) { try { parsed = JSON.parse(m[0]); } catch (e2) { parsed = null; } }
    }
    if (!parsed) { res.status(502).json({ error: 'bad ai reply' }); return; }
    const allowed = ['about', 'stack', 'experience', 'work', 'certificates', 'contact', 'hero'];
    const section = allowed.includes(parsed.section) ? parsed.section : null;
    res.status(200).json({
      transcript: String(parsed.transcript || '').slice(0, 500),
      answer: String(parsed.answer || '').slice(0, 900),
      section
    });
  } catch (e) {
    res.status(502).json({ error: 'ai unreachable' });
  }
}

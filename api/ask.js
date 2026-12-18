import { SYSTEM } from './_profile.js';

/* Portfolio assistant brain — answers visitor questions about Aryanmouli
   Cherupalli using Gemini, grounded ONLY in the profile facts below.
   POST { question, name } -> { answer, section }
   section is one of: about, stack, experience, work, certificates, contact, hero, or null.
   The API key lives in the GEMINI_API_KEY environment variable, server side only. */



export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(503).json({ error: 'no key' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const question = String((body && body.question) || '').slice(0, 500).trim();
  const name = String((body && body.name) || '').slice(0, 60).trim();
  if (!question) { res.status(400).json({ error: 'no question' }); return; }
  const history = Array.isArray(body && body.history) ? body.history.slice(-4) : [];

  const prompt = (name ? `The visitor's name is ${name}. ` : '') + `Visitor question: ${question}`;
  const contents = [];
  for (const turn of history) {
    if (turn && turn.q && turn.a) {
      contents.push({ role: 'user', parts: [{ text: String(turn.q).slice(0, 300) }] });
      contents.push({ role: 'model', parts: [{ text: JSON.stringify({ answer: String(turn.a).slice(0, 600), section: null }) }] });
    }
  }
  contents.push({ role: 'user', parts: [{ text: prompt }] });
  try {
    let r = null; try { r = await Promise.any(['gemini-3.5-flash-lite', 'gemini-3.8-flash'].map(async (model) => { const rr = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), { signal: AbortSignal.timeout(6000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 220, responseMimeType: 'application/json' }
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
    if (!parsed || !parsed.answer) { res.status(502).json({ error: 'bad ai reply' }); return; }
    const allowed = ['about', 'stack', 'experience', 'work', 'certificates', 'contact', 'hero'];
    const section = allowed.includes(parsed.section) ? parsed.section : null;
    res.status(200).json({ answer: String(parsed.answer).slice(0, 900), section });
  } catch (e) {
    res.status(502).json({ error: 'ai unreachable' });
  }
}

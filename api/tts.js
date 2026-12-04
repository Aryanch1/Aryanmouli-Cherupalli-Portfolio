/* Portfolio assistant voice — speaks answers in a men's voice using Gemini
   text to speech, so the voice is the same on every device instead of
   depending on the visitor's browser voices (which default to a female
   voice on many phones).
   POST { text } -> audio/wav (24 kHz, 16 bit, mono)
   The API key lives in the GEMINI_API_KEY environment variable, server side only. */

const DEFAULT_VOICE = 'Charon'; // deep male voice
const ALLOWED_VOICES = ['Charon', 'Fenrir', 'Orus', 'Iapetus', 'Puck', 'Enceladus'];

function wavHeader(dataLength, sampleRate) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);
  return header;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(503).json({ error: 'no key' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || '').slice(0, 900).trim();
  if (!text) { res.status(400).json({ error: 'no text' }); return; }
  const voiceName = ALLOWED_VOICES.includes(body && body.voice) ? body.voice : DEFAULT_VOICE;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
        }
      })
    });
    if (!r.ok) { res.status(502).json({ error: 'tts failed' }); return; }
    const data = await r.json();
    const parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    const audioPart = parts.find(p => p.inlineData && p.inlineData.data);
    if (!audioPart) { res.status(502).json({ error: 'no audio' }); return; }
    const pcm = Buffer.from(audioPart.inlineData.data, 'base64');
    const wav = Buffer.concat([wavHeader(pcm.length, 24000), pcm]);
    res.status(200);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', wav.length);
    res.send(wav);
  } catch (e) {
    res.status(502).json({ error: 'tts unreachable' });
  }
}

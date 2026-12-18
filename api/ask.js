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
  contents.push({ role: 'user', parts: [{ text: prompt }] }); const fallback = () => { const q = question.toLowerCase(); let answer = 'Aryanmouli Cherupalli is a full stack developer and AI engineer with 4 years of experience building scalable web applications, cloud-native microservices, and AI-powered solutions.'; let section = 'about'; if (/certif|credential/.test(q)) { answer = 'Aryan holds three AWS certifications: AI Practitioner, Developer Associate, and Cloud Practitioner.'; section = 'certificates'; } else if (/contact|email|reach|linkedin|github|hire|connect/.test(q)) { answer = 'You can reach Aryan at aryanmouli.ch@gmail.com, and find him on LinkedIn and GitHub through the links on this portfolio.'; section = 'contact'; } else if (/experience|job|career|worked|company|citratek|corematiq|palo alto/.test(q)) { answer = 'Aryan has 4 years of experience: full-stack developer at CitraTek Inc. in Tampa, previously junior software developer at Corematiq Inc. in Hyderabad, and a cybersecurity analyst internship with Palo Alto Networks.'; section = 'experience'; } else if (/article|blog|writing|medium|substack|stories/.test(q)) { answer = 'Aryan writes about his daily builder journey on Medium at https://medium.com/@aryanmouli.ch and publishes Building in the Open tech stories on Substack at https://aryanmouli.substack.com.'; section = 'about'; } else if (/real world|problem|solve|solved|impact|use case/.test(q)) { answer = 'Aryan solves real world problems with shipped products: a long run of daily apps and AI assistants, all live on the web, alongside this portfolio, from AI-powered daily-life apps to a language model built from scratch.'; section = 'work'; } else if (/project|built|build|app|portfolio|showcase/.test(q)) { answer = 'Aryan has shipped a long run of daily apps and AI assistants, all live on the web, alongside this portfolio, from AI-powered daily-life apps to a language model built from scratch.'; section = 'work'; } else if (/skill|stack|tech|language|framework|tool|java|python|spring|react|typescript|node|postgresql|aws|docker|kubernetes|genai|rag/.test(q)) { answer = 'Aryan works with Java, Python, Spring Boot, React, TypeScript, Node.js, PostgreSQL, AWS, Docker, and Kubernetes, and builds GenAI and RAG features with LLMs, LangChain, and Pinecone.'; section = 'stack'; } res.status(200).json({ answer, section }); };
  try {
    let r = null; try { r = await Promise.any(['gemini-3.5-flash-lite', 'gemini-3.8-flash'].map(async (model) => { const rr = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), { signal: AbortSignal.timeout(3000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 220, responseMimeType: 'application/json' }
      })
    });
    if (!rr.ok) throw new Error('ai failed'); return rr; })); } catch (e) { r = null; } if (!r || !r.ok) { fallback(); return; }
    const data = await r.json();
    const text = (((data.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
    let parsed = null;
    try { parsed = JSON.parse(text); } catch (e) {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) { try { parsed = JSON.parse(m[0]); } catch (e2) { parsed = null; } }
    }
    if (!parsed || !parsed.answer) { fallback(); return; }
    const allowed = ['about', 'stack', 'experience', 'work', 'certificates', 'contact', 'hero'];
    const section = allowed.includes(parsed.section) ? parsed.section : null;
    res.status(200).json({ answer: String(parsed.answer).slice(0, 900), section });
  } catch (e) {
    fallback();
  }
}

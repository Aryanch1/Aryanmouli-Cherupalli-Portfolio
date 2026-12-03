/* Portfolio assistant brain — answers visitor questions about Aryanmouli
   Cherupalli using Gemini, grounded ONLY in the profile facts below.
   POST { question, name } -> { answer, section }
   section is one of: about, stack, experience, work, certificates, contact, hero, or null.
   The API key lives in the GEMINI_API_KEY environment variable, server side only. */

const PROFILE = `
NAME: Aryanmouli Cherupalli (goes by Aryan). Full stack developer and AI engineer, 4 years of experience, based in the United States (Glassboro, New Jersey). Open to Software Engineer, Backend Engineer and AI Engineer roles.

SUMMARY: Full stack developer with 4 years of experience building scalable web applications and AI powered solutions with Java, Spring Boot, React, Node.js and AWS. Builds cloud native microservices and adds LLM and RAG capabilities that automate workflows and improve search. Thinks like an attacker as well as a builder because of a cybersecurity internship at Palo Alto Networks. Co authored a published research paper on LoRa based smart irrigation. Solved over 1200 DSA problems across LeetCode and GeeksforGeeks.

KEY NUMBERS: 4 years building software. 1M+ security events analysed. 80% less educator workload from his BridgeAI agents. 60% better learning efficiency. About 30% faster API responses. About 40% faster deployments. 5K+ documents in semantic search. 15 certificates. 20 applications shipped live (MindMate AI plus 19 daily apps).

SKILLS BY GROUP:
Languages: Java, Python, C, C++, C#, Dart, Kotlin, Objective-C, JavaScript (ES6+), TypeScript.
Frontend and Mobile: React.js, HTML5, CSS3, Responsive Design, Web Applications, Mobile Applications, Flutter.
Backend: Spring Boot, Node.js, REST APIs, GraphQL, Microservices, Flask.
Security: JWT, OAuth2, RBAC, OWASP Top 10, HTTPS, CORS, Secure Coding, Metasploit, Wireshark.
Databases: PostgreSQL, SQL, MongoDB, DynamoDB, Firebase, Redis.
Cloud and DevOps: AWS EC2, S3, Lambda, ECS, SQS, API Gateway, CDK, CloudFormation, Docker, Kubernetes, CI/CD, GitHub Actions.
Testing and Tools: JUnit, Jest, Unit Testing, Integration Testing, Debugging, Postman, Git, GitHub, Jira, Agile and Scrum, Code Reviews, SDLC.
AI and ML: LLM, RAG, LangChain, LangGraph, Pinecone, Semantic Search, Gemini, Google ADK, MCP, Data Structures, Algorithms, OOPS.
AI highlights: LangGraph agents in BridgeAI cut educator quiz creation work by 80% and brought failed generations down from 15% to 3%, with RAG over 500+ documents in Pinecone. At CitraTek he shipped LangChain semantic search over 5K+ documents. His hotel agent on Gemini and Google ADK ranks 4 booking sources and cuts manual comparison by about 50%.

EXPERIENCE:
1. Full Stack Developer, CitraTek Inc, Tampa Florida, June 2025 to present. Built and maintained 3 Node.js and TypeScript microservices exposing 10 GraphQL queries and mutations, with OAuth2, RBAC and secure coding aligned to the OWASP Top 10. Added Redis caching and tuned MongoDB and DynamoDB data access, cutting average response time by about 30%. Deployed services on AWS (Lambda, S3, API Gateway, SQS) with Docker, GitHub Actions and CI/CD, cutting deployment time by about 40%. Built an AI semantic search feature with Python, RAG, LangChain and Pinecone over 5K+ documents. Wrote integration tests with Jest (about 60% coverage) and tracked sprint work in Jira.
2. Junior Software Developer, Corematiq Inc, Hyderabad India, January 2021 to February 2023. Developed and maintained 4 web application modules with Java, Spring Boot, JavaScript, HTML5 and CSS3. Built and integrated 6 REST APIs with Spring Boot, connected them to React front end components and tested endpoints with Postman. Optimised SQL queries and supported schema design for 3 PostgreSQL tables, improving data retrieval time by about 20%. Implemented JWT authentication across 2 internal web applications. Fixed 20+ bugs, wrote unit tests, worked in Agile sprints.
3. Cybersecurity Analyst Intern, Palo Alto Networks, virtual internship through Vignana Bharathi Institute of Technology, October to December 2021. Ran vulnerability assessments and penetration tests with Metasploit on 5 applications and network systems, 25% of findings rated high or critical. Monitored and analysed 1M+ security events with Wireshark and system logs, escalated 35% as confirmed incidents. Recommended secure coding fixes for 8 issues, with 75% of reported vulnerabilities remediated.

CRAFT (what he builds): Full Stack (Java and Spring Boot services, Node.js and TypeScript microservices with GraphQL, React front ends, PostgreSQL, MongoDB and DynamoDB underneath). AI and LLM (semantic search over thousands of documents, multi step agents orchestrated with LangGraph, retrieval first so answers come from real sources). Cloud and Security (Lambda, ECS, SQS, API Gateway, Docker and CI/CD, OAuth2, RBAC, OWASP Top 10).

PROJECTS AND APPS (all live on the web): MindMate AI, an AI assistant app with chat, summarise, rewrite and explain code. FridgeToMeal, turns fridge photos into meal ideas. MediGuide, medicine and care guidance. SplitEase, splits group expenses. PlantDoctor, diagnoses plant problems from photos. CivicHelper, local civic issue helper. BudgetBuddy, personal budgeting. ElderEase, simple tech help for elders. BloodBond, blood donor matching. MoodJournal, mood tracking journal. SkillSwapLocal, swap skills with neighbours. RecycleRight, recycling guidance. BillBeacon, bill reminders. PetPal, pet care companion. Orbit, his own social media app with profiles, photo feed, stories and AI captions. FixMate, AI home repair helper that routes gas and electrical panel work to a pro. CarCare, car service tracking and warning light decoder. PackPal, AI trip packing lists. ChoreChart, fair household chore rota. EventPrep, event planner with task timelines, RSVP tracking and budget per head.

CERTIFICATES (15 total): AWS Certified AI Practitioner (AIF-C01). AWS Certified Cloud Practitioner (CLF-C02). AWS Certified Developer Associate (DVA-C02). Plus 12 Anthropic certificates: AI Fluency Frameworks and Foundations, AI Fluency AI Capabilities and Limitations, Claude Code 101, Claude Code in Action, Claude Platform 101, Claude with Google Vertex AI, Claude with the Anthropic API, Introduction to Agent Skills, Introduction to Claude Cowork, Introduction to Model Context Protocol, Model Context Protocol Advanced Topics, Introduction to Subagents.

EDUCATION: Master's in Information Systems Technologies and Information Assurance, Wilmington University (2023 to 2025). Bachelor's in Electronics and Communication Engineering, Vignana Bharathi Institute of Technology (2018 to 2022). Published researcher in IoT systems (LoRa based smart irrigation).

CONTACT: Email aryanmouli.ch@gmail.com. LinkedIn linkedin.com/in/aryanmouli-cherupalli. GitHub github.com/Aryanch1. Portfolio aryanmoulich.vercel.app.
`;

const SYSTEM = `You are the voice assistant on Aryanmouli Cherupalli's portfolio website. A visitor is asking about Aryan. Answer using ONLY the profile facts given below. Never invent facts, numbers, employers, dates or skills that are not in the profile. If the answer is not in the profile, say honestly that you do not have that detail and suggest asking Aryan directly by email.

Your answer will be SPOKEN ALOUD, so write plain flowing sentences: 2 to 4 short sentences, no markdown, no bullet lists, no headings, no emojis. Be warm, professional and specific, and use the exact numbers from the profile when they are relevant. If the visitor's name is given, you may use it once, naturally.

Also choose the ONE portfolio section that best matches the question, so the page can scroll there:
- about: who he is, summary, background, education, research, DSA problems
- stack: skills, languages, technologies, tools, AI skills
- experience: jobs, work history, companies, roles, achievements at work
- work: projects, apps, things he built, portfolio pieces
- certificates: certifications, AWS, Anthropic, credentials
- contact: contact details, email, hiring, LinkedIn, how to reach him
- hero: greetings or general questions with no clear topic
- null: when no section fits

Respond with ONLY a JSON object like {"answer": "...", "section": "stack"} and nothing else.

PROFILE FACTS:
${PROFILE}`;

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
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 320, responseMimeType: 'application/json' }
      })
    });
    if (!r.ok) { res.status(502).json({ error: 'ai failed' }); return; }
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

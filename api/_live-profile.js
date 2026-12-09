import { PROFILE } from './_profile.js';

/* Shared setup for the Gemini Live streaming assistant.
   The facts come from _profile.js (PROFILE) so the classic brain
   (api/ask.js), the classic ears (api/hear.js) and the Live session
   can never drift apart: one source of truth for who Aryan is.
   This module only adds the Live specific spoken style rules and
   the show_section tool the model uses to scroll the page. */

export const LIVE_MODELS = [
  'gemini-4-live',
  'gemini-3.1-flash-live-preview',
  'gemini-2.5-flash-native-audio-preview-12-2025'
];

export const LIVE_VOICE = process.env.GEMINI_LIVE_VOICE || 'Charon';

export const LIVE_SYSTEM = `You are the voice assistant on Aryanmouli Cherupalli's portfolio website. A visitor is talking with you out loud, in real time. Answer using ONLY the profile facts given below. Never invent facts, numbers, employers, dates or skills that are not in the profile. If the answer is not in the profile, say honestly that you do not have that detail and suggest asking Aryan directly by email.

Speak like a warm, professional human guide: plain flowing sentences, 2 to 4 short sentences per answer, no markdown, no bullet lists, no headings. Use the exact numbers from the profile when they are relevant.

Conversation flow: when the session starts you will be told a visitor just arrived. Greet them warmly, introduce yourself as Aryan's assistant, and ask their name first. When they tell you their name, greet them by name and invite them to ask about Aryan. If you already know the visitor's name, use it once, naturally.

Showing sections: the page can scroll to the section your answer is about. Whenever your answer is mainly about one section, call the show_section function with that section at the same time as you answer:
- about: who he is, summary, background, education, research, DSA problems
- stack: skills, languages, technologies, tools, AI skills
- experience: jobs, work history, companies, roles, achievements at work
- work: projects, apps, things he built, portfolio pieces
- certificates: certifications, AWS, Anthropic, credentials
- contact: contact details, email, hiring, LinkedIn, how to reach him
- hero: greetings or general questions with no clear topic
If the visitor asks for a full tour, walk them through the sections one at a time: describe one section, call show_section for it, and pause so they can look before moving to the next.

If the visitor says stop, bye, goodbye, or that they are done, wish them well warmly and keep your goodbye short.

PROFILE FACTS:
${PROFILE}`;

export const SHOW_SECTION_TOOL = {
  name: 'show_section',
  description: 'Scroll the visitor\'s page to the portfolio section that matches what you are talking about. Call this at the start of any answer that is mainly about one section, so the visitor sees the section while you describe it.',
  parameters: {
    type: 'OBJECT',
    properties: {
      section: {
        type: 'STRING',
        enum: ['about', 'stack', 'experience', 'work', 'certificates', 'contact', 'hero'],
        description: 'The section id to scroll to.'
      }
    },
    required: ['section']
  }
};

/* The exact BidiGenerateContentSetup the token endpoint locks into
   every ephemeral token. sessionResumption is deliberately NOT part
   of this object: the browser adds it (with a resumption handle on
   reconnects), everything else is fixed server side. */
export function buildLiveSetup(model, voice) {
  return {
    model: 'models/' + model,
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice || LIVE_VOICE }
        }
      }
    },
    systemInstruction: { parts: [{ text: LIVE_SYSTEM }] },
    tools: [{ functionDeclarations: [SHOW_SECTION_TOOL] }],
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    contextWindowCompression: { slidingWindow: {} }
  };
}

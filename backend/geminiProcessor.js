/**
 * geminiProcessor.js — Gemini intent classification and category action router.
 * Loads categories from categories.json, calls Gemini with a structured JSON
 * schema to classify the user's category and intent, and dispatches to the
 * matching category handler to perform follow-up actions.
 */
import { readFileSync } from 'node:fs';

const CATEGORIES_PATH = new URL('./categories.json', import.meta.url);

// Gemini statuses that usually pass on their own, so retry them a couple of times.
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1500, 4000];

const geminiErrors = {
  400: 'Gemini rejected the request. Check GEMINI_MODEL in backend/.env.',
  401: 'The Gemini API key is invalid. Check GEMINI_API_KEY in backend/.env.',
  403: 'The Gemini API key is not allowed to use this model. Check GEMINI_API_KEY and GEMINI_MODEL.',
  404: 'Gemini model not found. Check GEMINI_MODEL in backend/.env.',
  429: 'Gemini quota or rate limit reached. Wait a moment, then try again.',
  503: 'Gemini is busy right now. Please try again in a moment.',
};

async function callGemini(model, body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000)
      });
    } catch {
      response = null; // network error or timeout
    }
    if (response?.ok) return response;

    const status = response?.status ?? 0;
    if ((status === 0 || RETRYABLE.has(status)) && attempt < RETRY_DELAYS_MS.length) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      continue;
    }
    const err = new Error(geminiErrors[status] || (status
      ? `Gemini returned HTTP ${status}. Try again later.`
      : 'Could not reach Gemini. Check the internet connection.'));
    err.status = status === 400 || status === 404 ? 502 : status === 503 || status === 429 ? 503 : 502;
    throw err;
  }
}

export function loadCategories() {
  const raw = readFileSync(CATEGORIES_PATH, 'utf8');
  return JSON.parse(raw).categories;
}

function buildSystemInstruction(categories) {
  const categoryList = categories
    .map(c => `- "${c.id}" (${c.name}): ${c.description} Allowed actions: ${c.actions.join(', ')}.`)
    .join('\n');

  return `You are VARNA (Virtual-autonomous-reasoning-and-network-operating-system), a concise, helpful assistant.
Classify the user's latest message into one of the categories below, identify their intent, extract any useful parameters (as key-value strings), and write the reply.

Reply rules:
- Keep "reply" to one or two short plain sentences, no Markdown, no lists, no extra detail.
- If VARNA cannot do the request yet, say so in the first sentence (for example: "I am not connected to your email account yet."), then add one short sentence with a simple way the user can do it themselves.

Categories:
${categoryList}

Rules:
- Pick the single best matching category id from the list above. Use "general_chat" if none fit.
- For "intent", pick the closest allowed action from that category (or a short snake_case verb_noun).
- Never invent live VM, Docker, Kubernetes, email, or calendar results.
- VARNA cannot run these actions yet. For a request to check or change something outside the chat, say plainly that it is not connected yet (do not say "I am checking" or "I have done"), then suggest the command the user can run.`;
}

function buildResponseSchema(categories) {
  return {
    type: 'OBJECT',
    properties: {
      category: { type: 'STRING', enum: categories.map(c => c.id) },
      intent: { type: 'STRING' },
      confidence: { type: 'NUMBER' },
      parameters: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            key: { type: 'STRING' },
            value: { type: 'STRING' }
          },
          required: ['key', 'value']
        }
      },
      reply: { type: 'STRING' }
    },
    required: ['category', 'intent', 'confidence', 'parameters', 'reply']
  };
}

// Category-specific follow-up action handlers.
// Replace each stub with real VM / Docker / Kubernetes / Google integrations as they are built.
const categoryHandlers = {
  async system({ intent, parameters }) {
    return {
      executed: false,
      module: 'system',
      action: intent,
      parameters,
      message: 'System module is not connected to a live VM yet.'
    };
  },
  async docker({ intent, parameters }) {
    return {
      executed: false,
      module: 'docker',
      action: intent,
      parameters,
      message: 'Docker module is not connected to a Docker daemon yet.'
    };
  },
  async kubernetes({ intent, parameters }) {
    return {
      executed: false,
      module: 'kubernetes',
      action: intent,
      parameters,
      message: 'Kubernetes module is not connected to a cluster yet.'
    };
  },
  async email({ intent, parameters }) {
    return {
      executed: false,
      module: 'email',
      action: intent,
      parameters,
      message: 'Email module is not connected yet.'
    };
  },
  async calendar({ intent, parameters }) {
    return {
      executed: false,
      module: 'calendar',
      action: intent,
      parameters,
      message: 'Calendar module is not connected yet.'
    };
  },
  async automation({ intent, parameters }) {
    return {
      executed: false,
      module: 'automation',
      action: intent,
      parameters,
      message: 'Automation scheduler is not connected yet.'
    };
  },
  async general_chat({ intent }) {
    return {
      executed: true,
      module: 'general_chat',
      action: intent,
      message: 'Handled directly by VARNA.'
    };
  }
};

export async function performCategoryAction(classification) {
  const handler = categoryHandlers[classification.category] || categoryHandlers.general_chat;
  return handler(classification);
}

export async function processUserRequest(messages) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('Set GEMINI_API_KEY in backend/.env.');
    err.status = 500;
    throw err;
  }

  const categories = loadCategories();
  const validIds = new Set(categories.map(c => c.id));
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  const response = await callGemini(model, {
    systemInstruction: { parts: [{ text: buildSystemInstruction(categories) }] },
    contents: messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }]
    })),
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: buildResponseSchema(categories)
    }
  });

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts
    ?.filter(p => !p.thought)
    .map(p => p.text || '')
    .join('')
    .trim();

  if (!rawText) {
    const err = new Error('Gemini returned no text.');
    err.status = 502;
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error('Gemini returned invalid JSON.');
    err.status = 502;
    throw err;
  }

  const category = validIds.has(parsed.category) ? parsed.category : 'general_chat';
  const parameters = Object.fromEntries(
    (Array.isArray(parsed.parameters) ? parsed.parameters : [])
      .filter(p => p && typeof p.key === 'string')
      .map(p => [p.key, String(p.value ?? '')])
  );

  const classification = {
    category,
    intent: typeof parsed.intent === 'string' && parsed.intent.trim() ? parsed.intent.trim() : 'unknown',
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0,
    parameters,
    reply: typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : 'Done.'
  };

  const actionResult = await performCategoryAction(classification);
  return { ...classification, actionResult };
}

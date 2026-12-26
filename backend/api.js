/**
 * api.js — Backend REST API request handler.
 * Implements /api/health, /api/chat (proxying prompts to Gemini), /api/speech
 * (text to audio via ElevenLabs), and /api/transcribe (recorded audio to text
 * via ElevenLabs) with input validation.
 */
import { processUserRequest } from './geminiProcessor.js';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > 100000) throw new Error('Body too large');
  }
  return JSON.parse(body);
}

async function handleTranscribe(req, res) {
  const type = req.headers['content-type'] || '';
  if (!type.startsWith('audio/')) return json(res, 400, { error: 'Send recorded audio.' });
  if (!process.env.ELEVENLABS_API_KEY) return json(res, 500, { error: 'Set ELEVENLABS_API_KEY in backend/.env.' });

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_AUDIO_BYTES) return json(res, 413, { error: 'The recording is too long.' });
    chunks.push(chunk);
  }
  if (!size) return json(res, 400, { error: 'The recording is empty.' });

  const form = new FormData();
  form.append('model_id', 'scribe_v1');
  form.append('tag_audio_events', 'false'); // no "(laughter)" style labels
  form.append('file', new Blob(chunks, { type }), 'recording');
  const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
    body: form,
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) {
    return json(res, 502, { error: `ElevenLabs returned HTTP ${response.status}. Check the key and quota.` });
  }
  const data = await response.json();
  json(res, 200, { text: (data.text || '').trim() });
}

export async function handleApi(req, res) {
  const path = req.url?.split('?')[0];
  if (req.method === 'GET' && path === '/api/health') {
    json(res, 200, { status: 'ok' });
    return true;
  }
  if (req.method === 'POST' && path === '/api/transcribe') {
    await handleTranscribe(req, res);
    return true;
  }
  if (req.method !== 'POST' || !['/api/chat', '/api/speech'].includes(path)) return false;
  let body;
  try { body = await readBody(req); }
  catch { json(res, 400, { error: 'Invalid request body.' }); return true; }

  if (path === '/api/chat') {
    const messages = body?.messages;
    if (!Array.isArray(messages) || !messages.length || messages.length > 40 ||
        messages.some(m => !m || !['user', 'assistant'].includes(m.role) ||
          typeof m.text !== 'string' || !m.text.trim() || m.text.length > 12000) ||
        messages[0].role !== 'user' || messages.at(-1).role !== 'user') {
      json(res, 400, { error: 'Invalid chat messages.' }); return true;
    }
    try {
      const result = await processUserRequest(messages);
      json(res, 200, {
        text: result.reply,
        classification: {
          category: result.category,
          intent: result.intent,
          confidence: result.confidence,
          parameters: result.parameters,
          actionResult: result.actionResult
        }
      });
    } catch (error) {
      json(res, error.status || 502, { error: error.message || 'Gemini processing failed.' });
    }
    return true;
  }

  if (typeof body?.text !== 'string' || !body.text.trim() || body.text.length > 5000) {
    json(res, 400, { error: 'Speech text must contain 1–5000 characters.' }); return true;
  }
  if (!process.env.ELEVENLABS_API_KEY) {
    json(res, 500, { error: 'Set ELEVENLABS_API_KEY in backend/.env.' }); return true;
  }
  const voice = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'xi-api-key': process.env.ELEVENLABS_API_KEY, Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: body.text, model_id: 'eleven_multilingual_v2' }),
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) {
    json(res, 502, { error: `ElevenLabs returned HTTP ${response.status}. Check the key, voice and quota.` }); return true;
  }
  res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
  res.end(Buffer.from(await response.arrayBuffer()));
  return true;
}
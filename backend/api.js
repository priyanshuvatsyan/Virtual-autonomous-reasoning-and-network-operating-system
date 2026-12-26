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

export async function handleApi(req, res) {
  const path = req.url?.split('?')[0];
  if (req.method === 'GET' && path === '/api/health') {
    json(res, 200, { status: 'ok' });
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
    if (!process.env.GEMINI_API_KEY) {
      json(res, 500, { error: 'Set GEMINI_API_KEY in backend/.env.' }); return true;
    }
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }]
      })) }),
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) {
      json(res, 502, { error: `Gemini returned HTTP ${response.status}. Check the key, model and quota.` }); return true;
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text) { json(res, 502, { error: 'Gemini returned no text.' }); return true; }
    json(res, 200, { text });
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
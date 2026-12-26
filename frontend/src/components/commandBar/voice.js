/**
 * voice.js — Voice hooks for the VARNA chat.
 * useSpeaker reads replies aloud through the backend's /api/speech route
 * (ElevenLabs). useMic records the microphone until you pause, then turns the
 * recording into text through the backend's /api/transcribe route.
 */
import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'varna-voice';

function readEnabled() {
  try { return localStorage.getItem(STORAGE_KEY) !== 'off'; } catch { return true; }
}

export function useSpeaker(onError) {
  const [enabled, setEnabled] = useState(readEnabled);
  const [speaking, setSpeaking] = useState(false);
  const enabledRef = useRef(enabled);
  const mountedRef = useRef(false);
  const currentRef = useRef(null); // { controller, audio, url } for the active reply

  function release() {
    const current = currentRef.current;
    currentRef.current = null;
    if (!current) return;
    current.controller.abort();
    current.audio?.pause();
    if (current.url) URL.revokeObjectURL(current.url);
  }

  function stop() {
    release();
    setSpeaking(false);
  }

  // Go quiet when the user leaves the page.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      release();
    };
  }, []);

  async function speak(text) {
    if (!enabledRef.current || !mountedRef.current) return;
    release();
    const current = { controller: new AbortController() };
    currentRef.current = current;
    setSpeaking(true);
    try {
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 5000) }), // backend limit
        signal: current.controller.signal,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || 'the backend did not respond.');
      }
      const blob = await response.blob();
      if (currentRef.current !== current) return;
      current.url = URL.createObjectURL(blob);
      current.audio = new Audio(current.url);
      current.audio.onended = () => { if (currentRef.current === current) stop(); };
      await current.audio.play();
    } catch (error) {
      if (currentRef.current !== current) return; // stopped or replaced on purpose
      stop();
      onError(`Could not play the voice reply: ${error.message}`);
    }
  }

  function toggle() {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    if (!next) stop();
    try { localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off'); } catch { /* storage unavailable */ }
  }

  return { enabled, speaking, speak, stop, toggle };
}

const VOICE_LEVEL = 0.012; // loudness that counts as speech
const PAUSE_MS = 1500; // silence after speech that ends the recording
const NO_SPEECH_MS = 8000;
const MAX_RECORDING_MS = 60000;
const NOTHING_HEARD = 'I did not hear anything. Check your microphone and try again.';

function micErrorMessage(error) {
  if (error.name === 'NotAllowedError') return 'Microphone access is blocked. Allow it in the browser site settings.';
  if (error.name === 'NotFoundError') return 'No microphone was found.';
  if (error.name === 'NotReadableError') return 'The microphone is being used by another app.';
  return `Voice input failed: ${error.message}`;
}

async function transcribe(blob, signal) {
  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'audio/webm' },
    body: blob,
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'the backend did not respond.');
  return data.text;
}

export function useMic({ onDone, onError }) {
  const [status, setStatus] = useState('idle'); // idle | starting | listening | transcribing
  const sessionRef = useRef(null);
  const handlersRef = useRef({});

  // Results arrive later, so always call the latest handlers.
  useEffect(() => { handlersRef.current = { onDone, onError }; });

  function releaseMic(session) {
    clearInterval(session.timer);
    session.stream?.getTracks().forEach((track) => track.stop());
    if (session.context && session.context.state !== 'closed') session.context.close();
  }

  function discard() {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) return;
    session.controller.abort();
    if (session.recorder?.state === 'recording') session.recorder.stop();
    releaseMic(session);
  }

  // Turn the mic off when the user leaves the page.
  useEffect(() => discard, []);

  // Stop listening and discard what was heard.
  function cancel() {
    discard();
    setStatus('idle');
  }

  function fail(session, message) {
    if (sessionRef.current !== session) return; // cancelled on purpose
    cancel();
    handlersRef.current.onError(message);
  }

  // Finish listening and send what was heard.
  function finish() {
    const recorder = sessionRef.current?.recorder;
    if (recorder?.state === 'recording') recorder.stop();
  }

  async function handleRecording(session, chunks) {
    releaseMic(session);
    if (sessionRef.current !== session) return;
    setStatus('transcribing');
    try {
      const blob = new Blob(chunks, { type: session.recorder.mimeType });
      const text = await transcribe(blob, session.controller.signal);
      if (sessionRef.current !== session) return;
      if (!text) {
        fail(session, NOTHING_HEARD);
        return;
      }
      sessionRef.current = null;
      setStatus('idle');
      handlersRef.current.onDone(text);
    } catch (error) {
      fail(session, micErrorMessage(error));
    }
  }

  // End the recording once the user has spoken and then paused.
  function watchForPause(session) {
    session.context = new AudioContext();
    const analyser = session.context.createAnalyser();
    analyser.fftSize = 2048;
    session.context.createMediaStreamSource(session.stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const startedAt = Date.now();
    let lastVoiceAt = 0;

    session.timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const level = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
      const now = Date.now();
      if (level > VOICE_LEVEL) lastVoiceAt = now;
      if (!lastVoiceAt && now - startedAt > NO_SPEECH_MS) fail(session, NOTHING_HEARD);
      else if ((lastVoiceAt && now - lastVoiceAt > PAUSE_MS) || now - startedAt > MAX_RECORDING_MS) finish();
    }, 100);
  }

  async function start() {
    if (sessionRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      onError('Voice input is not supported in this browser.');
      return;
    }
    const session = { controller: new AbortController() };
    sessionRef.current = session;
    setStatus('starting');
    try {
      session.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (sessionRef.current !== session) {
        releaseMic(session); // cancelled while the permission prompt was open
        return;
      }
      const chunks = [];
      session.recorder = new MediaRecorder(session.stream);
      session.recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      session.recorder.onstop = () => handleRecording(session, chunks);
      session.recorder.start();
      watchForPause(session);
      setStatus('listening');
    } catch (error) {
      fail(session, micErrorMessage(error));
    }
  }

  return { status, listening: status === 'listening', start, finish, cancel };
}

/**
 * commandBar.jsx — VARNA chat: command input, conversation and suggestions.
 * Sends the conversation to the backend's /api/chat route (Gemini) and shows
 * the replies. Supports Ctrl/Cmd+K focus and quick-fill suggestion chips.
 * You can talk to VARNA with the mic, and she reads her replies aloud.
 */
import { useEffect, useRef, useState } from 'react';
import { Mic, Send, Square, Volume2, VolumeX, Zap } from 'lucide-react';
import { useMic, useSpeaker } from './voice.js';
import './commandBar.css';

const suggestions = [
  'Check VM health',
  'Show running Docker containers',
  'List Kubernetes pods',
  'Send an email',
  'Create a calendar event',
];

const micPlaceholders = {
  starting: 'Starting the microphone…',
  listening: 'Listening… pause when you are done',
  transcribing: 'Working out what you said…',
};

// Stay within the backend's limits: 40 messages, 12,000 characters each, 100 KB total.
function buildHistory(messages) {
  let history = messages.slice(-39).map(({ role, text }) => ({ role, text: text.slice(0, 12000) }));
  // Drop the oldest question/answer pair so the history still starts with the user.
  while (history.length > 1 && new Blob([JSON.stringify(history)]).size > 90000) {
    history = history.slice(2);
  }
  return history;
}

async function askVarna(messages) {
  let response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: buildHistory(messages) }),
    });
  } catch {
    throw new Error('Could not reach VARNA. Check that the servers are running.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.text) {
    throw new Error(data?.error || 'VARNA could not reply. Check that the backend is running.');
  }
  return data;
}

export default function CommandBar() {
  const [command, setCommand] = useState('');
  const [notice, setNotice] = useState('');
  const [messages, setMessages] = useState([]);
  const [lastJson, setLastJson] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const chatRef = useRef(null);
  const speaker = useSpeaker(setNotice);
  const mic = useMic({ onDone: send, onError: setNotice });

  // Keep the newest message in view.
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    send(command);
  }

  function handleMic() {
    if (mic.listening) {
      mic.finish();
      return;
    }
    speaker.stop(); // so the mic does not pick up VARNA's own voice
    setNotice('');
    setCommand('');
    mic.start();
  }

  function clearChat() {
    speaker.stop();
    setMessages([]);
    setLastJson(null);
  }

  async function send(input) {
    const text = input.trim();
    if (!text || loading) return;
    mic.cancel();
    speaker.stop();

    const nextMessages = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    setCommand('');
    setNotice('');
    setLoading(true);
    try {
      const data = await askVarna(nextMessages);
      setMessages([...nextMessages, { role: 'assistant', text: data.text }]);
      setLastJson(data.classification ?? data);
      speaker.speak(data.text);
    } catch (error) {
      // Undo the failed message and put it back in the input for a retry.
      setMessages(messages);
      setCommand((current) => current || text);
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  function pickSuggestion(text) {
    setCommand(text);
    setNotice('');
    inputRef.current?.focus();
  }

  return (
    <section>
      <form className="command-bar" onSubmit={handleSubmit}>
        <span className="command-logo"><Zap size={15} aria-hidden="true" /></span>
        <input
          ref={inputRef}
          value={command}
          maxLength={12000}
          onChange={(event) => { setCommand(event.target.value); setNotice(''); }}
          placeholder={micPlaceholders[mic.status] || 'Ask VARNA to do something…'}
          aria-label="Ask VARNA to do something"
        />
        <kbd>Ctrl K</kbd>
        <button
          type="button"
          className="command-btn"
          aria-label="Read replies aloud"
          aria-pressed={speaker.enabled}
          title={speaker.enabled ? 'Mute VARNA' : 'Let VARNA speak'}
          onClick={speaker.toggle}
        >
          {speaker.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <button
          type="button"
          className={`command-btn${mic.listening ? ' command-listening' : ''}`}
          aria-label={mic.listening ? 'Stop listening and send' : 'Talk to VARNA'}
          title={mic.listening ? 'Stop listening and send' : 'Talk to VARNA'}
          disabled={loading || mic.status === 'starting' || mic.status === 'transcribing'}
          onClick={handleMic}
        >
          {mic.listening ? <Square size={14} /> : <Mic size={16} />}
        </button>
        <button type="submit" className="command-btn command-send" aria-label="Send command" disabled={loading}>
          <Send size={15} />
        </button>
      </form>
      <p className="command-notice" role="status">{notice}</p>

      {messages.length > 0 && (
        <div className="card chat">
          <div className="card-head">
            <h2 className="card-title">Conversation</h2>
            <div className="chat-actions">
              {speaker.speaking && (
                <button type="button" className="chat-clear" onClick={speaker.stop}>Stop speaking</button>
              )}
              <button type="button" className="chat-clear" disabled={loading} onClick={clearChat}>Clear</button>
            </div>
          </div>
          <div ref={chatRef} className="chat-messages" role="log" aria-label="Conversation" tabIndex={0}>
            {messages.map(({ role, text }, index) => (
              <div key={index} className={`chat-message chat-${role}`}>
                <span className="chat-author">{role === 'user' ? 'You' : 'VARNA'}</span>
                <p>{text}</p>
              </div>
            ))}
            {loading && <p className="chat-thinking">VARNA is thinking…</p>}
          </div>
        </div>
      )}

      {lastJson && (
        <div className="card chat-json">
          <div className="card-head">
            <h2 className="card-title">Gemini JSON Output</h2>
            <span className="chat-json-badge">{lastJson.category}</span>
          </div>
          <pre className="chat-json-pre">{JSON.stringify(lastJson, null, 2)}</pre>
        </div>
      )}

      <h2 className="section-label">Try asking</h2>
      <div className="command-suggestions">
        {suggestions.map((text) => (
          <button key={text} type="button" onClick={() => pickSuggestion(text)}>{text}</button>
        ))}
      </div>
    </section>
  );
}

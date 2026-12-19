import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { TOKEN_KEY } from '../lib/api';
import Avatar from '../components/Avatar.jsx';
import './Chat.css';

// Statuses in which the chat accepts messages (matches the backend).
const CHAT_STATUSES = ['pending', 'accepted'];

// Format a message timestamp (e.g., 14:32).
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
}

export default function Chat() {
  const { requestId } = useParams();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [info, setInfo] = useState({ other: '', avatarUrl: null, material: '', status: 'pending' });
  // My ID is provided by the server (from the token) when I join the room.
  const [myId, setMyId] = useState(null);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  // --- Connect to the server, join the room, and listen for new messages ---
  useEffect(() => {
    // Connect with the login token (the server uses it to identify me).
    const socket = io(import.meta.env.VITE_API_URL, {
      auth: { token: localStorage.getItem(TOKEN_KEY) },
    });
    socketRef.current = socket;

    // Connection status (to show a notice if the connection drops).
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => setError(err.message));

    // Join the room and load the message history and header details.
    socket.emit('request:join', requestId, (res) => {
      if (!res.ok) return setError(res.error);
      setMyId(res.me);
      setMessages(res.messages);
      setInfo({
        other: res.other || '',
        avatarUrl: res.otherAvatarUrl || null,
        material: res.material || '',
        status: res.status,
      });
    });

    // New messages (only for this request).
    socket.on('message:new', (msg) => {
      if (msg.requestId === requestId) setMessages((prev) => [...prev, msg]);
    });

    // Close the connection when leaving the page.
    return () => socket.disconnect();
  }, [requestId]);

  // --- Automatically scroll to the latest message ---
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- Send a message (Enter or button) ---
  function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    socketRef.current.emit('message:send', { requestId, text }, (res) => {
      if (res.ok) { setText(''); setError(''); }
      else setError(res.error);
    });
  }

  // The chat only accepts messages when the request has certain statuses.
  const canSend = CHAT_STATUSES.includes(info.status);

  return (
    <div className="chat-page">
      {/* Header: avatar, the other person's name, and the requested material */}
      <header className="chat-header">
        <Avatar name={info.other} url={info.avatarUrl} className="chat-avatar chat-avatar-lg" />
        <div>
          <div className="chat-title">{info.other || 'Chat'}</div>
          {info.material && <div className="chat-subtitle">{info.material}</div>}
        </div>
      </header>

      {/* Notices: disconnected, errors, or a closed request */}
      {!connected && <div className="chat-banner">A ligar ao servidor...</div>}
      {error && <div className="chat-banner chat-banner-error">{error}</div>}
      {!canSend && (
        <div className="chat-banner">Este pedido já não aceita mensagens.</div>
      )}

      {/* Message list */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">Ainda sem mensagens. Diz olá! 👋</div>
        )}

        {messages.map((m, i) => {
          const mine = m.sender_id === myId;
          const prev = messages[i - 1];
          const next = messages[i + 1];
          // Group consecutive messages from the same person.
          const startsGroup = !prev || prev.sender_id !== m.sender_id;
          const endsGroup = !next || next.sender_id !== m.sender_id;

          return (
            <div key={m.id}>
              <div className={`chat-row ${mine ? 'mine' : 'theirs'} ${startsGroup ? 'group-start' : ''}`}>
                {/* Show the avatar only on the group's last message (and only for theirs). */}
                {!mine && (
                  endsGroup
                    ? <Avatar name={info.other} url={info.avatarUrl} className="chat-avatar" />
                    : <div className="chat-avatar-spacer" />
                )}
                <div
                  className={`chat-bubble ${mine ? 'mine' : 'theirs'} ${!startsGroup ? 'not-first' : ''} ${!endsGroup ? 'not-last' : ''}`}
                  title={formatTime(m.created_at)}
                >
                  {m.text}
                </div>
              </div>
              {/* Timestamp below the group's last message */}
              {endsGroup && (
                <div className={`chat-time ${mine ? 'mine' : 'theirs'}`}>
                  {formatTime(m.created_at)}
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Message input form */}
      <form className="chat-form" onSubmit={handleSend}>
        <input
          className="chat-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="Escreve uma mensagem..."
          disabled={!canSend}
        />
        <button className="chat-send" type="submit" disabled={!canSend || !text.trim()} aria-label="Enviar">
          ➤
        </button>
      </form>
    </div>
  );
}
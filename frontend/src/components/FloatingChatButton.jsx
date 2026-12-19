import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { connectSocket } from '../lib/socket.js';

// Floating chat button + notifications for new messages.
// Fixed in the lower-right corner of the screen (even while scrolling) and shows:
//  - a red badge with the number of unread messages;
//  - an on-screen notice for a few seconds;
//  - a browser notification when the tab is in the background.
export default function FloatingChatButton() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // unread = { [requestId]: number of unread messages }; toast = latest notice
  const [unread, setUnread] = useState({});
  const [toast, setToast] = useState(null);

  // Keep the current pathname in a ref: the socket is created once but must know
  // which page is open when a message arrives.
  const pathRef = useRef(pathname);
  const toastTimer = useRef(null);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  // --- Opening a conversation marks its messages as read ---
  useEffect(() => {
    const match = pathname.match(/^\/chat\/([^/]+)/);
    if (!match) return;
    setUnread((prev) => {
      if (!prev[match[1]]) return prev;
      const next = { ...prev };
      delete next[match[1]];
      return next;
    });
  }, [pathname]);

  // --- Server connection: only with login; closes when the account logs out ---
  useEffect(() => {
    if (!user) return;
    const socket = connectSocket();

    // A message arrives from another person (sent through the server's personal room).
    socket.on('message:notify', (msg) => {
      // If you are already in that conversation, do not notify.
      if (pathRef.current === `/chat/${msg.requestId}`) return;

      // Count one more unread message for this request.
      setUnread((prev) => ({ ...prev, [msg.requestId]: (prev[msg.requestId] || 0) + 1 }));

      // Show the on-screen notice for 6 seconds.
      setToast(msg);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 6000);

      // Browser notification: only when the tab is in the background and permission is granted.
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`Nova mensagem de ${msg.senderName}`, { body: msg.text });
      }
    });

    return () => {
      clearTimeout(toastTimer.current);
      socket.disconnect();
      setUnread({});
      setToast(null);
    };
  }, [user]);

  // Without login, there are no chats.
  if (!user) return null;

  // Total unread messages and conversations with new messages.
  const unreadIds = Object.keys(unread);
  const total = Object.values(unread).reduce((sum, n) => sum + n, 0);

  // The button does not appear on pages it links to.
  const hideButton = pathname.startsWith('/requests') || pathname.startsWith('/chat');

  // If only one conversation has new messages, go directly to it; otherwise, go to the request list.
  const target = unreadIds.length === 1 ? `/chat/${unreadIds[0]}` : '/requests';

  // First time the button is clicked: ask for browser notification permission.
  function askNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  return (
    <>
      {/* On-screen notice: click to open the conversation */}
      {toast && (
        <button
          type="button"
          onClick={() => {
            navigate(`/chat/${toast.requestId}`);
            setToast(null);
          }}
          className="fixed bottom-24 right-6 z-50 max-w-xs rounded-lg bg-white p-3 text-left shadow-lg ring-1 ring-gray-200 hover:bg-gray-50"
        >
          <p className="text-sm font-semibold text-gray-800">{toast.senderName}</p>
          <p className="truncate text-sm text-gray-600">{toast.text}</p>
        </button>
      )}

      {/* Floating button: fixed in the lower-right corner of the screen */}
      {!hideButton && (
        <Link
          to={target}
          onClick={askNotificationPermission}
          aria-label="Open my requests and chats"
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700"
        >
          {/* Chat bubble icon */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-9 6l2.5-3H18a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v14z" />
          </svg>

          {/* Red badge with the number of new messages (only shown when present) */}
          {total > 0 && (
            <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
              {total > 9 ? '9+' : total}
            </span>
          )}
        </Link>
      )}
    </>
  );
}
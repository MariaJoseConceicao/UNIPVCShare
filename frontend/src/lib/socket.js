import { io } from 'socket.io-client';
import { TOKEN_KEY } from './api.js';

// Opens an authenticated Socket.IO connection using the login token.
// Uses the same address (VITE_API_URL) as Chat.jsx.
export function connectSocket() {
  return io(import.meta.env.VITE_API_URL, {
    auth: { token: localStorage.getItem(TOKEN_KEY) },
  });
}
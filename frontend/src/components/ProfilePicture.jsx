import { useRef, useState } from 'react';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import Avatar from './Avatar.jsx';

// The backend checks these too; here they only give a faster answer.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// "Profile picture" card for the Profile page: choose, change or remove the picture.
export default function ProfilePicture() {
  const { user, setUser } = useAuth();
  const fileInput = useRef(null);
  const [busy, setBusy] = useState(''); // '' | 'upload' | 'remove'
  const [error, setError] = useState('');

  async function send(action, options) {
    setError('');
    setBusy(action);
    try {
      setUser(await api('/api/users/me/avatar', options));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  function handleChoose(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be chosen again after an error
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setError('The image must be a jpg, png, webp or gif file');
    if (file.size > MAX_SIZE) return setError('Image is too large (max 5 MB)');

    const body = new FormData();
    body.append('image', file);
    send('upload', { method: 'PUT', body });
  }

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} url={user.avatar_url} className="h-20 w-20 text-3xl" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-gray-900">Profile picture</h2>
          <p className="text-xs text-gray-500">jpg, png, webp or gif, up to 5 MB. Other users can see it.</p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            onChange={handleChoose}
            aria-label="Profile picture file"
            className="hidden"
          />
          <button type="button" disabled={Boolean(busy)} onClick={() => fileInput.current.click()} className="btn">
            {busy === 'upload' ? 'Uploading…' : user.avatar_url ? 'Change picture' : 'Choose picture'}
          </button>
          {user.avatar_url && (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => send('remove', { method: 'DELETE' })}
              className="btn btn-danger"
            >
              {busy === 'remove' ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  );
}

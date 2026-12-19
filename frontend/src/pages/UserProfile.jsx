import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import Avatar from '../components/Avatar.jsx';

const statusColors = {
  available: 'border-gray-900',
  reserved: 'border-dashed border-gray-900',
};

function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

// Public profile of another user: /users/:id (name, school and their materials, no email).
export default function UserProfile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  // Result of the last load, tagged with the id it belongs to.
  const [result, setResult] = useState({ id: null, data: null, error: null });
  const loading = result.id !== id;

  useEffect(() => {
    let cancelled = false;
    api(`/api/users/${id}`)
      .then((data) => !cancelled && setResult({ id, data, error: null }))
      .catch((error) => !cancelled && setResult({ id, data: null, error }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Your own public profile: show your full profile page instead.
  if (me && me.id === id) return <Navigate to="/profile" replace />;

  if (loading) return <p className="p-8 text-center text-gray-500">Loading…</p>;

  if (result.error) {
    return (
      <div className="mx-auto mt-16 max-w-md p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {result.error.status === 404 ? 'User not found' : 'Could not load user'}
        </h1>
        <Link to="/" className="mt-4 inline-block text-gray-900 underline underline-offset-2 hover:text-gray-600">
          Back to Home
        </Link>
      </div>
    );
  }

  const profile = result.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <section className="card p-5">
        <div className="mb-4 flex items-center gap-4">
          <Avatar name={profile.name} url={profile.avatar_url} className="h-20 w-20 text-3xl" />
          <h1 className="min-w-0 break-words text-2xl font-bold text-gray-900">{profile.name}</h1>
        </div>
        <dl className="grid grid-cols-[auto,1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-gray-500">School</dt>
          <dd className="text-gray-900">{profile.school || '—'}</dd>
          <dt className="text-gray-500">Member since</dt>
          <dd className="text-gray-900">{formatDate(profile.created_at)}</dd>
        </dl>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">
          Materials <span className="text-sm font-normal text-gray-500">({profile.materials.length})</span>
        </h2>
        {profile.materials.length === 0 ? (
          <p className="text-sm text-gray-500">{profile.name} has no materials to share right now.</p>
        ) : (
          <ul className="divide-y">
            {profile.materials.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <Link to={`/materials/${m.id}`} className="font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600">
                    {m.title}
                  </Link>
                  <p className="text-xs text-gray-500">
                    {m.category} · {m.mode} · {m.location} · {formatDate(m.created_at)}
                  </p>
                </div>
                <span className={`pill ${statusColors[m.status] || ''}`}>
                  {m.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

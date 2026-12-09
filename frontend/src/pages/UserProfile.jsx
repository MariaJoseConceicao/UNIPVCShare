import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';

const statusColors = {
  available: 'bg-green-100 text-green-800',
  reserved: 'bg-yellow-100 text-yellow-800',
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
        <h1 className="text-2xl font-bold text-gray-800">
          {result.error.status === 404 ? 'User not found' : 'Could not load user'}
        </h1>
        <Link to="/" className="mt-4 inline-block text-emerald-700 hover:underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const profile = result.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <section className="rounded-lg bg-white p-5 shadow">
        <h1 className="mb-4 text-2xl font-bold text-gray-800">{profile.name}</h1>
        <dl className="grid grid-cols-[auto,1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-gray-500">School</dt>
          <dd className="text-gray-900">{profile.school || '—'}</dd>
          <dt className="text-gray-500">Member since</dt>
          <dd className="text-gray-900">{formatDate(profile.created_at)}</dd>
        </dl>
      </section>

      <section className="rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold text-gray-800">
          Materials <span className="text-sm font-normal text-gray-500">({profile.materials.length})</span>
        </h2>
        {profile.materials.length === 0 ? (
          <p className="text-sm text-gray-500">{profile.name} has no materials to share right now.</p>
        ) : (
          <ul className="divide-y">
            {profile.materials.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <Link to={`/materials/${m.id}`} className="font-medium text-emerald-700 hover:underline">
                    {m.title}
                  </Link>
                  <p className="text-xs text-gray-500">
                    {m.category} · {m.mode} · {m.location} · {formatDate(m.created_at)}
                  </p>
                </div>
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusColors[m.status] || 'bg-gray-100'}`}>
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

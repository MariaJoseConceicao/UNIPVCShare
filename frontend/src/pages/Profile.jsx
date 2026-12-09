import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import ChangePassword from '../components/ChangePassword.jsx';

const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-emerald-500 focus:outline-none';

const statusColors = {
  available: 'bg-green-100 text-green-800',
  reserved: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-gray-200 text-gray-700',
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  declined: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-gray-200 text-gray-700',
};

function Badge({ status }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusColors[status] || 'bg-gray-100'}`}>
      {status}
    </span>
  );
}

function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

function Section({ title, empty, children, count }) {
  return (
    <section className="rounded-lg bg-white p-5 shadow">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">
        {title} <span className="text-sm font-normal text-gray-500">({count})</span>
      </h2>
      {count === 0 ? <p className="text-sm text-gray-500">{empty}</p> : <ul className="divide-y">{children}</ul>}
    </section>
  );
}

function RequestItem({ request, otherLabel }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div>
        <Link to={`/materials/${request.material_id}`} className="font-medium text-emerald-700 hover:underline">
          {request.material_title}
        </Link>
        <p className="text-xs text-gray-500">
          {otherLabel}:{' '}
          <Link to={`/users/${request.other_user_id}`} className="text-emerald-700 hover:underline">
            {request.other_user_name}
          </Link>{' '}
          · {formatDate(request.created_at)}
        </p>
      </div>
      <Badge status={request.status} />
    </li>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', school: user?.school || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    api('/api/users/me/history')
      .then(setHistory)
      .catch((err) => setHistoryError(err.message));
  }, []);

  function startEditing() {
    setForm({ name: user.name, school: user.school || '' });
    setError('');
    setEditing(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await api('/api/users/me', { method: 'PUT', body: form });
      setUser(updated);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <section className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">My profile</h1>
          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Edit
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <label className="block">
              <span className="text-sm text-gray-700">Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-700">School</span>
              <input
                value={form.school}
                onChange={(e) => setForm({ ...form, school: e.target.value })}
                className={inputClass}
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-[auto,1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-gray-500">Name</dt>
            <dd className="text-gray-900">{user.name}</dd>
            <dt className="text-gray-500">Email</dt>
            <dd className="text-gray-900">{user.email}</dd>
            <dt className="text-gray-500">School</dt>
            <dd className="text-gray-900">{user.school || '—'}</dd>
            <dt className="text-gray-500">Member since</dt>
            <dd className="text-gray-900">{formatDate(user.created_at)}</dd>
          </dl>
        )}
      </section>

      <ChangePassword />

      {historyError && <p className="text-sm text-red-600">{historyError}</p>}
      {!history && !historyError && <p className="text-sm text-gray-500">Loading history…</p>}

      {history && (
        <>
          <Section title="My shared materials" count={history.materials.length} empty="You have not shared any material yet.">
            {history.materials.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <Link to={`/materials/${m.id}`} className="font-medium text-emerald-700 hover:underline">
                    {m.title}
                  </Link>
                  <p className="text-xs text-gray-500">
                    {m.category} · {m.mode} · {m.location} · {formatDate(m.created_at)}
                  </p>
                </div>
                <Badge status={m.status} />
              </li>
            ))}
          </Section>

          <Section title="Requests I made" count={history.requestsMade.length} empty="You have not requested any material yet.">
            {history.requestsMade.map((r) => (
              <RequestItem key={r.id} request={r} otherLabel="Owner" />
            ))}
          </Section>

          <Section title="Requests I received" count={history.requestsReceived.length} empty="Nobody has requested your materials yet.">
            {history.requestsReceived.map((r) => (
              <RequestItem key={r.id} request={r} otherLabel="Requested by" />
            ))}
          </Section>
        </>
      )}
    </div>
  );
}

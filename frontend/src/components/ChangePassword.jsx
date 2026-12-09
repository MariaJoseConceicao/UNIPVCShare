import { useState } from 'react';
import { api } from '../lib/api.js';

const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-emerald-500 focus:outline-none';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

// "Change password" card for the Profile page.
export default function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function openForm() {
    setForm(EMPTY);
    setError('');
    setSuccess('');
    setOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (form.newPassword.length < 6) return setError('New password must have at least 6 characters');
    if (form.newPassword !== form.confirm) return setError('New passwords do not match');

    setSaving(true);
    try {
      await api('/api/users/me/password', {
        method: 'PUT',
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setOpen(false);
      setSuccess('Password changed.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg bg-white p-5 shadow">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Password</h2>
        {!open && (
          <button
            type="button"
            onClick={openForm}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          >
            Change password
          </button>
        )}
      </div>
      {success && <p className="mt-2 text-sm text-green-700">{success}</p>}

      {open && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm text-gray-700">Current password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={update('currentPassword')}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">New password</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={form.newPassword}
              onChange={update('newPassword')}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Confirm new password</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={form.confirm}
              onChange={update('confirm')}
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
              {saving ? 'Saving…' : 'Save password'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

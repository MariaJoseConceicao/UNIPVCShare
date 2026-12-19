import { useState } from 'react';
import { api } from '../lib/api.js';

const inputClass =
  'input mt-1';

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
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Password</h2>
        {!open && (
          <button
            type="button"
            onClick={openForm}
            className="btn"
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
              className="btn btn-primary"
            >
              {saving ? 'Saving…' : 'Save password'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

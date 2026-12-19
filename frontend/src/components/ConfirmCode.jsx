import { useState } from 'react';

// Second step of the registration: type the 6-digit code sent by email.
// onConfirm(code) and onResend() return promises; when they fail, the message is shown here.
export default function ConfirmCode({ email, onConfirm, onResend, onBack }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(''); // '' | 'confirm' | 'resend'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(action, task) {
    setError('');
    setNotice('');
    setBusy(action);
    try {
      await task();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    run('confirm', () => onConfirm(code));
  }

  function handleResend() {
    run('resend', async () => {
      await onResend();
      setCode('');
      setNotice('New code sent. The old one no longer works.');
    });
  }

  return (
    <div className="mx-auto mt-12 max-w-sm card p-6">
      <h1 className="mb-2 text-2xl font-bold text-gray-900">Confirm your email</h1>
      <p className="mb-6 text-sm text-gray-600">
        We sent a 6-digit code to <strong className="break-words text-gray-900">{email}</strong>. It is valid for 15
        minutes. If you cannot find it, check your spam folder.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-sm text-gray-700">Code</span>
          <input
            required
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            title="6 digits"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="input mt-1 text-center text-xl tracking-widest"
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
        <button type="submit" disabled={Boolean(busy) || code.length !== 6} className="btn btn-primary w-full">
          {busy === 'confirm' ? 'Checking…' : 'Confirm'}
        </button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={onBack}
          className="text-gray-900 underline underline-offset-2 hover:text-gray-600"
        >
          Back
        </button>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={handleResend}
          className="text-gray-900 underline underline-offset-2 hover:text-gray-600"
        >
          {busy === 'resend' ? 'Sending…' : 'Send a new code'}
        </button>
      </div>
    </div>
  );
}

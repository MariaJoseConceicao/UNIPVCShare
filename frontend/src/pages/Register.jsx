import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import ConfirmCode from '../components/ConfirmCode.jsx';

// The backend checks this too; here it only gives a faster answer.
const IPVC_EMAIL_RE = /^[^\s@]+@ipvc\.pt$/i;

const inputClass =
  'input mt-1';

export default function Register() {
  const { register, confirmRegistration } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', school: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [codeSent, setCodeSent] = useState(false); // true = second step, waiting for the code

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Sends the form; the server answers by emailing a code.
  function requestCode() {
    const { confirm: _confirm, ...fields } = form;
    return register(fields);
  }

  async function confirmCode(code) {
    await confirmRegistration({ email: form.email, password: form.password, code });
    navigate('/', { replace: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!IPVC_EMAIL_RE.test(form.email.trim())) {
      return setError('Only IPVC emails (@ipvc.pt) can register');
    }
    if (form.password.length < 6) return setError('Password must have at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');

    setSubmitting(true);
    try {
      await requestCode();
      setCodeSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (codeSent) {
    return (
      <ConfirmCode
        email={form.email.trim().toLowerCase()}
        onConfirm={confirmCode}
        onResend={requestCode}
        onBack={() => setCodeSent(false)}
      />
    );
  }

  return (
    <div className="mx-auto mt-12 max-w-sm card p-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Create account</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-sm text-gray-700">Name</span>
          <input required value={form.name} onChange={update('name')} className={inputClass} />
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="name@ipvc.pt"
            value={form.email}
            onChange={update('email')}
            className={inputClass}
          />
          <span className="mt-1 block text-xs text-gray-500">Only IPVC emails (@ipvc.pt) are accepted.</span>
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">School (optional)</span>
          <input
            placeholder="e.g. ESTG"
            value={form.school}
            onChange={update('school')}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">Password</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-700">Confirm password</span>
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
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary w-full"
        >
          {submitting ? 'Sending code…' : 'Register'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="text-gray-900 underline underline-offset-2 hover:text-gray-600">
          Log in
        </Link>
      </p>
    </div>
  );
}

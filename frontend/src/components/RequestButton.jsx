import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

// "Request this material" button: creates a request for the material owner.
// Only appears for logged-in users who are not the owner and for available materials.
export default function RequestButton({ material, user, isOwner }) {
  const navigate = useNavigate();

  // Form state: optional message, error and sending status.
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // Without login or as the material owner: the button does not appear.
  // (For users who are not logged in, MaterialDetail already shows the Login link.)
  if (!user || isOwner) return null;

  // Reserved or closed material: show a notice instead of the button.
  if (material.status !== 'available') {
    return <p className="text-sm text-gray-500">This material is no longer available.</p>;
  }

  // Sends the request to the API and handles backend errors.
  async function handleRequest() {
    setError('');
    setSending(true);
    try {
       // Sends the request: api() already converts the object to JSON.
     
      await api('/api/requests', {
        method: 'POST',
        body: {
          material_id: material.id,
          note: note.trim() || null,
        },
      });
      // Request created: send the user to the requests page.
      navigate('/requests');
    } catch (err) {
      // 409 = already requested this material, 403 = owner, 400 = invalid data.
      setError(err.message || 'Could not send the request.');
      setSending(false);
    }
  }

  return (
    <div className="space-y-2">
      {/* Optional message to the owner (the database allows up to 500 characters) */}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Add a message for the owner (optional)"
        className="w-full rounded border border-gray-300 p-2 text-sm"
      />
      <button
        type="button"
        onClick={handleRequest}
        disabled={sending}
        className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {sending ? 'Sending…' : 'Request this material'}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
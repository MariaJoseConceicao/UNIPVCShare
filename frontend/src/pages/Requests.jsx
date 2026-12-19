import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Avatar from '../components/Avatar.jsx';
import './Requests.css';

// --- Status labels (the database stores them in English) ---
const STATUS_LABEL = {
  pending: 'Pendente',
  accepted: 'Aceite',
  declined: 'Recusado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

// --- Actions available for each role and status (must match the backend's TRANSITIONS) ---
// received = I own the material; sent = I made the request
const ACTIONS = {
  received: {
    pending: [
      { status: 'accepted', label: 'Aceitar' },
      { status: 'declined', label: 'Recusar', danger: true, confirm: 'Recusar este pedido?' },
    ],
    accepted: [{ status: 'completed', label: 'Marcar como concluído' }],
  },
  sent: {
    pending: [{ status: 'cancelled', label: 'Cancelar pedido', danger: true, confirm: 'Cancelar este pedido?' }],
    accepted: [{ status: 'cancelled', label: 'Cancelar pedido', danger: true, confirm: 'Cancelar este pedido?' }],
  },
};

// Format a request date (e.g., 11/12/2026).
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('pt-PT');
}

// --- Request card ---
function RequestCard({ request, kind, busy, onChangeStatus }) {
  const actions = ACTIONS[kind][request.status] || [];
  const isActive = request.status === 'pending' || request.status === 'accepted';

  return (
    <article className="req-card">
      {/* Top row: material and status */}
      <div className="req-card-top">
        <h3 className="req-material">{request.material_title}</h3>
        <span className={`req-badge req-badge-${request.status}`}>
          {STATUS_LABEL[request.status] || request.status}
        </span>
      </div>

      {/* The other person and when the request was made */}
      <div className="req-meta flex items-center gap-2">
        <Avatar name={request.other_user_name} url={request.other_user_avatar_url} className="h-8 w-8 text-sm" />
        <p>
          {kind === 'received' ? 'Requested by' : 'Request to'}{' '}
          <Link to={`/users/${request.other_user_id}`} className="font-bold hover:underline">
            {request.other_user_name}
          </Link>
          {' · '}
          {formatDate(request.created_at)}
        </p>
      </div>

      {/* Request note, if present */}
      {request.note && <p className="req-note">“{request.note}”</p>}

      {/* Action buttons + chat */}
      <div className="req-actions">
        {actions.map((a) => (
          <button
            key={a.status}
            className={`req-btn ${a.danger ? 'req-btn-danger' : 'req-btn-primary'}`}
            disabled={busy}
            onClick={() => onChangeStatus(request.id, a.status, a.confirm)}
          >
            {a.label}
          </button>
        ))}

        {/* The chat identifies you through the login token, so the link needs no additional data. */}
        <Link className="req-btn req-btn-outline" to={`/chat/${request.id}`}>
          {isActive ? 'Open chat' : 'View conversation'}
        </Link>
      </div>
    </article>
  );
}

// --- Page ---
export default function Requests() {
  const [data, setData] = useState({ received: [], sent: [] });
  const [tab, setTab] = useState('received');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  // --- Load requests (history) ---
  const load = useCallback(async () => {
    try {
      const history = await api('/api/users/me/history');
      setData({ received: history.requestsReceived, sent: history.requestsMade });
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // --- Change a request's status (PATCH) and reload the list ---
  async function changeStatus(id, status, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(id);
    try {
      await api(`/api/requests/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
    } catch (err) {
      setError(err.message); // e.g., "You cannot make this change"
    } finally {
      setBusyId(null);
    }
  }

  const list = data[tab];

  if (loading) return <div className="req-page"><p className="req-empty">A carregar...</p></div>;

  return (
    <div className="req-page">
      <h1 className="req-title">Pedidos</h1>

      {/* Tabs: received (I own the material) and sent (I made the request) */}
      <div className="req-tabs">
        <button className={`req-tab ${tab === 'received' ? 'active' : ''}`} onClick={() => setTab('received')}>
          Received ({data.received.length})
        </button>
        <button className={`req-tab ${tab === 'sent' ? 'active' : ''}`} onClick={() => setTab('sent')}>
          Sent ({data.sent.length})
        </button>
      </div>

      {error && <div className="req-error">{error}</div>}

      {/* Active tab's list */}
      {list.length === 0 ? (
        <p className="req-empty">
          {tab === 'received' ? 'Ainda não recebeste pedidos.' : 'Ainda não fizeste pedidos.'}
        </p>
      ) : (
        <div className="req-list">
          {list.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              kind={tab}
              busy={busyId === r.id}
              onChangeStatus={changeStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
}
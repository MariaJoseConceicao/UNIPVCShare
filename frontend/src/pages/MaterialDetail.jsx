import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import { categoryLabel, MODE_COLORS, modeLabel, STATUS_COLORS, statusLabel } from '../lib/materials.js';

import RequestButton from '../components/RequestButton.jsx';
import FavButton from '../components/FavButton.jsx';

function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

// Product page: /materials/:id
export default function MaterialDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Result of the last load, tagged with the id it belongs to.
  const [result, setResult] = useState({ id: null, material: null, error: null });
  const loading = result.id !== id;
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Loads the material whenever the route id changes.
  useEffect(() => {
    let cancelled = false;
    api(`/api/materials/${id}`)
      .then((material) => !cancelled && setResult({ id, material, error: null }))
      .catch((error) => !cancelled && setResult({ id, material: null, error }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Deletes the material (only the owner sees the button) and returns to Home.
  async function handleDelete() {
    if (!window.confirm('Delete this material? This cannot be undone.')) return;
    setDeleteError('');
    setDeleting(true);
    try {
      await api(`/api/materials/${id}`, { method: 'DELETE' });
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
    }
  }

  // Loading state.
  if (loading) return <p className="p-8 text-center text-gray-500">Loading…</p>;

  // Loading error: material does not exist or the API failed.
  if (result.error) {
    const notFound = result.error.status === 404 || result.error.status === 400;
    return (
      <div className="mx-auto mt-16 max-w-md p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">{notFound ? 'Material not found' : 'Could not load material'}</h1>
        <Link to="/" className="mt-4 inline-block text-gray-900 underline underline-offset-2 hover:text-gray-600">
          Back to Home
        </Link>
      </div>
    );
  }

  const material = result.material;
  const isOwner = user?.id === material.owner_id;

  return (
    <div className="mx-auto max-w-5xl p-4">
      <Link to="/" className="text-sm text-gray-900 underline underline-offset-2 hover:text-gray-600">
        ← Back to materials
      </Link>

      <div className="card mt-3 grid gap-6 overflow-hidden p-0 md:grid-cols-2">
        {/* Left column: material image (or notice if it has none) */}
        <div className="flex min-h-64 items-center justify-center bg-[var(--c-placeholder)]">
          {material.image_url ? (
            <img src={material.image_url} alt={material.title} className="max-h-[32rem] w-full object-contain" />
          ) : (
            <span className="text-gray-400">No image</span>
          )}
        </div>

        {/* Right column: information and actions */}
        <div className="flex flex-col gap-4 p-6">
          {/* Labels: mode, category and status */}
          <div className="flex flex-wrap gap-2">
            <span className={`pill ${MODE_COLORS[material.mode] || ''}`}>
              {modeLabel(material.mode)}
            </span>
            <span className="pill">
              {categoryLabel(material.category)}
            </span>
            <span
              className={`pill ${STATUS_COLORS[material.status] || ''}`}
            >
              {statusLabel(material.status)}
            </span>
          </div>

          {/* Title and description */}
          <h1 className="text-2xl font-bold text-gray-900">{material.title}</h1>

          {material.description ? (
            <p className="whitespace-pre-line text-gray-700">{material.description}</p>
          ) : (
            <p className="text-sm italic text-gray-400">No description.</p>
          )}

          {/* Location, owner and publication date */}
          <dl className="grid grid-cols-[auto,1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-gray-500">Location</dt>
            <dd className="text-gray-900">{material.location}</dd>
            <dt className="text-gray-500">Shared by</dt>
            <dd className="text-gray-900">
              <Link to={`/users/${material.owner_id}`} className="text-gray-900 underline underline-offset-2 hover:text-gray-600">
                {material.owner_name}
              </Link>
            </dd>
            <dt className="text-gray-500">Published</dt>
            <dd className="text-gray-900">{formatDate(material.created_at)}</dd>
          </dl>

          <div className="mt-auto space-y-2 border-t pt-4 empty:hidden">
            {/* Owner actions: edit and delete */}
            {isOwner && (
              <>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/materials/${material.id}/edit`}
                    className="btn btn-primary"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="btn btn-danger"
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
                {deleteError && <p className="text-sm text-red-600">{deleteError}</p>}
              </>
            )}

            {/* Not logged in: prompt to log in and request the material */}
            {!user && (
              <p className="text-sm text-gray-500">
                <Link
                  to="/login"
                  state={{ from: { pathname: `/materials/${material.id}` } }}
                  className="text-gray-900 underline underline-offset-2 hover:text-gray-600"
                >
                  Log in
                </Link>{' '}
                to request this material.
              </p>
            )}

             <FavButton materialId={material.id} ownerId={material.owner_id} variant="detail" />
            <RequestButton material={material} user={user} isOwner={isOwner} />
          </div>
        </div>
      </div>
    </div>
  );
}
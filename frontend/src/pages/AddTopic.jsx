import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import { CATEGORIES, LOCATIONS, MODES, STATUSES } from '../lib/materials.js';

const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-emerald-500 focus:outline-none';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // same limit as the backend
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const EMPTY = { title: '', description: '', category: '', mode: '', location: '', status: 'available' };

// Form to publish a material (/add) or to edit one of your own (/materials/:id/edit).
export default function AddTopic() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [currentImage, setCurrentImage] = useState(null); // image already saved (edit mode)
  const [removeImage, setRemoveImage] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit mode: load the material once, tagged with its id.
  const [loaded, setLoaded] = useState({ id: null, material: null, error: null });
  const loading = isEdit && loaded.id !== id;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api(`/api/materials/${id}`)
      .then((material) => {
        if (cancelled) return;
        setForm({
          title: material.title,
          description: material.description ?? '',
          category: material.category,
          mode: material.mode,
          location: material.location,
          status: material.status,
        });
        setCurrentImage(material.image_url);
        setLoaded({ id, material, error: null });
      })
      .catch((err) => !cancelled && setLoaded({ id, material: null, error: err }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function handleFile(e) {
    const chosen = e.target.files?.[0] ?? null;
    setError('');
    setFile(null);
    setPreview(null);
    if (!chosen) return;
    if (!IMAGE_TYPES.includes(chosen.type)) {
      e.target.value = '';
      return setError('The image must be a jpg, png, webp or gif file');
    }
    if (chosen.size > MAX_IMAGE_SIZE) {
      e.target.value = '';
      return setError('The image is too large (max 5 MB)');
    }
    setFile(chosen);
    setRemoveImage(false);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(chosen);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Title is required');
    if (!form.category || !form.mode || !form.location) {
      return setError('Choose a category, a mode and a location');
    }

    // multipart/form-data, because it may carry the image file.
    const body = new FormData();
    body.append('title', form.title.trim());
    body.append('description', form.description.trim());
    body.append('category', form.category);
    body.append('mode', form.mode);
    body.append('location', form.location);
    if (isEdit) body.append('status', form.status);
    if (file) body.append('image', file);
    else if (isEdit && removeImage) body.append('removeImage', 'true');

    setSaving(true);
    try {
      const material = await api(isEdit ? `/api/materials/${id}` : '/api/materials', {
        method: isEdit ? 'PUT' : 'POST',
        body,
      });
      navigate(`/materials/${material.id}`, { replace: isEdit });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <p className="p-8 text-center text-gray-500">Loading…</p>;

  if (isEdit && (loaded.error || loaded.material?.owner_id !== user?.id)) {
    return (
      <div className="mx-auto mt-16 max-w-md p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800">
          {loaded.error?.status === 404 ? 'Material not found' : loaded.error ? 'Could not load material' : 'You can only edit your own materials'}
        </h1>
        <Link to="/" className="mt-4 inline-block text-emerald-700 hover:underline">
          Back to Home
        </Link>
      </div>
    );
  }

  const shownImage = preview || (!removeImage && currentImage);

  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="rounded-lg bg-white p-6 shadow">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">{isEdit ? 'Edit material' : 'Add material'}</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-sm text-gray-700">Title</span>
            <input
              required
              maxLength={120}
              value={form.title}
              onChange={update('title')}
              placeholder="e.g. Calculus I textbook"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="text-sm text-gray-700">Description (optional)</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={update('description')}
              placeholder="Condition, edition, course it is for…"
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-sm text-gray-700">Category</span>
              <select required value={form.category} onChange={update('category')} className={inputClass}>
                <option value="">Choose…</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-gray-700">Mode</span>
              <select required value={form.mode} onChange={update('mode')} className={inputClass}>
                <option value="">Choose…</option>
                {MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-gray-700">Location</span>
              <select required value={form.location} onChange={update('location')} className={inputClass}>
                <option value="">Choose…</option>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {isEdit && (
            <label className="block sm:w-1/3">
              <span className="text-sm text-gray-700">Status</span>
              <select value={form.status} onChange={update('status')} className={inputClass}>
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div>
            <span className="text-sm text-gray-700">Image (optional, max 5 MB)</span>
            {shownImage && (
              <img src={shownImage} alt="Preview" className="mt-2 max-h-60 rounded border object-contain" />
            )}
            <input
              type="file"
              accept={IMAGE_TYPES.join(',')}
              onChange={handleFile}
              className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
            />
            {isEdit && currentImage && !file && (
              <label className="mt-2 flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                Remove current image
              </label>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Publish'}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

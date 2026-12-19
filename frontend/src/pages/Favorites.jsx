import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useFavorites } from '../context/useFavorites.js';
import MaterialCard from '../components/MaterialCard.jsx';

// /favorites page: shows all materials you marked with the heart.
export default function Favorites() {
  const { isFavorite, loaded } = useFavorites();

  // List returned by the API, with loading and error state.
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // --- Fetch favourites when the page opens ---
  useEffect(() => {
    let cancelled = false;
    api('/api/favorites')
      .then((list) => !cancelled && setItems(list))
      .catch((err) => !cancelled && setError(err.message || 'Could not load favourites.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // If you remove the heart here, the card disappears immediately (without reloading).
  const visible = loaded ? items.filter((m) => isFavorite(m.id)) : items;

  if (loading) return <p className="p-8 text-center text-gray-500">Loading…</p>;
  if (error) return <p className="p-8 text-center text-red-600">{error}</p>;

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">My favourites</h1>

      {/* No favourites: invite the user to explore materials */}
      {visible.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-600">You haven&apos;t saved any materials yet.</p>
          <Link to="/" className="mt-3 inline-block text-gray-900 underline underline-offset-2 hover:text-gray-600">
            Browse materials
          </Link>
        </div>
      ) : (
        // Card grid (the same as Home, with the heart used to remove favourites)
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MaterialCard from '../components/MaterialCard.jsx';
import { useAuth } from '../context/useAuth.js';
import { api } from '../lib/api.js';
import { CATEGORIES, LOCATIONS, MODES } from '../lib/materials.js';

const FILTERS = ['search', 'location', 'category', 'mode'];

const selectClass =
  'rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';

// Home: list of materials with search and filters.
// The filters live in the address (e.g. /?mode=lend&location=Ponte+de+Lima),
// so the browser's back button and shared links keep them.
export default function Home() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchText, setSearchText] = useState(searchParams.get('search') ?? '');

  // Only the filters the API knows, in a fixed order, so the same filters give the same key.
  const query = new URLSearchParams();
  for (const name of FILTERS) {
    const value = searchParams.get(name);
    if (value) query.set(name, value);
  }
  const queryKey = query.toString();

  // Result of the last load, tagged with the query it belongs to.
  const [result, setResult] = useState({ key: null, materials: [], error: '' });
  const loading = result.key !== queryKey;

  useEffect(() => {
    let cancelled = false;
    api(`/api/materials${queryKey ? `?${queryKey}` : ''}`)
      .then((materials) => !cancelled && setResult({ key: queryKey, materials, error: '' }))
      .catch((err) => !cancelled && setResult({ key: queryKey, materials: [], error: err.message }));
    return () => {
      cancelled = true;
    };
  }, [queryKey]);

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  }

  function handleSearch(e) {
    e.preventDefault();
    setFilter('search', searchText.trim());
  }

  function clearFilters() {
    setSearchText('');
    setSearchParams({});
  }

  const hasFilters = queryKey !== '';

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Shared materials</h1>
          <p className="text-sm text-gray-500">Books, notes, calculators and more from IPVC students.</p>
        </div>
        {isAuthenticated && (
          <Link
            to="/add"
            className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            + Add material
          </Link>
        )}
      </div>

      <section className="space-y-3 rounded-lg bg-white p-4 shadow">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by title or description…"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Location"
            value={searchParams.get('location') ?? ''}
            onChange={(e) => setFilter('location', e.target.value)}
            className={selectClass}
          >
            <option value="">All locations</option>
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            aria-label="Category"
            value={searchParams.get('category') ?? ''}
            onChange={(e) => setFilter('category', e.target.value)}
            className={selectClass}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Mode"
            value={searchParams.get('mode') ?? ''}
            onChange={(e) => setFilter('mode', e.target.value)}
            className={selectClass}
          >
            <option value="">All modes</option>
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="text-sm text-emerald-700 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </section>

      {loading ? (
        <p className="p-8 text-center text-gray-500">Loading…</p>
      ) : result.error ? (
        <p className="p-8 text-center text-red-600">{result.error}</p>
      ) : result.materials.length === 0 ? (
        <p className="p-8 text-center text-gray-500">
          {hasFilters ? 'No materials match these filters.' : 'No materials have been shared yet.'}
        </p>
      ) : (
        <>
          <p className="text-sm text-gray-500">
            {result.materials.length} material{result.materials.length === 1 ? '' : 's'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.materials.map((m) => (
              <MaterialCard key={m.id} material={m} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

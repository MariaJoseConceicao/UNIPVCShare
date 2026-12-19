import { useAuth } from '../context/useAuth.js';
import { useFavorites } from '../context/useFavorites.js';

// Favourite button (heart).
// variant="card"   -> circle in the corner of the Home card image
// variant="detail" -> button with text on the material page
// Only appears for logged-in users who do not own the material.
export default function FavButton({ materialId, ownerId, variant = 'card' }) {
  const { user } = useAuth();
  const { isFavorite, toggle } = useFavorites();

  // Without login, or if it is your material: do not show it.
  if (!user || user.id === ownerId) return null;

  const active = isFavorite(materialId);

  // The entire card is a link, so clicking the heart must not open the material.
  function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    toggle(materialId);
  }

  // Heart icon: filled when the material is a favourite.
  const heart = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className={`h-5 w-5 ${active ? 'fill-red-500 stroke-red-500' : 'fill-none stroke-current'}`}
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.3 6.3a4.5 4.5 0 016.4 0L12 7.6l1.3-1.3a4.5 4.5 0 116.4 6.4L12 20.4l-7.7-7.7a4.5 4.5 0 010-6.4z"
      />
    </svg>
  );

  // Material-page version: button with text.
  if (variant === 'detail') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={active}
        className="flex items-center gap-2 rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        {heart}
        {active ? 'Saved' : 'Save to favourites'}
      </button>
    );
  }

  // Card version: white circle in the upper-right corner of the image.
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? 'Remove from favourites' : 'Add to favourites'}
      className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white"
    >
      {heart}
    </button>
  );
}
import { Link } from 'react-router-dom';
import { categoryLabel, MODE_COLORS, modeLabel, STATUS_COLORS, statusLabel } from '../lib/materials.js';

import FavButton from './FavButton.jsx';

// Card used in the Home grid. The whole card opens the product page.
export default function MaterialCard({ material }) {
  return (
    <Link
      to={`/materials/${material.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-gray-900"
    >
      {/* Every image box is 4:3. The image is absolute so a tall photo cannot stretch the box;
          object-cover fills it and crops what does not fit. */}
      <div className="relative aspect-[4/3] bg-[var(--c-placeholder)]">
        {material.image_url ? (
          <img
            src={material.image_url}
            alt={material.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">No image</div>
        )}
        {material.status !== 'available' && (
          <span
            className={`absolute left-2 top-2 pill ${STATUS_COLORS[material.status] || ''}`}
          >
            {statusLabel(material.status)}
          </span>
        )}

  
        <FavButton materialId={material.id} ownerId={material.owner_id} variant="card" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1">
          <span className={`pill ${MODE_COLORS[material.mode] || ''}`}>
            {modeLabel(material.mode)}
          </span>
          <span className="pill">
            {categoryLabel(material.category)}
          </span>
        </div>
        <h3 className="line-clamp-2 font-semibold text-gray-900 group-hover:underline">{material.title}</h3>
        <p className="mt-auto text-xs text-gray-500">
          {material.location} · {material.owner_name}
        </p>
      </div>
    </Link>
  );
}
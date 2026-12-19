import { Link } from 'react-router-dom';
import { categoryLabel, MODE_COLORS, modeLabel, STATUS_COLORS, statusLabel } from '../lib/materials.js';

import FavButton from './FavButton.jsx';

// Card used in the Home grid. The whole card opens the product page.
export default function MaterialCard({ material }) {
  return (
    <Link
      to={`/materials/${material.id}`}
      className="group flex flex-col overflow-hidden rounded-lg bg-white shadow transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-gray-100">
        {material.image_url ? (
          <img
            src={material.image_url}
            alt={material.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">No image</div>
        )}
        {material.status !== 'available' && (
          <span
            className={`absolute left-2 top-2 rounded px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[material.status] || 'bg-gray-100'}`}
          >
            {statusLabel(material.status)}
          </span>
        )}

  
        <FavButton materialId={material.id} ownerId={material.owner_id} variant="card" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1">
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${MODE_COLORS[material.mode] || 'bg-gray-100'}`}>
            {modeLabel(material.mode)}
          </span>
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
            {categoryLabel(material.category)}
          </span>
        </div>
        <h3 className="line-clamp-2 font-semibold text-gray-800 group-hover:text-emerald-700">{material.title}</h3>
        <p className="mt-auto text-xs text-gray-500">
          {material.location} · {material.owner_name}
        </p>
      </div>
    </Link>
  );
}
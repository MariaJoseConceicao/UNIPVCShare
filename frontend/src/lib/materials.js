// Values accepted by the materials API (same lists as backend/src/routes/materials.routes.js),
// with the text shown to the user.

export const CATEGORIES = [
  { value: 'book', label: 'Book' },
  { value: 'notes', label: 'Notes' },
  { value: 'calculator', label: 'Calculator' },
  { value: 'other', label: 'Other' },
];

export const MODES = [
  { value: 'give', label: 'Give away' },
  { value: 'lend', label: 'Lend' },
  { value: 'swap', label: 'Swap' },
];

export const LOCATIONS = ['Viana do Castelo', 'Ponte de Lima', 'Melgaço', 'Arcos de Valdevez'];

export const STATUSES = [
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'closed', label: 'Closed' },
];

export const STATUS_COLORS = {
  available: 'bg-green-100 text-green-800',
  reserved: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-gray-200 text-gray-700',
};

export const MODE_COLORS = {
  give: 'bg-emerald-100 text-emerald-800',
  lend: 'bg-sky-100 text-sky-800',
  swap: 'bg-violet-100 text-violet-800',
};

function labelOf(list, value) {
  return list.find((item) => item.value === value)?.label ?? value;
}

export const categoryLabel = (value) => labelOf(CATEGORIES, value);
export const modeLabel = (value) => labelOf(MODES, value);
export const statusLabel = (value) => labelOf(STATUSES, value);

const CATALOG_TONES: ReadonlyArray<readonly [string, string]> = [
  ['#FFEDE3', '#B4552A'],
  ['#E6F1FF', '#2F5FD0'],
  ['#EFEAFF', '#6B4FC8'],
  ['#E6F7EF', '#1E7A52'],
  ['#FFF4DC', '#96600F'],
];

const MUTED_TONE: readonly [string, string] = ['#EEF0F4', '#5F6B7A'];

export function getCatalogTone(name: string, active: boolean): readonly [string, string] {
  if (!active) return MUTED_TONE;
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return CATALOG_TONES[hash % CATALOG_TONES.length];
}

export function getCatalogInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

export function formatMoney(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$ 0,00';
  return `$ ${num.toFixed(2).replace('.', ',')}`;
}

export function pluralize(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatCatalogDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function detectSpeciesIconKind(name: string): 'dog' | 'cat' | 'bird' | 'paw' {
  const normalized = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/(canino|perro|dog)/.test(normalized)) return 'dog';
  if (/(felino|gato|cat)/.test(normalized)) return 'cat';
  if (/(ave|pajaro|loro|bird)/.test(normalized)) return 'bird';
  return 'paw';
}

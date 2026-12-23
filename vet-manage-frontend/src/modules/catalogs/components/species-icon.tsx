import { detectSpeciesIconKind } from '../catalog-tone';

export function SpeciesIcon({ name, size = 18 }: { name: string; size?: number }) {
  const kind = detectSpeciesIconKind(name);

  if (kind === 'dog') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9.5 5.5 6.8 3.6 3.6 5.2l.9 5.3 2.2.8" />
        <path d="M14.5 5.5l2.7-1.9 3.2 1.6-.9 5.3-2.2.8" />
        <path d="M6.8 11.2c0 5 2.2 8.6 5.2 8.6s5.2-3.6 5.2-8.6c0-3.2-2.3-5.9-5.2-5.9s-5.2 2.7-5.2 5.9z" />
        <path d="M10.6 15.6h2.8M12 15.6v1.4" />
      </svg>
    );
  }

  if (kind === 'cat') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 4.5l3.6 3.8h6.8L19 4.5v7.8c0 4.4-3.1 7.8-7 7.8s-7-3.4-7-7.8z" />
        <path d="M9.5 12.6h.01M14.5 12.6h.01M11 15.4h2" />
      </svg>
    );
  }

  if (kind === 'bird') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 6.5a3.5 3.5 0 0 0-6.8 1.2L4 18.5h7.5A6.5 6.5 0 0 0 18 12V9.5l2.5-1-2.8-1.6A3.5 3.5 0 0 0 15 6.5z" />
        <path d="M14.8 8.6h.01M10 18.5l-1 2.5M13.5 18.2l-.5 2.8" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="6" cy="10" r="2" />
      <circle cx="10" cy="6" r="2" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="18" cy="10" r="2" />
      <path d="M12 12c-3 0-5.5 3.5-5.5 6 0 1.5 1 2.5 2.5 2.5 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.5 0 2.5-1 2.5-2.5 0-2.5-2.5-6-5.5-6z" />
    </svg>
  );
}

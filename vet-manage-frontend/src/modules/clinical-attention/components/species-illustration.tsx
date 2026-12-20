type Props = {
  speciesName?: string;
  size?: number;
};

// Ilustración SVG inline por especie — copia exacta del prototipo aprobado.
export function SpeciesIllustration({ speciesName = '', size = 62 }: Props) {
  const normalized = speciesName.trim().toLowerCase();

  if (normalized.includes('felin') || normalized.includes('gat') || normalized.includes('cat')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 30 18 14l12 9" fill="#D9946A" />
        <path d="M48 30 46 14l-12 9" fill="#D9946A" />
        <ellipse cx="32" cy="36" rx="18" ry="16" fill="#F2BE96" />
        <ellipse cx="32" cy="43" rx="9.5" ry="7" fill="#FCE6D4" />
        <circle cx="25" cy="33" r="2.6" fill="#2A2018" />
        <circle cx="39" cy="33" r="2.6" fill="#2A2018" />
        <circle cx="25.8" cy="32.2" r=".8" fill="#fff" />
        <circle cx="39.8" cy="32.2" r=".8" fill="#fff" />
        <path d="M29.2 38.5h5.6L32 41.5z" fill="#D17478" />
        <path d="M13 38h8M13 42h8M43 38h8M43 42h8" stroke="#9C7A63" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (normalized.includes('canin') || normalized.includes('perr') || normalized.includes('dog') || !normalized) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="14" cy="30" rx="9" ry="16" fill="#C7883F" transform="rotate(18 14 30)" />
        <ellipse cx="50" cy="30" rx="9" ry="16" fill="#C7883F" transform="rotate(-18 50 30)" />
        <ellipse cx="32" cy="32" rx="19" ry="20" fill="#E9B76A" />
        <ellipse cx="32" cy="43" rx="11" ry="8.5" fill="#F6DDB0" />
        <circle cx="25" cy="30" r="2.6" fill="#2A2018" />
        <circle cx="39" cy="30" r="2.6" fill="#2A2018" />
        <circle cx="25.8" cy="29.2" r=".8" fill="#fff" />
        <circle cx="39.8" cy="29.2" r=".8" fill="#fff" />
        <ellipse cx="32" cy="39" rx="4.2" ry="3.1" fill="#2A2018" />
        <path d="M32 42v3.2M28.5 46c2 1.6 5 1.6 7 0" stroke="#2A2018" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="20" cy="27" r="4.8" fill="#3D6CE9" />
      <circle cx="28" cy="19" r="4.8" fill="#3D6CE9" />
      <circle cx="36" cy="19" r="4.8" fill="#3D6CE9" />
      <circle cx="44" cy="27" r="4.8" fill="#3D6CE9" />
      <path d="M32 30c-7 0-12.5 7.2-12.5 12.6 0 3.8 3 6.4 6.6 6.4 2.3 0 3.9-.9 5.9-.9s3.6.9 5.9.9c3.6 0 6.6-2.6 6.6-6.4C44.5 37.2 39 30 32 30Z" fill="#3D6CE9" />
    </svg>
  );
}

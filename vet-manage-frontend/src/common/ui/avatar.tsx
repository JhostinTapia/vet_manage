const PALETTES = ['peach', 'sky', 'lavender', 'mint', 'honey'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getPalette(name: string): (typeof PALETTES)[number] {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length];
}

type AvatarProps = {
  name: string;
  size?: 'md' | 'lg';
  muted?: boolean;
};

export function Avatar({ name, size = 'md', muted = false }: AvatarProps) {
  const tone = muted ? 'muted' : getPalette(name);
  return (
    <span className={`vm-avatar vm-avatar--${size} vm-avatar--${tone}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}

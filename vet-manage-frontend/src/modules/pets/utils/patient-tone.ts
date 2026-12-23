const AVATAR_TONES = ['peach', 'sky', 'lavender', 'mint', 'honey'] as const;

export type PetAvatarTone = (typeof AVATAR_TONES)[number];

export function getPetTone(name: string): PetAvatarTone {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

// Calcula la edad legible a partir de una fecha en formato DD-MM-YYYY o YYYY-MM-DD.
export function parseBirthDate(value: string): Date | null {
  const trimmed = value.trim();
  const dmy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return date;
    }
    return null;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return date;
    }
  }
  return null;
}

export function formatPatientAge(birthDate: string, now: Date = new Date()): string {
  const birth = parseBirthDate(birthDate);
  if (!birth) return '—';

  const nowYear = now.getUTCFullYear();
  const nowMonth = now.getUTCMonth();
  const nowDay = now.getUTCDate();

  let months = (nowYear - birth.getUTCFullYear()) * 12 + (nowMonth - birth.getUTCMonth());
  if (nowDay < birth.getUTCDate()) months -= 1;

  if (months < 0) return '—';
  if (months === 0) return '< 1 mes';
  if (months < 12) return months === 1 ? '1 mes' : `${months} meses`;

  const years = Math.floor(months / 12);
  return years === 1 ? '1 año' : `${years} años`;
}

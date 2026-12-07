/**
 * Convierte una marca de tiempo ISO en un tiempo relativo en español
 * (ej. "hace 2 horas", "hace 3 días", "hace 1 mes").
 */
export function relativeTimeAgo(isoString: string): string {
  const now = new Date();
  const then = new Date(isoString);
  const totalSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (totalSeconds < 60) {
    return "ahora";
  }

  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "always" });

  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) {
    return rtf.format(-minutes, "minute");
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return rtf.format(-hours, "hour");
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return rtf.format(-days, "day");
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return rtf.format(-months, "month");
  }

  const years = Math.floor(days / 365);
  return rtf.format(-years, "year");
}

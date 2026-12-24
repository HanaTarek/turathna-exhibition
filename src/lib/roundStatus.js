/** The one rule for a round's year: "Round year" from the Studio, otherwise the year of the first day. */
export const roundYearOf = (roundYear, startDate) => Number(roundYear) || Number(startDate?.slice(0, 4)) || null;

/** Where the round stands today, by the calendar in Cairo. Dates are "YYYY-MM-DD"; null = nothing to say. */
export function roundStatus(start, end, now = new Date(), roundYear) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(start) || !iso.test(end) || end < start) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const year = roundYearOf(roundYear, start);
  // the round after an ended one: the following year, or this year if more time has gone by
  if (today > end) return { phase: "past", year, next: Math.max(year + 1, Number(today.slice(0, 4))) };
  if (today >= start) return { phase: "live", year };
  return { phase: "soon", year, days: Math.round((Date.parse(start) - Date.parse(today)) / 86400000) };
}

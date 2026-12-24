import { roundYearOf } from "../roundStatus";

/** Workshops saved before rounds existed have none ticked: they belong to this one. */
const FIRST_ROUND = 2026;
const roundsOf = (s) => (s.rounds?.length ? s.rounds : [FIRST_ROUND]);

/**
 * ONE round is on show across the whole site: the announced one once any workshop is ticked for it,
 * until then the latest earlier one. Later rounds stay hidden until their dates are published.
 */
export function pickRound(startups, startDate, roundYear) {
  const announced = roundYearOf(roundYear, startDate) || FIRST_ROUND;
  const visible = startups.filter((s) => s.inExhibition !== false);
  const filled = visible.flatMap(roundsOf).filter((y) => y <= announced);
  const year = filled.length ? Math.max(...filled) : announced;
  const shown = new Set(visible.filter((s) => roundsOf(s).includes(year)).map((s) => s._id));
  return { year, hidden: startups.filter((s) => !shown.has(s._id)).map((s) => s._id) };
}

/**
 * Seasonal switch for the Day-0 welcome email.
 *
 * Returns the active seasonal theme for a date, or null so callers fall back
 * to the default (evergreen) welcome template. Add new seasons to SEASONS in
 * chronological order; the first matching window wins.
 */

export const SEASONS = [
  {
    id: 'christmas',
    // Inclusive month/day window: Nov 20 -> Dec 26 (UTC).
    start: { month: 11, day: 20 },
    end: { month: 12, day: 26 },
  },
]

function inWindow(date, { start, end }) {
  const md = (date.getUTCMonth() + 1) * 100 + date.getUTCDate()
  const s = start.month * 100 + start.day
  const e = end.month * 100 + end.day
  return s <= e ? md >= s && md <= e : md >= s || md <= e
}

/** @param {Date} [now] */
export function getActiveSeason(now = new Date()) {
  const match = SEASONS.find((season) => inWindow(now, season))
  return match ? match.id : null
}

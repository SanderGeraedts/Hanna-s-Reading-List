/**
 * The Dutch clock for tests, on a machine in any time zone (CI runs in UTC): the app's sun is always the
 * Dutch one (daylight.ts), so a test that says "half past four" has to mean half past four in Utrecht.
 */

/** 01:00 world time on the last Sunday of a month, when the clock changes. */
const lastSunday = (year: number, month: number) => {
  const end = new Date(Date.UTC(year, month, 0, 1))
  return end.getTime() - end.getUTCDay() * 86_400_000
}
/** hours the Dutch clock is ahead of world time */
const ahead = (t: number) => {
  const year = new Date(t).getUTCFullYear()
  return t >= lastSunday(year, 3) && t < lastSunday(year, 10) ? 2 : 1
}

/** The moment the Dutch clock says this; `month` from 1, minutes may run on past the hour. */
export function dutch(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  return new Date(wall - ahead(wall - 3_600_000) * 3_600_000)
}

/** What the Dutch clock says at a moment, in hours. */
export const dutchHour = (d: Date): number => ((d.getTime() / 3_600_000 + ahead(d.getTime())) % 24 + 24) % 24

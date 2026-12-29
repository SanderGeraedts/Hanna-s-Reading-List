/**
 * When it is dark in the Netherlands (T-0275, Hanna 28 December 2026: candlelight starts when it
 * gets dark, so it follows the season). Worked out from the moment alone with the usual short sun
 * formula, good to a few minutes: no location is asked for and nothing is looked up. It counts in
 * world time, so summer time, midnight and the device's own time zone need no special case.
 */

/** The middle of the country. */
const LAT = 52.1
const LON = 5.2
/** Sunrise and sunset: the sun's upper edge on the horizon. */
const HORIZON = -0.833

/** How far the earth leans over. */
const TILT = 23.439

const RAD = Math.PI / 180
const sin = (deg: number) => Math.sin(deg * RAD)
const cos = (deg: number) => Math.cos(deg * RAD)

/** How high the sun stands at this moment, in degrees; below the horizon it is negative. */
export function sunHeight(now: Date): number {
  // days since noon on 1 January 2000, world time
  const d = (now.getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000
  const anomaly = 357.529 + 0.98560028 * d
  const longitude = 280.459 + 0.98564736 * d + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly)
  const declination = Math.asin(sin(TILT) * sin(longitude)) / RAD
  const ascension = Math.atan2(cos(TILT) * sin(longitude), cos(longitude)) / RAD
  const hour = 280.46062 + 360.98564737 * d + LON - ascension
  return Math.asin(sin(LAT) * sin(declination) + cos(LAT) * cos(declination) * cos(hour)) / RAD
}

/** From sunset to sunrise: about 16:30 to 8:50 in late December, about 22:05 to 5:20 in late June. */
export const isDark = (now: Date): boolean => sunHeight(now) < HORIZON

/**
 * `isDark` for this moment as an expression for the script in <head> (firstLook.ts), which runs before
 * any of the app has loaded: the same formula, written short. Text and not the function itself, because
 * a build renames what a function leans on; daylight.test.ts compares the two over a whole year.
 */
export const IS_DARK_NOW =
  `(function(M){var r=M.PI/180,s=M.sin,c=M.cos,d=(Date.now()-${Date.UTC(2000, 0, 1, 12)})/864e5,a=(357.529+.98560028*d)*r,` +
  `l=(280.459+.98564736*d+1.915*s(a)+.02*s(2*a))*r,t=${TILT}*r,p=${LAT}*r,z=s(t)*s(l);` +
  `return s(p)*z+c(p)*M.sqrt(1-z*z)*c((280.46062+360.98564737*d+${LON})*r-M.atan2(c(t)*s(l),c(l)))<s(${HORIZON}*r)})(Math)`

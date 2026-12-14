import { addDaysIso } from './ical'
import { addBigFish, addDoubles, addLegDarts, addNineDarter, cleanPredict, matchAt, newBracket, playersOf, setName, setNickname, setPeople, setPick, setResult, setStat } from './predict'
import type { Bracket, Predict } from './predict'
import { ET, PC, addEvents, isBye, setRace } from './tour'
import type { SeriesCode, Tour, TourEvent } from './tour'

/**
 * `?bracket=demo-et`, `?bracket=demo-pc`, `?bracket=demo-tour` on the dev server only (T-0218): made-up
 * European Tour and Players Championship seasons on this browser, seeded so they are the same every
 * time. demo-et: European Tour event 5 running (picks and stats), PC 17 and 18 starting tomorrow
 * ("Also on"); demo-pc: PC 17 today and 18 tomorrow, 17 half played; demo-tour: between events, so the
 * darts page shows the two year-view links. Never real data.
 */

const NAMES = [
  'Luke Humphries', 'Luke Littler', 'Michael van Gerwen', 'Gerwyn Price', 'Rob Cross', 'Stephen Bunting', 'Jonny Clayton', 'Danny Noppert',
  'Michael Smith', 'Peter Wright', 'Gary Anderson', 'Dave Chisnall', 'Damon Heta', 'Josh Rock', 'Ross Smith', 'Chris Dobey',
  'Gian van Veen', 'Martin Schindler', 'Ryan Searle', 'James Wade', 'Mike De Decker', 'Dimitri Van den Bergh', 'Nathan Aspinall', 'Joe Cullen',
  'Ritchie Edhouse', 'Ryan Joyce', 'Daryl Gurney', 'Krzysztof Ratajski', 'Jermaine Wattimena', 'Andrew Gilding', 'Ricky Evans', 'Dirk van Duijvenbode',
]
const nameAt = (i: number) => NAMES[i] ?? `Player ${i + 1}`
const seeded = (n: number, mod: number) => ((n * 2654435761) >>> 0) % mod
const ET_NAMES = ['Belgian Open', 'European Darts Trophy', 'German Darts Grand Prix', 'Austrian Open', 'Baltic Sea Open', 'Dutch Darts Championship', 'European Darts Open', 'Czech Open', 'Swiss Darts Trophy', 'Hungarian Open', 'Flanders Open', 'Darts Grand Prix', 'Hessen Open']

type Mode = 'et' | 'pc' | 'tour'

/** a played event's short line, made up but steady */
const playedLine = (code: SeriesCode, n: number, start: string, end: string, name: string): TourEvent => ({
  n,
  name,
  start,
  end,
  winner: nameAt(seeded(n * 7 + (code === ET ? 1 : 2), 6)),
  runnerUp: nameAt(6 + seeded(n * 11, 10)),
  score: code === ET ? [8, seeded(n, 8)] : [8, seeded(n, 8)],
  hc: [120 + seeded(n * 13, 51), nameAt(seeded(n * 17, 32))],
  t: (code === ET ? 30 : 60) + seeded(n * 19, 40),
  avg: [990 + seeded(n * 23, 120), nameAt(seeded(n * 29, 16))],
  ...(n % 6 === 3 && { nine: [nameAt(seeded(n * 31, 16))] }),
})

/** stats for a played match, like the Worlds demo's, in legs */
function withStats(b: Bracket, m: number, legsToWin: number): Bracket {
  const w = playersOf(b, m)[0] === b.res[m] ? 0 : 1
  for (const side of [0, 1] as const) {
    const avg = 850 + seeded(m * 5 + side, 260)
    const won = side === w
    const legs = won ? legsToWin : seeded(m * 7 + side, legsToWin)
    const darts = 15 * (legsToWin + legs) + seeded(m * 19 + side, 30)
    b = setStat(b, m, 'avg', side, avg)
    b = setStat(b, m, 't', side, seeded(m * 3 + side + 1, 6))
    b = setStat(b, m, 'f', side, seeded(m * 11 + side, 9) === 0 ? 1 : 0)
    b = setStat(b, m, 'ch', side, legs)
    b = setStat(b, m, 'co', side, 250 + seeded(m * 17 + side, 450))
    b = setStat(b, m, 'd', side, darts)
    b = setStat(b, m, 'pt', side, Math.round((avg * darts) / 30))
    b = setStat(b, m, 'tr', side, legs + 2 + seeded(m * 23 + side, 7))
    b = setStat(b, m, 'q', side, 11 + seeded(m * 29 + side, 8))
    b = setStat(b, m, 'hc', side, 40 + seeded(m * 37 + side, 131))
    b = setStat(b, m, 'f9d', side, 9 * (legsToWin + 2))
    b = setStat(b, m, 'f9', side, Math.round(((avg + 40) * 9 * (legsToWin + 2)) / 30))
  }
  // every fourth match a comeback in legs (from 1-4 down)
  if (m % 4 === 1) b = setStat(setStat(b, m, 'cbl', w as 0 | 1, 1), m, 'cbl', (1 - w) as 0 | 1, 4)
  return b
}

/** European Tour event 5: round 1 played, the last 32 half played, picks for Hanna and Sander. */
function etBracket(start: string, end: string, today: string): Bracket {
  let b = newBracket(ET, start, { end })
  for (let k = 0; k < 16; k++) b = setName(setName(setName(b, 4 * k, nameAt(k)), 4 * k + 2, nameAt(16 + 2 * k)), 4 * k + 3, nameAt(17 + 2 * k))
  b = { ...setPeople(b, ['Sander']), go: 1 }
  const play = (r: number, upTo: number) => {
    const count = 64 / 2 ** (r + 1)
    let done = 0
    for (let i = 0; i < count; i++) {
      const m = matchAt(64, r, i)
      if (isBye(b, m)) continue
      const [a, c] = playersOf(b, m)
      if (a < 0 || c < 0) continue
      for (let who = 0; who < 2; who++) b = setPick(b, who, m, seeded(m * 7 + who, 3) ? a : c)
      if (done++ < upTo) b = withStats(setResult(b, m, seeded(m * 13, 3) ? a : c, today), m, r === 0 ? 6 : 6)
    }
  }
  play(0, 16)
  play(1, 8)
  for (const [r, c] of [[0, [0, 0, 2, 3, 1, 2, 0, 5, 1, 3, 0, 4, 0, 2, 1, 6, 0, 3, 1, 9, 1]], [1, [0, 0, 1, 2, 0, 1, 0, 3, 0, 2, 0, 2, 0, 1, 0, 4, 0, 2, 0, 5, 1]]] as const) b = addDoubles(b, r, c, r === 0 ? 16 : 8)
  b = addLegDarts(addLegDarts(b, 0, [0, 0, 3, 8, 14, 18, 15, 10, 7, 4, 2, 1]), 1, [0, 1, 2, 5, 8, 9, 7, 5, 3, 1])
  const [x, y] = playersOf(b, matchAt(64, 1, 2))
  if (b.res[matchAt(64, 1, 2)] >= 0) b = addNineDarter(b, b.res[matchAt(64, 1, 2)], b.res[matchAt(64, 1, 2)] === x ? y : x, 1)
  const m3 = matchAt(64, 0, 5)
  b = addBigFish(b, b.res[m3], playersOf(b, m3).find((s) => s !== b.res[m3])!, 0)
  b = setNickname(setNickname(b, 0, 'Cool Hand Luke'), 4, 'The Nuke')
  return b
}

/** PC 17: round 1 played and round 2 half played (80 of 127 matches). */
function pcBracket(start: string, today: string): Bracket {
  let b: Bracket = { ...newBracket(PC, start, { end: start }), go: 1 }
  for (let s = 0; s < 128; s++) b = setName(b, s, nameAt(s))
  for (const [r, upTo] of [[0, 64], [1, 16]] as const)
    for (let i = 0; i < upTo; i++) {
      const m = matchAt(128, r, i)
      const [a, c] = playersOf(b, m)
      b = withStats(setResult(b, m, seeded(m * 13, 3) ? a : c, today), m, 6)
    }
  b = addDoubles(b, 0, [1, 0, 4, 6, 2, 3, 1, 9, 2, 6, 1, 8, 0, 3, 1, 12, 1, 5, 2, 18, 2], 64)
  b = addLegDarts(b, 0, [0, 1, 5, 14, 25, 30, 26, 18, 12, 7, 4, 2])
  return b
}

export function demoTourPredict(today: string, mode: Mode): Predict {
  const year = Number(today.slice(0, 4))
  // European Tour: event 5 runs yesterday to tomorrow (demo-et), else it ended 4 days ago and 6 starts in 8; two weeks apart
  const etShift = mode === 'et' ? 0 : -5
  const etStart = (k: number) => addDaysIso(today, (k - 5) * 14 - 1 + etShift)
  // PCs in pairs: 17 today (demo-pc), tomorrow (demo-et, so "Also on" shows), or a week ago (demo-tour)
  const pcShift = mode === 'pc' ? 0 : mode === 'et' ? 1 : -7
  const pcStart = (n: number) => addDaysIso(today, Math.floor((n - 17) / 2) * 10 + ((n - 1) % 2) + pcShift)
  let t: Tour = {}
  const etEvents = ET_NAMES.map((name, k) => {
    const s = etStart(k + 1)
    const e = addDaysIso(s, 2)
    return e < today && !(mode === 'et' && k + 1 === 5) ? playedLine(ET, k + 1, s, e, name) : { n: k + 1, name, start: s, end: e }
  })
  t = addEvents(t, ET, year, etEvents)
  const pcEvents = Array.from({ length: 30 }, (_, k) => {
    const s = pcStart(k + 1)
    return s < today && !(mode === 'pc' && k + 1 === 17) ? playedLine(PC, k + 1, s, s, `PC ${k + 1}`) : { n: k + 1, name: `PC ${k + 1}`, start: s, end: s }
  })
  t = addEvents(t, PC, year, pcEvents)
  const race = (count: number, top: number) => Array.from({ length: count }, (_, i) => ({ name: nameAt(i), money: Math.round(top / (1 + i * 0.12) / 250) * 250, titles: i < 4 ? 3 - Math.min(i, 2) : 0 }))
  t = setRace(t, ET, year, addDaysIso(today, -2), race(48, 180_000))
  t = setRace(t, PC, year, addDaysIso(today, -2), race(80, 120_000))
  const open: Bracket[] = []
  if (mode === 'et') open.push(etBracket(etStart(5), addDaysIso(etStart(5), 2), today))
  if (mode === 'pc') open.push(pcBracket(pcStart(17), today))
  const flags: Record<string, string> = { 'Luke Humphries': 'eng', 'Luke Littler': 'eng', 'Michael van Gerwen': 'nl', 'Gerwyn Price': 'wal', 'Gian van Veen': 'nl', 'Peter Wright': 'sco', 'Damon Heta': 'au', 'Martin Schindler': 'de' }
  return cleanPredict({ at: Date.now(), tick: [], open, kept: [], flags, tour: t })
}

export const isTourDemo = (want: string | null): want is 'demo-et' | 'demo-pc' | 'demo-tour' => want === 'demo-et' || want === 'demo-pc' || want === 'demo-tour'
export const tourDemoMode = (want: 'demo-et' | 'demo-pc' | 'demo-tour'): Mode => want.slice(5) as Mode

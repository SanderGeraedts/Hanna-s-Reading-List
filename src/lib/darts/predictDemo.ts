import { addDaysIso } from './ical'
import { archive, cleanPredict, seasonOf, matchAt, matchCount, newBracket, playersOf, setMatchDay, setName, setPeople, setRecord, setSeed, addDoubles, addLegDarts, addNineDarter, addBigFish, roundCount, setMatchSession, setNickname, setPick, setResult, setStat, statsOf } from './predict'
import type { Bracket, Predict } from './predict'
import { demoTourPredict, isTourDemo, tourDemoMode } from './tourDemo'
import { demoGrandSlam, demoUkOpen } from './roundsDemo'

/**
 * `?bracket=demo` on the dev server only (T-0170): a filled-in example bracket on this browser, so
 * the 🔮 tab can be shown without typing a whole draw; `?bracket=off` gives back what was there.
 * Only ever loaded behind `import.meta.env.DEV`; it touches only this browser's storage.
 */

export const PREDICT_KEY = 'hannas-reading-list:darts-predict'
export const DEMO_BACKUP_KEY = 'hrl-dev-bracket-backup'

const PLAYERS = [
  'Luke Humphries', 'Ricky Evans', 'Gerwyn Price', 'Dirk van Duijvenbode', 'Michael Smith', 'Ross Smith', 'Peter Wright', 'Joe Cullen',
  'Luke Littler', 'Ryan Joyce', 'Stephen Bunting', 'Jonny Clayton', 'Dave Chisnall', 'Danny Noppert', 'Rob Cross', 'Chris Dobey',
  'Michael van Gerwen', 'Ritchie Edhouse', 'Nathan Aspinall', 'Daryl Gurney', 'Gary Anderson', 'Mike De Decker', 'Damon Heta', 'Josh Rock',
  'Martin Schindler', 'Dimitri Van den Bergh', 'James Wade', 'Gian van Veen', 'Krzysztof Ratajski', 'Ryan Searle', 'Jermaine Wattimena', 'Andrew Gilding',
]

/** a seeded coin, so the demo is the same every time */
const coin = (n: number) => ((n * 2654435761) >>> 0) % 3 !== 0

/** A Worlds bracket started by hand two days ago: round 1 played, round 2 half played, picks for three people. */
export function demoPredict(today: string, code = 'w', size = 32): Predict {
  let b: Bracket = newBracket(code, addDaysIso(today, -2), { hand: true, size })
  const R = Math.round(Math.log2(size))
  const last16 = R - 4
  b = Array.from({ length: size }, (_, i) => (i < PLAYERS.length ? PLAYERS[i] : `Player ${i + 1}`)).reduce((x, n, i) => setName(x, i, n), b)
  b = setPeople(b, ['Sander', 'Mum'])
  // seeds as she would type them: the first player of every other match (6 Dec 2026)
  for (let k = 0; k < Math.min(32, size / 4); k++) b = setSeed(b, 4 * k, k + 1)
  const play = (r: number, upTo: number) => {
    for (let i = 0; i < size / 2 ** (r + 1); i++) {
      const m = matchAt(size, r, i)
      const [a, c] = playersOf(b, m)
      for (let who = 0; who < 3; who++) b = setPick(b, who, m, coin(m * 7 + who) ? a : c)
      if (i < upTo) b = setResult(b, m, coin(m * 13) ? a : c, today)
    }
  }
  for (let r = 0; r < last16; r++) play(r, size)
  play(last16, 4)
  // match days in the last 16 (6 Dec 2026): four played, two yesterday still to fill in (the red dot),
  // one today (picks closed) and one tomorrow (picks close tonight)
  const days = [-2, -2, -2, -2, -1, -1, 0, 1]
  days.forEach((d, i) => (b = setMatchDay(b, matchAt(size, last16, i), addDaysIso(today, d))))
  // sessions (T-0219): today's match in the evening (picks close 17:59), tomorrow's in the afternoon (11:59);
  // and a European Tour-like Sunday: the quarter-finals, semi-finals and final all on one evening, so the
  // semi-finals and the final are path picks
  b = setMatchSession(b, matchAt(size, last16, 6), 'e')
  b = setMatchSession(b, matchAt(size, last16, 7), 'a')
  for (let r = last16 + 1; r < roundCount(size); r++)
    for (let i = 0; i < size / 2 ** (r + 1); i++) b = setMatchSession(setMatchDay(b, matchAt(size, r, i), addDaysIso(today, 3)), matchAt(size, r, i), 'e')
  b = { ...b, go: 1 }
  // stats for the played matches (T-0209), the last one played without its big fishes yet
  const seeded = (n: number, mod: number) => ((n * 2654435761) >>> 0) % mod
  let lastPlayed = -1
  for (let m = 0; m < matchCount(size); m++) {
    if (b.res[m] < 0) continue
    lastPlayed = m
    for (const side of [0, 1] as const) {
      b = setStat(b, m, 'avg', side, 850 + seeded(m * 5 + side, 260))
      b = setStat(b, m, 't', side, seeded(m * 3 + side + 1, 9))
      b = setStat(b, m, 'f', side, seeded(m * 11 + side, 7) === 0 ? 1 : 0)
      // checkouts (Hanna, 13 Dec 2026): the winner hit 3 to 6, the loser 1 to 4; some under 3, so they don't count
      const won = playersOf(b, m)[side] === b.res[m]
      b = setStat(b, m, 'ch', side, won ? 3 + seeded(m * 7 + side, 4) : 1 + seeded(m * 7 + side, 4))
      b = setStat(b, m, 'co', side, 250 + seeded(m * 17 + side, 450))
      // the leaderboards (T-0212): darts thrown, points from the average, checkout tries and the quickest leg
      const avg = statsOf(b, m).avg[side]!
      const darts = 45 + seeded(m * 19 + side, 60)
      b = setStat(b, m, 'd', side, darts)
      b = setStat(b, m, 'pt', side, Math.round((avg * darts) / 30))
      b = setStat(b, m, 'tr', side, (statsOf(b, m).ch[side] ?? 0) + 2 + seeded(m * 23 + side, 7))
      const quick = 10 + seeded(m * 29 + side, 9)
      b = setStat(b, m, 'q', side, quick)
      b = setStat(b, m, 'q12', side, quick <= 12 ? 1 + seeded(m * 31 + side, 2) : 0)
      // highest checkouts and the first 9 (T-0216): about 5 legs a match, 9 darts each
      b = setStat(b, m, 'hc', side, 40 + seeded(m * 37 + side, 131))
      b = setStat(b, m, 'f9d', side, 9 * (4 + seeded(m * 41 + side, 3)))
      b = setStat(b, m, 'f9', side, Math.round(((avg + 30 + seeded(m * 43 + side, 80)) * statsOf(b, m).f9d[side]!) / 30))
    }
    // the sets, and every fifth match a comeback (T-0216): from 1-2 down in sets, some also from 0-2 down in the deciding set
    const w = playersOf(b, m)[0] === b.res[m] ? 0 : 1
    b = setStat(setStat(b, m, 'ss', w as 0 | 1, 3), m, 'ss', (1 - w) as 0 | 1, m % 5 === 0 ? 2 : seeded(m, 3))
    if (m % 5 === 0) {
      b = setStat(setStat(b, m, 'cbs', w as 0 | 1, 1), m, 'cbs', (1 - w) as 0 | 1, 2)
      if (m % 10 === 0) b = setStat(setStat(b, m, 'cbl', w as 0 | 1, 0), m, 'cbl', (1 - w) as 0 | 1, 2)
    }
  }
  if (lastPlayed >= 0) for (const side of [0, 1] as const) b = setStat(b, lastPlayed, 'f', side, null)
  // doubles used (T-0210): legs won per double per round, D1 … D20 then the bull; three doubles not used
  // yet in the whole tournament; one played match without throw data
  const byRound = [
    [1, 0, 3, 4, 1, 2, 0, 8, 1, 5, 0, 6, 0, 2, 1, 10, 0, 4, 1, 14, 1],
    [1, 0, 2, 2, 0, 1, 1, 5, 1, 3, 0, 4, 0, 2, 0, 7, 1, 2, 1, 9, 2],
    [0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 2, 0],
  ]
  byRound.slice(0, last16 + 1).forEach((c, r) => {
    const played = Array.from({ length: size / 2 ** (r + 1) }, (_, i) => matchAt(size, r, i)).filter((m) => b.res[m] >= 0).length
    b = addDoubles(b, r, c, r === last16 ? played - 1 : played)
  })
  // darts per leg (T-0211): per round from 9 darts on, the rounds played so far; and one 9-darter in round 1
  const perRound = [
    [0, 1, 6, 12, 22, 25, 19, 14, 9, 6, 4, 2, 1, 1],
    [1, 0, 3, 8, 11, 12, 9, 6, 4, 2, 1],
    [0, 0, 2, 4, 6, 7, 3, 2, 1],
  ]
  perRound.slice(0, last16 + 1).forEach((c, r) => (b = addLegDarts(b, r, c)))
  {
    const [x, y] = playersOf(b, matchAt(size, 0, 4))
    b = addNineDarter(b, x, y, 0)
  }
  // darts nicknames where known (T-0220): typed by her or filled by Claude
  const NICKS: Record<string, string> = { 'Luke Littler': 'The Nuke', 'Luke Humphries': 'Cool Hand Luke', 'Michael van Gerwen': 'Mighty Mike', 'Gerwyn Price': 'The Iceman', 'Peter Wright': 'Snakebite', 'Michael Smith': 'Bully Boy', 'Gary Anderson': 'The Flying Scotsman', 'Rob Cross': 'Voltage', 'Dimitri Van den Bergh': 'The DreamMaker', 'James Wade': 'The Machine' }
  b.names.forEach((n, slot) => {
    if (NICKS[n]) b = setNickname(b, slot, NICKS[n])
  })
  // big fishes (T-0214): who checked out 170, against whom, in which round
  for (const [i, r] of [[2, 0], [9, 0], [3, 1]] as const) {
    const m = matchAt(size, r, i)
    if (b.res[m] >= 0) b = addBigFish(b, b.res[m], playersOf(b, m).find((x) => x !== b.res[m])!, r)
  }
  // a Matchplay she won last summer, for Past brackets and the trophy cabinet
  let old: Bracket = newBracket('m', `${Number(today.slice(0, 4))}-07-18`, { size: 16 })
  old = PLAYERS.slice(0, 16).reduce((x, n, i) => setName(x, i, n), old)
  old = setPeople(old, ['Sander'])
  for (let m = 0; m < 15; m++) {
    const [a, c] = playersOf(old, m)
    old = setPick(old, 0, m, a)
    old = setPick(old, 1, m, coin(m) ? a : c)
    old = setResult(old, m, a, old.start)
  }
  // the players' real countries, so the flags show (6 Dec 2026)
  const flags: Record<string, string> = {}
  const by = { eng: 'Luke Humphries,Ricky Evans,Michael Smith,Ross Smith,Joe Cullen,Luke Littler,Ryan Joyce,Stephen Bunting,Dave Chisnall,Rob Cross,Chris Dobey,Ritchie Edhouse,Nathan Aspinall,James Wade,Ryan Searle,Andrew Gilding', wal: 'Gerwyn Price,Jonny Clayton', nl: 'Dirk van Duijvenbode,Danny Noppert,Michael van Gerwen,Gian van Veen,Jermaine Wattimena', sco: 'Peter Wright,Gary Anderson', nir: 'Daryl Gurney,Josh Rock', be: 'Mike De Decker,Dimitri Van den Bergh', au: 'Damon Heta', de: 'Martin Schindler', pl: 'Krzysztof Ratajski' }
  for (const [c, names] of Object.entries(by)) for (const n of names.split(',')) flags[n] = c
  // made-up records for the demo: one this draw is on track to beat, one it is behind
  // 🃏 trading cards (T-0261) banked from a bracket of this season that closed: Littler three times and
  // Price twice, so 3 doubles for a swap, and players outside the top 32 for the extra pages
  const cards = { [seasonOf(today)]: 'Luke Littler*3*The Nuke|Gerwyn Price*2*The Iceman|Ricky Evans*1*Rapid|Mike De Decker*1*The Real Deal|Ryan Searle*1*Heavy Metal' }
  let p: Predict = { at: Date.now(), tick: [code], open: [b], kept: [archive(old, 'Hanna')], flags, cards }
  p = setRecord(p, code, 't', [100, '2024/25'])
  p = setRecord(p, code, 'f', [12, '2021/22'])
  p = setRecord(p, code, 'n', [2, '2022/23'])
  return cleanPredict(p)
}

/** Applies `?bracket=demo` / `?bracket=off`, then takes it out of the address. */
export function applyBracketDemo(loc: Location, storage: Storage, today: string) {
  const want = new URLSearchParams(loc.search).get('bracket')
  // ?bracket=demo-g: the same example as another tournament (here the Grand Prix), without the Christmas look
  // ?bracket=demo-w-64: also another draw size (the quarters show from 64)
  const [, codeRaw, sizeRaw] = (want ?? '').split('-')
  const code = codeRaw || 'w'
  const size = [8, 16, 32, 64, 128].includes(Number(sizeRaw)) ? Number(sizeRaw) : 32
  if (want !== 'demo' && want !== 'off' && !want?.startsWith('demo-')) return
  try {
    if (want !== 'off') {
      if (storage.getItem(DEMO_BACKUP_KEY) === null) storage.setItem(DEMO_BACKUP_KEY, storage.getItem(PREDICT_KEY) ?? '')
      // the European Tour and the PCs (T-0218): ?bracket=demo-et, demo-pc, demo-tour
      // the UK Open round by round and the Grand Slam's groups (T-0217): ?bracket=demo-uk, demo-gs
      const value = want === 'demo-uk' ? demoUkOpen(today) : want === 'demo-gs' ? demoGrandSlam(today) : isTourDemo(want) ? demoTourPredict(today, tourDemoMode(want)) : demoPredict(today, code, size)
      storage.setItem(PREDICT_KEY, JSON.stringify(value))
    } else {
      const back = storage.getItem(DEMO_BACKUP_KEY)
      if (back) storage.setItem(PREDICT_KEY, back)
      else storage.removeItem(PREDICT_KEY)
      storage.removeItem(DEMO_BACKUP_KEY)
    }
  } catch {
    return
  }
  const q = new URLSearchParams(loc.search)
  q.delete('bracket')
  loc.replace(`${loc.pathname}${q.size ? `?${q}` : ''}`)
}

import { addDaysIso } from './ical'
import { archive, cleanPredict, matchAt, newBracket, playersOf, setMatchDay, setName, setPeople, setSeed, setPick, setResult } from './predict'
import type { Bracket, Predict } from './predict'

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
  b = { ...b, go: 1 }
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
  return cleanPredict({ at: Date.now(), tick: [code], open: [b], kept: [archive(old, 'Hanna')], flags })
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
      storage.setItem(PREDICT_KEY, JSON.stringify(demoPredict(today, code, size)))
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

import { addDaysIso } from './ical'
import { cleanPredict, matchAt, matchesIn, newBracket, playersOf, setMatchDay, setMatchSession, setName, setPeople, setPick, setResult } from './predict'
import type { Bracket, Predict } from './predict'
import { GROUPS, UK_ENTRANTS, groupSlots, pickTied, setDrawEntry, setGroupPick, winnerOf } from './rounds'

/**
 * `?bracket=demo-uk` and `?bracket=demo-gs` on the dev server (T-0217): an example UK Open (rounds 1–3
 * drawn before the event and played, round 4 drawn after round 3 and half played, round 5 not drawn
 * yet; a field of 158, so two byes in round 1) and a Grand Slam in the middle of its groups.
 */

const TOP = [
  'Luke Humphries', 'Luke Littler', 'Michael van Gerwen', 'Gerwyn Price', 'Stephen Bunting', 'Rob Cross', 'Jonny Clayton', 'Danny Noppert',
  'Chris Dobey', 'Peter Wright', 'Nathan Aspinall', 'Dave Chisnall', 'Gary Anderson', 'Damon Heta', 'Josh Rock', 'James Wade',
  'Ross Smith', 'Dimitri Van den Bergh', 'Martin Schindler', 'Mike De Decker', 'Ryan Searle', 'Michael Smith', 'Joe Cullen', 'Gian van Veen',
  'Jermaine Wattimena', 'Daryl Gurney', 'Ritchie Edhouse', 'Andrew Gilding', 'Krzysztof Ratajski', 'Dirk van Duijvenbode', 'Cameron Menzies', 'Ryan Joyce',
]
const OTHERS = [
  'Wessel Nijman', 'Ricky Evans', 'Luke Woodhouse', 'Mickey Mansell', 'Kevin Doets', 'Ian White', 'Raymond van Barneveld', 'Jim Williams',
  'Madars Razma', 'Brendan Dolan', 'Callan Rydz', 'Martin Lukeman', 'Keane Barry', 'Niels Zonneveld', 'Rowby-John Rodriguez', 'Dylan Slevin',
]

/** a seeded coin, so the demo is the same every time */
const coin = (n: number) => ((n * 2654435761) >>> 0) % 3 !== 0
const seeded = (n: number, mod: number) => ((n * 2654435761) >>> 0) % mod

function pickAll(b: Bracket, m: number, people: number): Bracket {
  const [a, c] = playersOf(b, m)
  if (a < 0 || c < 0) return b
  for (let who = 0; who < people; who++) b = setPick(b, who, m, coin(m * 7 + who) ? a : c)
  return b
}

function play(b: Bracket, m: number, today: string): Bracket {
  const [a, c] = playersOf(b, m)
  return a >= 0 && c >= 0 ? setResult(b, m, coin(m * 13) ? a : c, today) : b
}

/** The UK Open example. */
export function demoUkOpen(today: string): Predict {
  let b: Bracket = newBracket('u', addDaysIso(today, -1), { hand: true })
  // 158 players: the last two slots of round 1 stay empty, so two players there have a bye into round 2
  for (let s = 0; s < 160; s++) {
    if (s === 59 || s === 61) continue
    const name = s >= 128 ? TOP[s - 128] : s < 16 ? OTHERS[s] : `Qualifier ${s - 15}`
    b = setName(b, s, name)
  }
  b = setPeople(b, ['Sander', 'Mum'])
  b = { ...b, go: 1 }
  const people = 3
  // rounds 2 and 3, drawn before the event: the winner of a match of the round before against a player joining
  for (const r of [1, 2])
    for (let i = 0; i < 32; i++) {
      // (a player with a bye there is known already: the player, not "the winner of …")
      const w = winnerOf(b, matchAt(b, r - 1, i))
      b = setDrawEntry(b, r, i, 0, w >= 0 ? w : b.size + matchAt(b, r - 1, i))
      b = setDrawEntry(b, r, i, 1, UK_ENTRANTS[r][0] + i)
    }
  // rounds 1 to 3 played two and one days ago
  for (const r of [0, 1, 2])
    for (let i = 0; i < 32; i++) {
      const m = matchAt(b, r, i)
      b = setMatchDay(b, m, addDaysIso(today, r < 2 ? -1 : 0))
      b = pickAll(b, m, people)
      b = play(b, m, today)
    }
  // round 4, drawn after round 3: its winners against the top 32 in a random draw
  const through = Array.from({ length: 32 }, (_, i) => winnerOf(b, matchAt(b, 2, i)))
  const top = Array.from({ length: 32 }, (_, i) => 128 + i)
  const order = [...through, ...top].map((s, k) => ({ s, key: seeded(k * 31 + 7, 1000) * 1000 + k })).sort((x, y) => x.key - y.key).map((x) => x.s)
  for (let i = 0; i < 32; i++) {
    b = setDrawEntry(b, 3, i, 0, order[2 * i])
    b = setDrawEntry(b, 3, i, 1, order[2 * i + 1])
  }
  // round 4: half played today, the rest tomorrow (picks open), one in this evening's session
  for (let i = 0; i < 32; i++) {
    const m = matchAt(b, 3, i)
    b = setMatchDay(b, m, i < 16 ? today : addDaysIso(today, 1))
    if (i === 16) b = setMatchSession(b, m, 'e')
    b = pickAll(b, m, i < 28 ? people : 1)
    if (i < 12) b = play(b, m, today)
  }
  return cleanPredict({ at: Date.now(), tick: [], open: [b], kept: [] })
}

/** The Grand Slam example: groups A–H played (D a 1-1-1 tie still to settle), I–L half played, M–P still to play. */
export function demoGrandSlam(today: string): Predict {
  let b: Bracket = newBracket('s', addDaysIso(today, -2), { hand: true })
  const names = [...TOP, ...OTHERS]
  for (let s = 0; s < 48; s++) b = setName(b, s, names[s])
  b = setPeople(b, ['Sander', 'Mum'])
  b = { ...b, go: 1 }
  for (let g = 0; g < GROUPS; g++)
    for (let j = 0; j < 3; j++) {
      const m = 3 * g + j
      b = setMatchDay(b, m, addDaysIso(today, g < 8 ? -1 : g < 12 ? 0 : 1))
      b = pickAll(b, m, 3)
      const [x, y, z] = groupSlots(g)
      // group D: each wins one (a 1-1-1 tie), so its winner still has to be set
      if (g === 3) b = setResult(b, m, [x, z, y][j], today)
      else if (g < 8 || (g < 12 && j < 2)) b = play(b, m, today)
    }
  // her tied groups: she chooses the winner
  for (let g = 0; g < GROUPS; g++) if (pickTied(b, 0, g)) b = setGroupPick(b, 0, g, groupSlots(g)[0])
  // the last 16's first matches, once both groups are decided, on tomorrow evening
  for (let i = 0; i < matchesIn(b, 1); i++) {
    const m = matchAt(b, 1, i)
    b = setMatchSession(setMatchDay(b, m, addDaysIso(today, 2)), m, 'e')
    b = pickAll(b, m, 3)
  }

  return cleanPredict({ at: Date.now(), tick: [], open: [b], kept: [] })
}

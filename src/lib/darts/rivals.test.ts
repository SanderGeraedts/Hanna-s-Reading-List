import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, playTournaments } from './tournaments'
import type { TournamentResult, Window } from './tournaments'
import { PLAYERS } from './players'
import { creatureTournamentPoints, orderOfMerit, tournamentPoints } from './orderOfMerit'
import {
  animalOf,
  emojiOf,
  headToHeads,
  isRival,
  nicknameOf,
  revengeLine,
  rivalProfile,
  rivalTitles,
  tournamentGames,
  winnerOf,
} from './rivals'

/** Recurring rivals: nicknames, other winners, profiles and the revenge line (Hanna, 29 November). */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}
const days = (from: string, n: number, step = 2) => Array.from({ length: n }, (_, i) => addDaysIso(from, i * step))

describe('nicknames', () => {
  it('every regular has its own, made up and fixed: "The Spiky Hedgehog"', () => {
    expect(nicknameOf(0)).toBe('The Spiky Hedgehog')
    expect(animalOf(0)).toBe('Hedgehog')
    const all = PLAYERS.map((_, i) => nicknameOf(i))
    expect(new Set(all).size).toBe(63)
    for (const n of all) expect(n).toMatch(/^The [A-Z][a-z]+ [A-Z][a-z]+$/)
    expect(nicknameOf(6)).toBe('The Lucky Otter')
  })

  it('only the 63 regulars are rivals; an extra entrant keeps its name', () => {
    expect(isRival(0)).toBe(true)
    expect(isRival(62)).toBe(true)
    expect(isRival(HER)).toBe(false)
    expect(isRival(63)).toBe(false)
    expect(nicknameOf(70)).not.toMatch(/^The /)
    expect(emojiOf(0)).toBe('🦔')
  })
})

describe('other winners', () => {
  // she reads nothing: she goes out in the first round and a rival wins the bracket
  const none: DartsPages = {}
  const pace = pagesEvery('2026-06-01', 200, 30)
  const w: Window = { code: 'm', start: '2026-07-10', end: '2026-07-20' }
  const results = playTournaments([w], new Set(days(w.start, 5)), none, pace, '2026-08-01')

  it('the bracket plays out after she is out, and a rival takes the title', () => {
    const r = results[0]
    expect(r.ko!.out).toBe(true)
    const champ = winnerOf(r)
    expect(champ).toBeDefined()
    expect(champ).not.toBe(HER)
    const titles = rivalTitles(results)
    expect(titles).toHaveLength(1)
    expect(titles[0]).toMatchObject({ player: champ, code: 'm', year: '2026' })
  })

  it('the creatures earn Order of Merit points from the brackets, like hers, in its year only (T-0205)', () => {
    const champ = winnerOf(results[0])!
    const pts = creatureTournamentPoints(results, '2026', '2026-12-31')
    // the champion: the final reached and the win, exactly what she would get
    expect(pts.get(champ)).toBe(tournamentPoints(4, true))
    // everyone in the field got at least the last 32's points
    const field = new Set(results[0].ko!.rounds[0].flatMap((g) => [g.a, g.b]).filter((p) => p !== HER && p < PLAYERS.length))
    for (const p of field) expect(pts.get(p)).toBeGreaterThanOrEqual(tournamentPoints(0, false))
    expect(creatureTournamentPoints(results, '2027', '2027-12-31').size).toBe(0)
    expect(orderOfMerit(0, pts).rows[0].player).toBe(champ)
  })

  it('her head-to-head counts only decided games, per rival', () => {
    const games = tournamentGames(results)
    expect(games).toHaveLength(1)
    expect(games[0].won).toBe(false)
    const h = headToHeads([...games, { opponent: games[0].opponent, won: true }])
    expect(h.get(games[0].opponent)).toEqual({ won: 1, lost: 1 })
  })

  it('the profile: nickname, creature, place, titles and her record', () => {
    const champ = winnerOf(results[0])!
    const p = rivalProfile(champ, orderOfMerit(0, creatureTournamentPoints(results, '2026', '2026-12-31')), rivalTitles(results), new Map([[champ, { won: 2, lost: 3 }]]))
    expect(p.nickname).toBe(nicknameOf(champ))
    expect(p.place).toBeGreaterThan(0)
    expect(p.titles).toEqual(['World Matchplay 2026'])
    expect(p.record).toEqual({ won: 2, lost: 3 })
  })
})

describe('the revenge line', () => {
  const none: DartsPages = {}
  const pace = pagesEvery('2026-01-01', 400, 30)
  const u: Window = { code: 'u', start: '2026-03-05', end: '2026-03-12' }
  const m: Window = { code: 'm', start: '2026-04-10', end: '2026-04-20' }
  const results: TournamentResult[] = playTournaments([u], new Set(days(u.start, 4)), none, pace, '2026-03-20')

  it('names who beat her and the next tournament', () => {
    const line = revengeLine(results, [u, m], '2026-03-20')
    const opp = results[0].ko!.path.at(-1)!.game.winner!
    expect(line).toBe(`${nicknameOf(opp)} beat you in the UK Open — revenge at the World Matchplay?`)
  })

  it('nothing when no tournament is next, or it is more than 60 days later', () => {
    expect(revengeLine(results, [u], '2026-03-20')).toBeNull()
    expect(revengeLine(results, [u, { code: 'm', start: '2026-07-01', end: '2026-07-10' }], '2026-03-20')).toBeNull()
    expect(revengeLine([], [u, m], '2026-03-20')).toBeNull()
  })
})

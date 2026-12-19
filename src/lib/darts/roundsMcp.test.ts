import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, NONE, cleanPredict, matchAt, newBracket, playersOf, setName, setResult } from './predict'
import type { Bracket, Predict } from './predict'
import { McpInputError, describeBrackets, describeRound, fillGroup, fillResults, fillRoundDraw, fillStats, fillDoubles, keepsHerData, setPlayerPicks } from './predictMcp'
import { BYE, groupWinner, setDrawEntry, setGroupWinner } from './rounds'
import { demoGrandSlam, demoUkOpen } from './roundsDemo'

/** T-0217 (D-0137, D-0142): Claude fills a UK Open round's draw and a Grand Slam group, add-only, never over hers. */

const TODAY = '2027-03-01'
const NOW = 1_800_000_000_000
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, open: [b] })
/** a UK Open with round 1 typed and played (the first player wins), the players of round 2 typed */
function ukPlayed(): Bracket {
  let b = newBracket('u', '2027-02-28', { hand: true })
  for (let s = 0; s < 96; s++) b = setName(b, s, `Player ${s + 1}`)
  b = { ...b, go: 1 }
  for (let m = 0; m < 32; m++) b = setResult(b, m, playersOf(b, m)[0], TODAY)
  return b
}

describe('set_round_draw (UK Open)', () => {
  it('fills the round’s undrawn matches in order with real winners and joining players; a new name goes into an empty joining slot', () => {
    const p = of(setName(ukPlayed(), 95, ''))
    const c = fillRoundDraw(p, 'u:2027-02-28', 2, [['Player 1', 'Player 65'], ['Player 3', 'New Name'], ['Player 5', 'bye']], TODAY, NOW)
    expect(c.refused).toEqual([])
    const b = c.predict.open[0]
    expect(playersOf(b, matchAt(b, 1, 0))).toEqual([0, 64])
    expect(b.names[95]).toBe('New Name')
    expect(playersOf(b, matchAt(b, 1, 1))).toEqual([2, 95])
    expect(b.rd![1].slice(4, 6)).toEqual([4, BYE])
  })

  it('refuses a loser of the round before, a player joining later, someone already drawn, and round 1 or the final', () => {
    const p = of(ukPlayed())
    const c = fillRoundDraw(p, 0, 'Round 2', [['Player 2', 'Player 65'], ['Player 1', 'Player 65'], ['Player 1', 'Player 66']], TODAY, NOW)
    expect(c.refused).toHaveLength(2)
    expect(c.refused[0].reason).toMatch(/Player 2: not a winner/)
    expect(c.refused[1].reason).toMatch(/Player 1: .*already drawn/)
    expect(c.done).toHaveLength(1)
    const again = fillRoundDraw(c.predict, 0, 2, [['Player 3', 'Player 65']], TODAY, NOW)
    expect(again.refused[0].reason).toMatch(/Player 65: .*already drawn/)
    expect(() => fillRoundDraw(p, 0, 1, [['Player 1', 'Player 2']], TODAY, NOW)).toThrow(McpInputError)
    expect(() => fillRoundDraw(p, 0, 'Final', [['Player 1', 'Player 2']], TODAY, NOW)).toThrow(/final needs no draw/)
  })

  it('never over her draw: her matches are skipped, and a change to them is refused', () => {
    const hers = setDrawEntry(setDrawEntry(ukPlayed(), 1, 0, 0, 2), 1, 0, 1, 64)
    const p = of(hers)
    const c = fillRoundDraw(p, 0, 2, [['Player 1', 'Player 66']], TODAY, NOW)
    expect(playersOf(c.predict.open[0], matchAt(hers, 1, 0))).toEqual([2, 64])
    expect(playersOf(c.predict.open[0], matchAt(hers, 1, 1))).toEqual([0, 65])
    const changed = { ...p, open: [{ ...p.open[0], rd: p.open[0].rd!.map((row, r) => (r === 1 ? [4, 64, ...row.slice(2)] : row)) }] }
    expect(keepsHerData(p, changed, TODAY)).toBe('the draw of a round')
  })

  it('list_brackets and get_round tell the shape, what is drawn and from which round stats are kept; stats before it are refused', () => {
    const p = demoUkOpen(TODAY)
    const [d] = describeBrackets(p, TODAY)
    expect(d).toMatchObject({ shape: 'rounds', stats_from_round: { number: 5, label: 'Last 32' } })
    expect((d as unknown as { rounds_drawn: { drawn: number }[] }).rounds_drawn.map((r) => r.drawn)).toEqual([32, 32, 32, 32, 0, 0, 0, 0, 0])
    const r5 = describeRound(p, 0, 4, TODAY, NOW)
    expect(r5.matches[0]).toMatchObject({ drawn: false })
    expect(fillStats(p, 0, [{ match: 0, winner_average: 90 }], TODAY, NOW).refused[0].reason).toMatch(/kept from the Last 32 on/)
    expect(() => fillDoubles(p, 0, 1, { D20: 3 }, null, TODAY, NOW)).toThrow(/only from the Last 32/)
  })
})

describe('set_group and the group picks (Grand Slam)', () => {
  it('fills a group’s empty slots and its winner when none is known; never over hers or the results', () => {
    const empty = { ...newBracket('s', '2027-11-07', { hand: true }), go: 1 as const }
    const p = of(setName(empty, 0, 'Her Name'))
    const c = fillGroup(p, 0, 'A', [{ name: 'Her Name' }, { name: 'Bea Bull', country: 'nl' }, 'Cy Cork'], 'Cy Cork', TODAY, NOW)
    const b = c.predict.open[0]
    expect(b.names.slice(0, 3)).toEqual(['Her Name', 'Bea Bull', 'Cy Cork'])
    expect(groupWinner(b, 0)).toBe(2)
    expect(c.predict.flags?.['Bea Bull']).toBe('nl')
    const twice = fillGroup(c.predict, 0, 'a', [{ name: 'Other' }, { name: 'Bea Bull' }, { name: 'Cy Cork' }], 'Bea Bull', TODAY, NOW)
    expect(twice.refused.map((x) => x.reason)).toEqual(['already Her Name, kept', 'Group A: the winner is Cy Cork, kept'])
    expect(twice.changed).toBe(false)
    // her group winner can't be taken away
    expect(keepsHerData(c.predict, { ...c.predict, open: [setGroupWinner(b, 0, null)] }, TODAY)).toBe('a group winner')
  })

  it('Claude picks group games and, on a 1-1-1 tie of its own picks, the group winner', () => {
    const p = demoGrandSlam(TODAY)
    const b = p.open[0]
    // group M (12) is still to play
    const [x, y] = playersOf(b, 36)
    const z = playersOf(b, 38)[1]
    const c = setPlayerPicks(p, 0, [{ match: 36, player: x }, { match: 37, player: z }, { match: 38, player: y }, { group: 'M', player: b.names[y] }], TODAY, NOW)
    expect(c.refused).toEqual([])
    const me = c.predict.open[0].people.indexOf('Claude') + 1
    expect(c.predict.open[0].gt?.[me]?.[12]).toBe(y)
    expect(describeBrackets(c.predict, TODAY)[0]).toMatchObject({ groups: expect.arrayContaining([expect.objectContaining({ group: 'M', claude_group_winner: b.names[y] })]) })
    // a group whose picks don't tie: refused
    const no = setPlayerPicks(c.predict, 0, [{ group: 'N', player: b.names[39] }], TODAY, NOW)
    expect(no.refused[0].reason).toMatch(/tie 1-1-1/)
  })

  it('results of group games follow from both players, like any match', () => {
    const p = demoGrandSlam(TODAY)
    const [a] = playersOf(p.open[0], 45)
    const c = fillResults(p, 0, [{ match: 45, winner: a }], '2027-12-31', NOW)
    expect(c.predict.open[0].res[45]).toBe(a)
    expect(c.predict.open[0].res[0]).not.toBe(NONE)
  })
})

describe('set_group never against the results (T-0217, the tester)', () => {
  it('a winner who lost two games is refused; a set winner gives way to the results', () => {
    let b: Bracket = { ...newBracket('s', '2027-11-07', { hand: true }), go: 1 }
    for (let s = 0; s < 3; s++) b = setName(b, s, `S${s}`)
    const early = fillGroup(of(b), 0, 'A', null, 'S0', TODAY, NOW)
    expect(early.done).toHaveLength(1)
    let after = early.predict.open[0]
    after = setResult(setResult(after, 0, 1, TODAY), 2, 1, TODAY)
    expect(groupWinner(after, 0)).toBe(1)
    const lost = setResult(setResult(b, 0, 1, TODAY), 1, 2, TODAY)
    const c = fillGroup(of(lost), 0, 'A', null, 'S0', TODAY, NOW)
    expect(c.refused[0].reason).toMatch(/lost two games/)
    expect(c.changed).toBe(false)
  })
})

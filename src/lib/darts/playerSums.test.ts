import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, addBigFish, matchAt, matchCount, newBracket, playersOf, roundOf, setName, setPeople, setPick, setResult, setStat } from './predict'
import type { Bracket, KeptBracket, Predict } from './predict'
import { demoGrandSlam, demoUkOpen } from './roundsDemo'
import { GROUPS, groupSettled, pickedGroupWinner } from './rounds'
import { isPlaceholder, surnameOf, againstLine, avgLine, bestLine, claudeLine, coLine, everyone, extrasLine, forLine, hcLine, matchParts, playerKey, playerRecord, rowLine, tLine, wonLostText } from './playerSums'

/** T-0246: the player pages' sums, one player across her brackets. */

const TODAY = '2026-12-19'

/** An open World Matchplay of 8 with Claude: two quarter-finals and a semi-final played, with stats. */
function matchplay(): Bracket {
  let b = newBracket('m', '2026-07-12', { hand: true, size: 8 })
  for (const [s, n] of ['Ann One', 'Bob Two', 'Cid Three', 'Dan Four', 'Eve Five', 'Fay Six', 'Gus Seven', 'Hal Eight'].entries()) b = setName(b, s, n)
  b = { ...setPeople(b, ['Claude']), go: 1 }
  // QF 1: Ann beats Bob; Hanna had Ann, Claude Bob
  b = setPick(setPick(b, 0, 0, 0), 1, 0, 1)
  // QF 2: Dan beats Cid; both had Dan
  b = setPick(setPick(b, 0, 1, 3), 1, 1, 3)
  b = setResult(setResult(b, 0, 0, TODAY), 1, 3, TODAY)
  b = setStat(b, 0, 'avg', 0, 1012)
  b = setStat(b, 0, 'avg', 1, 950)
  b = setStat(b, 0, 'co', 0, 412)
  b = setStat(b, 0, 'hc', 0, 164)
  b = setStat(b, 0, 't', 0, 5)
  // SF 1: Dan beats Ann; Hanna had Dan (against Ann), Claude had Ann
  b = setPick(setPick(b, 0, 4, 3), 1, 4, 0)
  b = setResult(b, 4, 3, TODAY)
  b = setStat(b, 4, 'avg', 0, 1100)
  b = setStat(b, 4, 'co', 0, 300)
  b = setStat(b, 4, 't', 0, 3)
  b = setStat(b, 4, 'hc', 0, 100)
  b = addBigFish(b, 0, 3, 2)
  return b
}

/** A past Worlds, its last 16 kept: "ann  ONE" (other capitals, two spaces) wins a match, then loses the quarter-final. No Claude. */
function pastWorlds(): KeptBracket {
  const names = ['ann  ONE', 'Zed Zero', 'Kim Kay', 'Lou Low', ...Array.from({ length: 12 }, (_, i) => `Player ${i + 5}`)]
  const res = Array(15).fill(-1)
  res[0] = 0
  res[1] = 2
  res[8] = 2
  const her = Array(15).fill(-1)
  her[0] = 0
  her[8] = 0
  return { code: 'w', start: '2025-12-15', size: 16, names, res, picks: [her, Array(15).fill(-1)], score: [{ n: 'Hanna', pt: 0, ok: 1, of: 3 }, { n: 'Sander', pt: 0, ok: 0, of: 3 }] }
}

const predict = (open: Bracket[], kept: KeptBracket[] = []): Predict => ({ ...EMPTY_PREDICT, open, kept })

describe('player pages (T-0246)', () => {
  it('a name with other capitals and spaces is the same player', () => {
    expect(playerKey('  ann  ONE ')).toBe(playerKey('Ann One'))
    expect([surnameOf('Luke Littler'), surnameOf('Qualifier 110')]).toEqual(['Littler', 'Qualifier 110'])
    const rows = everyone(predict([matchplay()], [pastWorlds()]))
    const ann = rows.filter((r) => r.key === 'ann one')
    expect(ann).toHaveLength(1)
    expect(ann[0]).toMatchObject({ name: 'Ann One', tournaments: 2, picked: 3, right: 2 })
    expect(rowLine(ann[0])).toBe('2 tournaments · you picked them 3 times, 2 right')
    // A–Z
    expect(rows.map((r) => r.name)).toEqual([...rows.map((r) => r.name)].sort((a, b) => a.localeCompare(b)))
  })

  it('form: won and lost over open and past brackets; average, checkout %, highest checkout and 180s from the open one', () => {
    const r = playerRecord(predict([matchplay()], [pastWorlds()]), 'ANN one')!
    expect(r.name).toBe('Ann One')
    expect(wonLostText(r.form)).toBe('Won 2 · lost 2')
    expect(avgLine(r.form.avg!)).toBe('105.6 over 2 matches')
    expect(bestLine(r.form.avg!.best)).toBe('best 110.0 v D. Four · World Matchplay Semi-finals')
    expect(coLine(r.form.co!)).toBe('35.6% over 2 matches')
    expect(hcLine(r.form.hc!)).toBe('164 · World Matchplay')
    expect(tLine(r.form.t!)).toBe('8 in 2 matches')
    expect(extrasLine(r.form.fish, 'big fish', 'big fishes')).toBe('1 big fish · World Matchplay')
    expect(r.form.nine).toEqual([])
  })

  it('her picks for and against the player, and Claude’s, right and wrong', () => {
    const r = playerRecord(predict([matchplay()], [pastWorlds()]), 'Ann One')!
    expect(r.her).toEqual({ for: 3, forRight: 2, forWrong: 1, against: 1, againstRight: 1, againstWrong: 0 })
    expect(forLine(r.her, 'One')).toBe('You picked One to win 3 times: 2 right · 1 wrong')
    expect(againstLine(r.her, 'One')).toBe('You picked against One once: 1 right · 0 wrong')
    // Claude only played the Matchplay: against Ann in the quarter-final, for her in the semi-final (wrong)
    expect(r.claude).toEqual({ for: 1, forRight: 0, forWrong: 1, against: 1, againstRight: 0, againstWrong: 1 })
    expect(claudeLine(r.claude!, 'One')).toBe('Claude: picked One once, 0 right')
  })

  it('in your brackets, newest first; the matches, played newest first, with her ✓ / ✗', () => {
    const r = playerRecord(predict([matchplay()], [pastWorlds()]), 'Ann One')!
    expect(r.brackets.map((l) => l.text)).toEqual(['World Matchplay 2026 · out in the semi-finals to D. Four', 'Worlds 2025 · reached the quarter-finals'])
    expect(r.matches.map((m) => [m.code, m.label])).toEqual([
      ['m', 'Semi-finals'],
      ['m', 'Quarter-finals'],
      ['w', 'Quarter-finals'],
      ['w', 'Last 16'],
    ])
    const first = matchParts(r.matches[0], r.key)
    expect(first).toMatchObject({ lead: 'World Matchplay · Semi-finals', verb: 'lost to', opp: 'Dan Four', tail: ' · 110.0 avg', mine: 'right' })
    expect(matchParts(r.matches[2], r.key)).toMatchObject({ verb: 'lost to', opp: 'Kim Kay', mine: 'wrong' })
  })

  it('a player still in, with an open match and a pick to come; one only in a past bracket has no Claude line', () => {
    const p = predict([matchplay()], [pastWorlds()])
    const dan = playerRecord(p, 'dan four')!
    expect(dan.brackets[0].text).toBe('World Matchplay 2026 · still in, Final next')
    expect(dan.matches).toHaveLength(2)
    const kim = playerRecord(p, 'Kim Kay')!
    expect(kim.claude).toBeNull()
    expect(kim.brackets.map((l) => l.text)).toEqual(['Worlds 2025 · reached the semi-finals'])
    expect(playerRecord(p, 'Nobody Here')).toBeNull()
    // a pick without a result yet: "to come"
    let b = matchplay()
    b = setResult(b, 2, 4, TODAY)
    b = setResult(b, 3, 6, TODAY)
    b = setResult(b, 5, 6, TODAY)
    b = setPick(b, 0, 6, 3)
    const d = playerRecord(predict([b]), 'Dan Four')!
    expect(forLine(d.her, 'Four')).toBe('You picked Four to win 3 times: 2 right · 0 wrong · 1 to come')
    expect(d.brackets[0].text).toBe('World Matchplay 2026 · still in, Final next')
    expect(matchParts(d.matches[0], d.key)).toMatchObject({ verb: 'v', tail: ' · your pick: Four' })
  })

  it('the winner of the final: "won it" and a trophy', () => {
    let b = matchplay()
    b = setResult(b, 2, 4, TODAY)
    b = setResult(b, 3, 6, TODAY)
    b = setResult(b, 5, 6, TODAY)
    b = setResult(b, 6, 3, TODAY)
    const d = playerRecord(predict([b]), 'Dan Four')!
    expect(d.brackets[0]).toMatchObject({ text: 'World Matchplay 2026 · won it', won: true })
    expect(wonLostText(d.form)).toBe('Won 3 · lost 0')
  })

  it('a UK Open: won and lost add up; out in a round by its name', () => {
    const p = demoUkOpen(TODAY)
    const b = p.open[0]
    // a named player (not a qualifier placeholder) who lost in round 4 (the last 64)
    let m = matchAt(b, 3, 0)
    const loserOf = (k: number) => playersOf(b, k).find((s) => s !== b.res[k])!
    while (b.res[m] < 0 || isPlaceholder(b.names[loserOf(m)])) m++
    const loser = loserOf(m)
    const r = playerRecord(p, b.names[loser].toUpperCase())!
    expect(r.brackets[0].text).toMatch(/^UK Open 2026 · out in Round 4 · last 64 to /)
    let won = 0
    let lost = 0
    for (let k = 0; k < matchCount(b); k++) {
      const pl = playersOf(b, k)
      if (!pl.includes(loser) || b.res[k] < 0) continue
      if (b.res[k] === loser) won++
      else lost++
    }
    expect([r.form.won, r.form.lost]).toEqual([won, lost])
    expect(lost).toBe(1)
    expect(r.matches[0].label).toBe('Round 4 · last 64')
    expect(roundOf(b, m).r).toBe(3)
  })

  it('a Grand Slam group win: "won Group …", and the group winner counts as one pick', () => {
    const p = demoGrandSlam(TODAY)
    const b = p.open[0]
    let g = 0
    while (g < GROUPS && !(groupSettled(b, g) >= 0 && pickedGroupWinner(b, 0, g) === groupSettled(b, g))) g++
    expect(g).toBeLessThan(GROUPS)
    const slot = groupSettled(b, g)
    const r = playerRecord(p, b.names[slot])!
    expect(r.brackets[0].text).toBe(`Grand Slam 2026 · won Group ${String.fromCharCode(65 + g)} · still in, Last 16 next`)
    // game picks for the player plus the group-winner pick
    let games = 0
    let right = 0
    for (let m = 0; m < matchCount(b); m++) {
      const pl = playersOf(b, m)
      if (!pl.includes(slot) || b.picks[0][m] !== slot) continue
      games++
      if (b.res[m] === slot) right++
    }
    expect(r.her.for).toBe(games + 1)
    expect(r.her.forRight).toBe(right + 1)
    expect(r.matches.some((m) => m.label === `Group ${String.fromCharCode(65 + g)} · game 1` || m.label.startsWith(`Group ${String.fromCharCode(65 + g)}`))).toBe(true)
  })

  it('picked against: games still to play count as "to come", not as right or wrong', () => {
    let b = matchplay()
    b = setResult(b, 2, 4, TODAY)
    b = setResult(b, 3, 6, TODAY)
    b = setResult(b, 5, 6, TODAY)
    // the final, Dan v Gus, not played yet: Hanna picked Gus (against Dan)
    b = setPick(b, 0, 6, 6)
    const d = playerRecord(predict([b]), 'Dan Four')!
    expect(d.her).toMatchObject({ against: 1, againstRight: 0, againstWrong: 0 })
    expect(againstLine(d.her, 'Four')).toBe('You picked against Four once: 0 right · 0 wrong · 1 to come')
  })

  it('qualifier placeholders have no page and are never one player across brackets', () => {
    expect(['Qualifier 12', 'q. 93', 'Q.7', ' qualifier  3 '].every(isPlaceholder)).toBe(true)
    expect(['Quinn Ward', 'Q. Ward', 'Luke Littler'].some(isPlaceholder)).toBe(false)
    let a = newBracket('m', '2026-07-12', { hand: true, size: 8 })
    let c = newBracket('a', '2026-02-01', { hand: true, size: 8 })
    for (let s = 0; s < 8; s++) {
      a = setName(a, s, s === 0 ? 'Qualifier 1' : `Ann ${s}`)
      c = setName(c, s, s === 0 ? 'Qualifier 1' : `Bob ${s}`)
    }
    const p = predict([a, c])
    expect(playerRecord(p, 'Qualifier 1')).toBeNull()
    expect(everyone(p).some((r) => isPlaceholder(r.name))).toBe(false)
    expect(everyone(p)).toHaveLength(14)
  })
})

import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, NICKS_CHARS, NICK_LEN, cleanPredict, newBracket, nicknameOf, resize, setName, setNickname } from './predict'
import type { Bracket, Predict } from './predict'
import { fillNicknames, keepsHerData } from './predictMcp'
import { demoPredict } from './predictDemo'

/** T-0220 (Hanna, 13 Dec 2026): darts nicknames where known, typed by her or filled by Claude. */

const TODAY = '2026-12-13'
const drawn = () => {
  const b = newBracket('w', '2026-12-11', { size: 8, end: '2027-01-03' })
  return b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
}
const of = (b: Bracket): Predict => cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [b] })

describe('nicknames (T-0220)', () => {
  it('per draw slot, cleaned, only for a named slot, cleared with a new player or a new size', () => {
    let b = setNickname(drawn(), 2, '  The   Nuke | ')
    expect(nicknameOf(b, 2)).toBe('The Nuke')
    expect(b.nk).toBe('||The Nuke')
    expect(nicknameOf(b, 0)).toBeNull()
    expect(setNickname(newBracket('w', '2026-12-11', { size: 8 }), 0, 'X')).toEqual(newBracket('w', '2026-12-11', { size: 8 }))
    expect(nicknameOf(setNickname(b, 3, 'x'.repeat(40)), 3)).toHaveLength(NICK_LEN)
    expect(setNickname(b, 2, null).nk).toBeUndefined()
    expect(nicknameOf(setName(b, 2, 'Someone Else'), 2)).toBeNull()
    expect(nicknameOf(setName(b, 2, 'Player 3'), 2)).toBe('The Nuke')
    expect(resize(b, 16).nk).toBeUndefined()
  })

  it('all of them together stay under NICKS_CHARS; the cleaner keeps it so', () => {
    let b = newBracket('w', '2026-12-11', { size: 128 })
    b = b.names.reduce((x: Bracket, _, i) => setName(x, i, `Player ${i + 1}`), b)
    for (let s = 0; s < 128; s++) b = setNickname(b, s, 'n'.repeat(NICK_LEN))
    expect(b.nk!.length).toBeLessThanOrEqual(NICKS_CHARS)
    const raw = { ...b, nk: Array(128).fill('n'.repeat(NICK_LEN)).join('|') }
    expect(cleanPredict(of(raw)).open[0].nk!.length).toBeLessThanOrEqual(NICKS_CHARS)
    expect(cleanPredict(of({ ...drawn(), nk: 'A|B' })).open[0].nk).toBe('A|B')
  })

  it('set_nicknames fills only players without one; hers are kept; the guarantee', () => {
    const b = setNickname(drawn(), 0, 'Her Own')
    const c = fillNicknames(of(b), 0, { 'Player 1': 'Claude Says', 'player 2': 'The Second', Nobody: 'X', 'Player 3': '' }, TODAY)
    expect(nicknameOf(c.predict.open[0], 0)).toBe('Her Own')
    expect(nicknameOf(c.predict.open[0], 1)).toBe('The Second')
    expect(c.refused.map((r) => r.reason)).toEqual(['Player 1: already "Her Own", kept', 'Nobody: not in the draw', 'Player 3: give the nickname as text'])
    expect(keepsHerData(c.predict, { ...c.predict, open: [setNickname(c.predict.open[0], 1, 'Other')] }, TODAY)).toBe('a nickname')
    expect(() => fillNicknames(of(b), 0, ['x'], TODAY)).toThrow()
  })

  it('the demo knows a few', () => {
    const b = demoPredict(TODAY).open[0]
    expect(b.names.filter((_, s) => nicknameOf(b, s)).length).toBeGreaterThan(2)
  })
})

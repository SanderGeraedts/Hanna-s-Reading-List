import { describe, expect, it } from 'vitest'
import { dartsDayRoomOn, dartsDaySign } from './dartsDayRoom'
import { setDartsDay } from './store'
import type { Darts } from './store'
import { encodeWindows } from './tournaments'

/** The room on a darts day (Hanna, 29 November, T-0153). */

const at = (day: string, h: number, m = 0) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h, m)
const withDays = (days: string[], extra: Darts = {}): Darts => days.reduce((d, day) => setDartsDay(d, day, true, '2026-01-01'), { k: '2026-01-02', ...extra } as Darts)

describe('the darts corner takes the fireplace on a darts day', () => {
  const d = withDays(['2026-10-15', '2026-12-10'])
  it('all day on a darts day outside December, never on other days or before the kick-off', () => {
    expect(dartsDayRoomOn(d, at('2026-10-15', 9), true)).toBe(true)
    expect(dartsDayRoomOn(d, at('2026-10-16', 20), true)).toBe(false)
    expect(dartsDayRoomOn({ ...d, k: undefined }, at('2026-10-15', 20), false)).toBe(false)
  })
  it('in December with the Christmas room only from 14:00; without it, all day', () => {
    expect(dartsDayRoomOn(d, at('2026-12-10', 13, 59), true)).toBe(false)
    expect(dartsDayRoomOn(d, at('2026-12-10', 14), true)).toBe(true)
    expect(dartsDayRoomOn(d, at('2026-12-10', 9), false)).toBe(true)
  })
})

describe('the sign under the board', () => {
  it('names the tournament running today, the Premier League with its night, else "Darts night" from 18:00', () => {
    const days = ['2026-02-05', '2026-02-12', '2026-02-19', '2026-03-20']
    const pl = { code: 'p', start: '2026-02-05', end: '2026-05-28' }
    const uk = { code: 'u', start: '2026-03-20', end: '2026-03-22' }
    const d = withDays(days, { t: encodeWindows([pl, uk]) } as Darts)
    expect(dartsDaySign(d, at('2026-02-19', 19))).toBe('Premier League · Night 3')
    expect(dartsDaySign(d, at('2026-03-21', 10))).toBe('UK Open')
    const plain = withDays(['2026-10-15'])
    expect(dartsDaySign(plain, at('2026-10-15', 19, 30))).toBe('Darts night')
    expect(dartsDaySign(plain, at('2026-10-15', 12))).toBeNull()
  })
})

describe('the darts-day layout', () => {
  it('the scoreboard and its sign hang straight under the board, above the cabinet', async () => {
    const { underBoard, BOARD_Y, BOARD_RADIUS, CABINET, SCORE_H, SIGN_H } = await import('#/components/darts/DartsRoom')
    for (const scale of [1, 0.8]) {
      const u = underBoard(scale)
      expect(u.sign + SIGN_H / 2).toBeLessThan(BOARD_Y - BOARD_RADIUS * scale)
      expect(u.score + SCORE_H / 2).toBeLessThan(u.sign - SIGN_H / 2)
      expect(u.score - SCORE_H / 2).toBeGreaterThan(CABINET.h * scale)
    }
  })
  it('the plant never stands in front of the fireplace opening, and clear of the cabinet on a darts day', async () => {
    const { plantSpot } = await import('#/components/RoomExtras')
    const { CABINET } = await import('#/components/darts/DartsRoom')
    const w = 1.68
    const side = w / 2
    // the opening: 0.24 wide, its middle 0.34 right of the case
    const opening = [side + 0.22, side + 0.46]
    const withFire = plantSpot(w, { fireplace: true, dartsCorner: true, dayRoom: false })
    expect(withFire.at[1]).toBeGreaterThan(0.5) // on the mantel, above the opening's top (0.24)
    const day = plantSpot(w, { fireplace: false, dartsCorner: true, dayRoom: true })
    expect(day.at[0] - 0.25).toBeGreaterThan(side + CABINET.x + CABINET.w / 2)
    expect(day.at[0] - 0.25).toBeGreaterThan(opening[1])
  })
  it('on a Christmas darts night the Advent wreath moves from the mantel to the top of the trophy cabinet (Hanna, 30 November)', async () => {
    const { wreathPlaceOf } = await import('#/components/ChristmasRoom')
    const { cabinetTop } = await import('#/components/darts/DartsRoom')
    const d = withDays(['2026-12-10'])
    // as BookshelfScene draws it: on a darts day the fireplace steps aside (her setting stays on) and
    // the cabinet's top is handed to the Christmas room on a computer
    const place = (now: Date, portrait = false) => {
      const dayRoom = dartsDayRoomOn(d, now, true)
      return wreathPlaceOf({ portrait, fireplace: !dayRoom, cabinetTop: dayRoom && !portrait ? cabinetTop(1.68, false) : null, wreathShelf: portrait ? { x: -0.3, y: 0.47, z: 0.05 } : null })
    }
    expect(place(at('2026-12-10', 19, 30))).toBe('cabinet')
    expect(place(at('2026-12-10', 14))).toBe('cabinet')
    // before 14:00, and on a December day that isn't a darts day, the fireplace and its mantel stay
    expect(place(at('2026-12-10', 13, 59))).toBe('mantel')
    expect(place(at('2026-12-11', 19, 30))).toBe('mantel')
    // on an upright phone the cabinet isn't drawn: the wreath keeps its shelf spot
    expect(place(at('2026-12-10', 19, 30), true)).toBe('shelf')
  })
  it('wherever the trophy cabinet stands in the fireplace’s place, the wreath is on it and the stockings are put away (Hanna, 30 November)', async () => {
    const { cabinetInFireplaceSpot, christmasPieces, wreathPlaceOf } = await import('#/components/ChristmasRoom')
    const { cabinetTop } = await import('#/components/darts/DartsRoom')
    // her screenshot (30 November, 21:29, a very wide screen): her fireplace off and the day not
    // ticked as a darts day yet, so no day room; the cabinet still stood in the fireplace's place,
    // and the wreath went to the top of the case with the stockings hanging over the cabinet
    const d = withDays(['2026-11-29'])
    const now = at('2026-11-30', 21, 29)
    // as BookshelfScene works it out
    const scene = (fireplaceOn: boolean, portrait: boolean, dartsCorner = true) => {
      const dayRoom = dartsDayRoomOn(d, now, true)
      const fireplace = fireplaceOn && !dayRoom
      const onCabinet = cabinetInFireplaceSpot({ dartsCorner, portrait, fireplace })
      return { fireplace, portrait, cabinetTop: onCabinet ? cabinetTop(1.68, false) : null, dartsDay: dayRoom || onCabinet, wreathShelf: portrait ? { x: -0.3, y: 0.47, z: 0.05 } : null }
    }
    expect(dartsDayRoomOn(d, now, true)).toBe(false)
    expect(wreathPlaceOf(scene(false, false))).toBe('cabinet')
    const p = christmasPieces({ caseWidth: 1.68, caseHeight: 1.5, christmas: false, doorsOpen: 0, decorations: [], candles: 2, weatherWindow: true, ...scene(false, false) })
    const top = cabinetTop(1.68, false)
    expect(p.solid.find((x) => x.geometry.type === 'TorusGeometry')!.position![0]).toBeCloseTo(top[0], 5)
    const stockings = p.solid.filter((x) => x.color === '#ffffff' && x.geometry.type !== 'IcosahedronGeometry' && x.position![1] > 0.3 && x.position![1] < 0.7)
    expect(stockings).toHaveLength(0)
    // her fireplace on and no darts day: the fireplace stays, the cabinet beside it, the wreath on the mantel
    expect(wreathPlaceOf(scene(true, false))).toBe('mantel')
    // no darts corner: no cabinet, the wreath on top of the case as before
    expect(wreathPlaceOf(scene(false, false, false))).toBe('top')
    // an upright phone draws no darts corner: the wreath keeps its shelf spot
    expect(wreathPlaceOf(scene(false, true))).toBe('shelf')
  })
  it('in late November a ticked darts day has the darts corner all day (the 14:00 rule is December’s), so the wreath is on the cabinet', async () => {
    const { wreathPlaceOf } = await import('#/components/ChristmasRoom')
    const { cabinetTop } = await import('#/components/darts/DartsRoom')
    const d = withDays(['2026-11-30'])
    for (const hour of [9, 13, 14, 21]) {
      const dayRoom = dartsDayRoomOn(d, at('2026-11-30', hour), true)
      expect(dayRoom).toBe(true)
      expect(wreathPlaceOf({ portrait: false, fireplace: !dayRoom, cabinetTop: dayRoom ? cabinetTop(1.68, false) : null, wreathShelf: null })).toBe('cabinet')
    }
  })
  it('in December from 14:00 the wreath stands on the cabinet with all four candles in view, and the stockings are put away', async () => {
    const { christmasPieces } = await import('#/components/ChristmasRoom')
    const { cabinetTop } = await import('#/components/darts/DartsRoom')
    const { BATCH_2026 } = await import('#/lib/christmasBatches')
    const base = { caseWidth: 1.68, caseHeight: 1.5, christmas: true, doorsOpen: 10, decorations: BATCH_2026.decorations.slice(0, 10), candles: 2, fireplace: false, weatherWindow: true, portrait: false }
    const top = cabinetTop(1.68, false)
    const p = christmasPieces({ ...base, dartsDay: true, cabinetTop: top })
    const ring = p.solid.find((x) => x.geometry.type === 'TorusGeometry')!.position!
    expect(ring[0]).toBeCloseTo(top[0], 5)
    expect(ring[1]).toBeCloseTo(top[1] + 0.02, 5)
    const candles = p.solid.filter((x) => x.geometry.type === 'CylinderGeometry' && ['#b592e6', '#f293b5'].includes(x.color as string))
    expect(new Set(candles.map((c) => c.position![0].toFixed(3))).size).toBe(4)
    const lit = p.glow.filter((x) => x.geometry.type === 'LatheGeometry' && Math.abs(x.position![1] - (top[1] + 0.105)) < 0.01)
    expect(lit).toHaveLength(2)
    // the stockings (their white cuffs, hanging on the wall right of the case) are gone
    const stockings = (q: ReturnType<typeof christmasPieces>) => q.solid.filter((x) => x.color === '#ffffff' && x.geometry.type !== 'IcosahedronGeometry' && x.position![1] > 0.3 && x.position![1] < 0.7).length
    expect(stockings(p)).toBe(0)
    expect(stockings(christmasPieces({ ...base, fireplace: true }))).toBeGreaterThan(0)
    // on a phone the cabinet isn't drawn: the wreath keeps its shelf spot
    const phone = christmasPieces({ ...base, portrait: true, dartsDay: true, cabinetTop: null, wreathShelf: { x: -0.3, y: 0.47, z: 0.05 } })
    expect(phone.solid.find((x) => x.geometry.type === 'TorusGeometry')!.position![0]).toBe(-0.3)
  })
})

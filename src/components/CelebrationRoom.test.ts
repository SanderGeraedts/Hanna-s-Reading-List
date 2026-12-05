import { describe, expect, it } from 'vitest'
import type { RoomTouch } from '#/lib/celebrations'
import { celebrationPieces, shoeSpot } from './CelebrationRoom'
import { TREE_REACH, paint, treeSpot, wreathTopX } from './ChristmasRoom'
import { SHOE_DOG } from './dog/DogInRoom'
import { SHELF } from '#/lib/shelfLayout'

const ALL: RoomTouch[] = [
  'birthday',
  'valentine',
  'book-week',
  'easter',
  'world-book-day',
  'kings-day',
  'mothers-day',
  'fathers-day',
  'pride',
  'summer-start',
  'summer-holiday',
  'kinderboekenweek',
  'autumn-cosy',
  'halloween',
  'halloween-night',
  'sint-letter',
  'sint-shoe',
  'sint-surprise',
  'winter-start',
  'oliebollen',
  'fireworks',
]
const base = { caseWidth: 1.8, caseHeight: 1.9, portrait: false, fireplace: true }

describe('the celebration room', () => {
  it('draws nothing on an ordinary day', () => {
    const p = celebrationPieces({ ...base, touches: [] })
    expect(p.solid).toHaveLength(0)
    expect(p.glow).toHaveLength(0)
  })
  it('draws every touch into two merged geometries, small enough for the phone', () => {
    for (const touch of ALL) {
      for (const portrait of [false, true]) {
        const p = celebrationPieces({ ...base, portrait, touches: touch === 'sint-surprise' ? ['sint-shoe', touch] : [touch] })
        expect(p.solid.length + p.glow.length, touch).toBeGreaterThan(0)
        const solid = paint(p.solid)
        const glow = paint(p.glow)
        const verts = (solid?.getAttribute('position').count ?? 0) + (glow?.getAttribute('position').count ?? 0)
        expect(verts, touch).toBeLessThan(20000)
        solid?.dispose()
        glow?.dispose()
      }
    }
  })
  it('leaves the bunting off while the Christmas garland has the crown', () => {
    const plain = celebrationPieces({ ...base, touches: ['kings-day'] }).solid.length
    const xmas = celebrationPieces({ ...base, christmas: true, touches: ['kings-day'] }).solid.length
    expect(xmas).toBeLessThan(plain)
  })
  it('keeps the top of the case clear of the reading stack', () => {
    const stack = { left: -0.75, right: -0.3 }
    const p = celebrationPieces({ ...base, stack, touches: ['sint-letter'] })
    for (const piece of p.solid) {
      const x = piece.position![0]
      expect(x < stack.left - 0.03 || x > stack.right + 0.03).toBe(true)
    }
  })
  it('hangs the bunting in front of the crown moulding, which reaches 0.055 past the shelf (UX review)', () => {
    for (const touch of ['kings-day', 'pride', 'birthday'] as RoomTouch[]) {
      const flags = celebrationPieces({ ...base, touches: [touch] }).solid.filter((x) => x.rotation?.[0] === Math.PI)
      expect(flags.length, touch).toBeGreaterThan(5)
      for (const f of flags) expect(f.position![2], touch).toBeGreaterThan(SHELF.depth / 2 + 0.055)
    }
  })
  it('on an upright phone stands the crown and the rainbow books right of the stack, clear of the mug (UX review)', () => {
    const stack = { left: -0.75, right: -0.1 }
    for (const touch of ['kings-day', 'pride'] as RoomTouch[]) {
      const p = celebrationPieces({ ...base, caseWidth: 1.6, portrait: true, stack, mugX: 0.1, touches: [touch] })
      const top = p.solid.filter((x) => x.position![1] >= 1.97 && x.position![2] < 0)
      expect(top.length, touch).toBeGreaterThan(0)
      for (const x of top.map((x) => x.position![0])) {
        expect(x, touch).toBeGreaterThan(stack.right)
        expect(Math.abs(x - 0.1), touch).toBeGreaterThan(0.06)
        expect(x, touch).toBeLessThan(0.8)
      }
    }
  })
  it('floats the Halloween ghost clear of the reading stack (UX review)', () => {
    const stack = { left: -0.8, right: -0.35 }
    const ghost = celebrationPieces({ ...base, stack, touches: ['halloween'] }).solid.filter((x) => x.color === '#fbfaff')
    expect(ghost).toHaveLength(2)
    for (const g of ghost) expect(g.position![0]).toBeGreaterThan(stack.right + 0.05)
  })
  it('draws the pieces on top of the case 1.5 times their old size', () => {
    const letter = celebrationPieces({ ...base, touches: ['sint-letter'] }).solid
    expect(letter[0].scale).toEqual([1.5, 1.5, 1.5])
  })
  it('puts the Sinterklaas shoe by the fireplace, or on the floor without one', () => {
    const by = celebrationPieces({ ...base, touches: ['sint-shoe'] }).solid[0].position!
    expect(by[0]).toBeGreaterThan(base.caseWidth / 2)
    // without one, on the floor in front of the case's left foot, right of her dog's toys (its old
    // spot left of the case is where her bowl stands since the basket has the armchair's place)
    const floor = celebrationPieces({ ...base, fireplace: false, touches: ['sint-shoe'] }).solid[0].position!
    expect(floor[0]).toBeGreaterThan(-base.caseWidth / 2)
    expect(floor[1]).toBeLessThan(0.05)
    expect(floor[2]).toBeGreaterThan(SHELF.depth / 2)
  })

  it('on 5 December in the Christmas room the shoe and her dog beside it stand clear of the tree (Hanna, 5 December 2026)', () => {
    for (const caseWidth of [1.1, 1.4, 1.68]) {
      for (const o of [{ fireplace: true }, { fireplace: false }, { fireplace: false, dartsDay: true, cabinetTop: [caseWidth / 2 + 0.3, 0.6, -0.1] as [number, number, number] }]) {
        const shoe = shoeSpot({ caseWidth, christmas: true, ...o })
        const tree = treeSpot(caseWidth, 1.5, false)
        const treeLeft = tree.x - TREE_REACH * tree.k
        // the shoe (6 cm wide) and her dog (about 40 cm wide, sitting) both left of the tree's widest tier
        expect(shoe[0] + 0.03).toBeLessThan(treeLeft)
        expect(shoe[0] + SHOE_DOG[0] + 0.2).toBeLessThan(treeLeft)
        // on the floor in front of the case
        expect(shoe[1]).toBe(0)
        expect(shoe[2]).toBeGreaterThan(SHELF.depth / 2)
      }
    }
    // the rest of the year still by the fireplace
    expect(shoeSpot({ caseWidth: 1.4, fireplace: true })[0]).toBeGreaterThan(0.7)
  })
})

describe('the celebration room on a real phone case (UX review)', () => {
  it("finds the free stretch right of the mug on the demo's phone case (0.63 wide, stack and mug on top)", () => {
    const p = celebrationPieces({ caseWidth: 0.63, caseHeight: 3.55, portrait: true, fireplace: true, stack: { left: -0.278, right: 0.036 }, mugX: 0.091, touches: ['kings-day'] })
    const crown = p.solid.filter((x) => x.color === '#f28c28' && x.position![2] < 0)
    expect(crown.length).toBeGreaterThan(0)
    for (const c of crown) {
      expect(c.position![0]).toBeGreaterThan(0.091 + 0.05)
      expect(c.position![0]).toBeLessThan(0.315)
    }
  })
})

describe('the celebration room beside Christmas (tester)', () => {
  // the demo's phone case at 390: 0.63 wide, the reading stack on the left, the wreath on top, the little tree at the right
  const phone = { caseWidth: 0.63, caseHeight: 3.55, portrait: true, fireplace: true, christmas: true, wreath: true, stack: { left: -0.278, right: 0.036 }, stackTop: 0.2 }
  const top = phone.caseHeight + 0.08
  const tree = treeSpot(phone.caseWidth, phone.caseHeight, true)
  const wx = wreathTopX({ caseWidth: phone.caseWidth, stack: phone.stack })
  for (const touches of [['sint-letter'], ['sint-letter', 'sint-shoe'], ['sint-shoe', 'sint-surprise'], ['winter-start'], ['oliebollen'], ['birthday']] as RoomTouch[][]) {
    for (const mugX of [null, 0.091]) {
      it(`at 390 in December keeps ${touches.join(' + ')} clear of the tree and the wreath (mug ${mugX ?? 'elsewhere'})`, () => {
        const p = celebrationPieces({ ...phone, mugX, touches })
        const onTop = [...p.solid, ...p.glow].filter((x) => x.position![1] >= top - 0.001 && x.position![1] < top + 0.6)
        expect(onTop.length).toBeGreaterThan(0)
        for (const piece of onTop) {
          const [x, y] = piece.position!
          expect(Math.abs(x - tree.x), `${touches} near the tree`).toBeGreaterThan(0.06)
          expect(Math.abs(x - wx) > 0.09 || y > top + phone.stackTop - 0.001, `${touches} on the wreath`).toBe(true)
          // they stand on the reading stack's top book
          expect(y).toBeGreaterThanOrEqual(top + phone.stackTop - 0.001)
          expect(x).toBeGreaterThan(phone.stack.left)
          expect(x).toBeLessThan(phone.stack.right + 0.02)
        }
      })
    }
  }
  it('at 390 in December keeps the fireworks in the air above the little tree, never over it', () => {
    const sparks = celebrationPieces({ ...phone, touches: ['fireworks'] }).glow
    for (const g of sparks) expect(Math.abs(g.position![0] - tree.x) > 0.06 || g.position![1] > top + 0.86 * tree.k + 0.03).toBe(true)
  })
  it('on a computer with the wreath on top (no fireplace) keeps clear of it', () => {
    const stack = { left: -0.6, right: -0.3 }
    const desk = { caseWidth: 1.8, caseHeight: 1.9, portrait: false, fireplace: false, christmas: true, wreath: true, stack }
    const w = wreathTopX({ caseWidth: 1.8, stack })
    const p = celebrationPieces({ ...desk, touches: ['sint-letter', 'winter-start', 'oliebollen'] })
    for (const piece of p.solid.filter((x) => x.position![1] >= 1.98 && x.position![1] < 2.2)) expect(Math.abs(piece.position![0] - w)).toBeGreaterThan(0.09)
  })
  it('Sinterklaas: three felt Pieten on a computer (one on top, one climbing, one by the fireplace), one on an upright phone; the shoe’s morning gift', () => {
    const none = celebrationPieces({ ...base, touches: ['sint-letter'] }).solid.length
    const desk = celebrationPieces({ ...base, touches: ['sint-letter', 'sint-pieten'] }).solid.length - none
    const phone = celebrationPieces({ ...base, portrait: true, touches: ['sint-letter', 'sint-pieten'] }).solid.length - celebrationPieces({ ...base, portrait: true, touches: ['sint-letter'] }).solid.length
    expect(phone).toBeGreaterThan(10)
    expect(desk).toBeGreaterThan(phone * 2)
    // cheap: well under 100 pieces for all three
    expect(desk).toBeLessThan(100)
    const gift = celebrationPieces({ ...base, touches: ['sint-shoe', 'sint-gift'] }).solid.length
    const carrot = celebrationPieces({ ...base, touches: ['sint-shoe'] }).solid.length
    expect(gift).toBe(carrot + 2)
  })
  it('keeps the birthday balloons low, under the page header at 1280', () => {
    const p = celebrationPieces({ ...base, touches: ['birthday'] })
    const highest = Math.max(...p.solid.map((x) => x.position![1]))
    expect(highest - (base.caseHeight + 0.08)).toBeLessThan(0.25)
  })
})

import { readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crowdSize, grabBox, lawnPoint, onGrass } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { AREAS, MAX_AREA, cleanWalled, layTogether, newWalled, thingsIn, thingsOf } from '#/lib/walledAreas'
import type { AreaId, Walled } from '#/lib/walledAreas'
import type { Garden } from '#/lib/walledGarden'
import { boxAround, cardSpot, hangSpot, lowSpot } from './GardenAreas'
import { GardenGame } from './GardenGame'
import type { WalledPlay } from './useWalledGarden'

/** The walled garden's areas on the page: switching, moving, growing together and what is refused (T-0301). Made-up gardens. */

const rec = (code: string, area: AreaId, x: number, y: number) => `0mx00000.${code}${area}${x.toString(36).padStart(2, '0')}${y.toString(36).padStart(2, '0')}`
const make = (a: number, t: Record<string, string>, g = '--'.repeat(30)): Walled => cleanWalled({ a, b: { n: 1, o: 0, s: 1, g }, t })!
const many = (n: number, area: AreaId, code = 'b1') => Object.fromEntries(Array.from({ length: n }, (_, i) => [`n${area}${String(i).padStart(2, '0')}`, rec(code, area, (i * 37) % 101, (i * 61) % 101)]))

let view: GardenView = 'wide'
let now: Walled
let sent = 0
const onOld = vi.fn()
function Page({ start, state = 'areas', garden, cut }: { start: Walled; state?: WalledPlay['state']; garden?: Garden; cut?: boolean }) {
  const [w, setW] = useState(start)
  now = w
  const change: WalledPlay['change'] = (f) => {
    const next = f(now)
    if (typeof next === 'string') return next
    sent++
    setW((now = next))
    return null
  }
  return <GardenGame books={[]} days={['2026-12-05']} garden={garden} volume={0} onChange={onOld} walled={{ state, w, change, cut }} />
}
const open = (start: Walled, more: { state?: WalledPlay['state']; garden?: Garden } = {}) => {
  const page = render(<Page start={start} {...more} />)
  const point = { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y } } }
  Object.assign(document.querySelector('.wg-picture')!, { getScreenCTM: () => ({ inverse: () => ({}) }), createSVGPoint: () => ({ ...point }) })
  return page
}
const at = ([clientX, clientY]: number[], more = {}) => ({ clientX, clientY, pointerId: 1, button: 0, ...more })
const drag = (el: Element, from: number[], to: number[], more = {}) => {
  fireEvent.pointerDown(el, at(from, more))
  fireEvent.pointerMove(el, at(to, more))
  fireEvent.pointerUp(el, at(to, more))
}
/** The middle of a thing in the picture: what a finger holds. */
const middle = (code: string, x: number, y: number) => {
  const [p, b] = [lawnPoint(view, x, y), grabBox(view, code)]
  return [p.px, p.py + b.y + b.h / 2]
}
const said = () => screen.getByRole('status').textContent
const row = () => screen.queryByRole('group', { name: 'Areas' })
const thing = (name: string) => screen.getAllByRole('button', { name: new RegExp(`^${name}`) })[0]

beforeEach(() => {
  view = 'wide'
  sent = 0
  onOld.mockClear()
  vi.stubGlobal('matchMedia', () => ({ matches: view === 'tall', addEventListener: () => {}, removeEventListener: () => {} }))
  document.elementFromPoint = () => document.querySelector('.wg-picture')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'elementFromPoint')
  expect(onOld).not.toHaveBeenCalled()
})

describe('switching', () => {
  it('one area open: no arrows and no names, only what opens the orchard', () => {
    open(make(1, many(3, 'w')))
    expect(within(row()!).queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByText('Orchard: still closed')).toBeTruthy()
    expect(screen.getByText('The orchard opens when 12 more things stand in the walled garden.')).toBeTruthy()
  })

  it('names and arrows switch, the arrows go round and skip a closed area, and nothing is saved', () => {
    open(make(3, { ...many(2, 'w'), ...many(1, 'o', 'e2'), ...many(14, 'p') }))
    const name = (n: string) => within(row()!).getByRole('button', { name: n })
    expect(name('Walled garden').getAttribute('aria-pressed')).toBe('true')
    expect(within(row()!).queryByRole('button', { name: 'Meadow' })).toBeNull()
    expect(screen.getByText('The meadow opens when 1 more thing stands at the pond.')).toBeTruthy()
    fireEvent.click(name('Previous area: Pond'))
    expect(name('Pond').getAttribute('aria-pressed')).toBe('true')
    expect(said()).toBe('Pond, 14 things.')
    fireEvent.click(name('Next area: Walled garden'))
    fireEvent.click(name('Orchard'))
    expect(said()).toBe('Orchard, 1 thing.')
    expect(screen.getByRole('group', { name: 'The orchard: 1 things placed' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /: drag/ })).toHaveLength(1)
    expect(sent).toBe(0)
  })

  it('a swipe over empty ground goes on; one that starts on a thing moves the thing; up and down does nothing', () => {
    view = 'tall'
    open(make(2, { a1: rec('b1', 'w', 50, 50) }))
    const ground = document.querySelector('.wg-picture')!
    const touch = { pointerType: 'touch', isPrimary: true }
    drag(ground, [200, 200], [190, 60], touch)
    expect(said()).toBe('')
    drag(ground, [200, 200], [100, 210], touch)
    expect(said()).toBe('Orchard, nothing there yet.')
    expect(screen.getByText('Nothing stands here yet. Things from')).toBeTruthy()
    drag(ground, [100, 200], [200, 210], touch)
    expect(said()).toBe('Walled garden, 1 thing.')
    drag(thing('hive'), [150, 150], [60, 150], touch)
    expect(thingsIn(now, 'w')).toHaveLength(1)
    expect(thingsOf(now)[0].x).toBeLessThan(50)
  })

  it('a gate that opens says so, and nothing else moves', () => {
    const start = make(1, many(14, 'w'), 'e2' + '--'.repeat(29))
    open(start)
    fireEvent.click(screen.getByRole('button', { name: /column 1: hen/ }))
    fireEvent.click(screen.getByRole('button', { name: /Place the hen in the garden/ }))
    expect(said()).toBe('The hen is in the garden. Drag it to move it. A new gate is open: the orchard.')
    expect(now.t).toMatchObject(start.t)
    expect(within(row()!).getByRole('button', { name: 'Orchard' })).toBeTruthy()
  })
})

describe('to another area', () => {
  it('a tap picks a thing up, and it goes to a free spot in the area she chooses, which opens', () => {
    open(make(2, { a1: rec('e2', 'w', 50, 50), a2: rec('s4', 'o', 50, 58) }))
    fireEvent.click(thing('hen'))
    const move = screen.getByRole('group', { name: 'Move the hen' })
    expect(within(move).queryByRole('button', { name: 'Walled garden' })).toBeNull()
    expect(within(move).queryByRole('button', { name: 'Grow with its twin' })).toBeNull()
    fireEvent.click(within(move).getByRole('button', { name: 'Orchard' }))
    expect(thingsIn(now, 'o').map((t) => t.id)).toEqual(['a1', 'a2'])
    expect(now.t.a2).toBe(rec('s4', 'o', 50, 58))
    expect(said()).toBe('The hen is in the orchard now.')
    expect(screen.getByRole('group', { name: 'The orchard: 2 things placed' })).toBeTruthy()
    expect(document.activeElement!.getAttribute('data-placed')).toBe('a1')
  })

  it('to the pond: by its button, its name or "Place it" it stands on the grass, at the pond; a tap in the water is hers', () => {
    const t = Object.fromEntries(['b1', 'e2', 's4', 't4'].map((c, i) => [`a${i}`, rec(c, 'w', i * 30, 50)]))
    open(make(3, t, 'f5b1' + '--'.repeat(28)))
    for (const name of ['hive', 'hen', 'fountain']) {
      fireEvent.click(thing(name))
      fireEvent.click(screen.getByRole('button', { name: 'Pond' }))
      expect(said()).toBe(`The ${name} is at the pond now.`)
      fireEvent.click(screen.getByRole('button', { name: 'Walled garden' }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Pond' }))
    fireEvent.click(screen.getByRole('button', { name: /Row 1, column 1: / }))
    fireEvent.click(screen.getByRole('button', { name: /^🌳 Place the .* at the pond$/ }))
    const there = thingsIn(now, 'p')
    expect(there).toHaveLength(4)
    for (const p of there) expect(onGrass(p.code, p), JSON.stringify(p)).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Row 1, column 2: hive/ }))
    const { px, py } = lawnPoint('wide', 50, 50)
    fireEvent.click(document.querySelector('.wg-picture')!, { clientX: px, clientY: py })
    expect(thingsIn(now, 'p').filter((p) => !onGrass(p.code, p))).toMatchObject([{ code: 'b1', x: 50, y: 50 }])
    // and what stood there stays where it was
    for (const p of there) expect(thingsIn(now, 'p')).toContainEqual(p)
  })

  it('dropped on an area’s name it goes there too; put down again, or with Escape, nothing changes', () => {
    open(make(2, { a1: rec('e2', 'w', 50, 50) }))
    fireEvent.keyDown(thing('hen'), { key: 'Enter' })
    fireEvent.keyDown(thing('hen'), { key: 'Escape' })
    fireEvent.keyDown(thing('hen'), { key: ' ' })
    fireEvent.click(screen.getByRole('button', { name: 'Leave it here' }))
    expect(sent).toBe(0)
    document.elementFromPoint = () => row()!.querySelector('[data-area="o"]')
    drag(thing('hen'), [100, 100], [300, 500])
    expect(thingsIn(now, 'o')).toHaveLength(1)
  })

  it('a full area refuses it with a line, and it stays where it is', () => {
    open(make(2, { a1: rec('e2', 'o', 50, 50), ...many(MAX_AREA, 'w') }))
    fireEvent.click(within(row()!).getByRole('button', { name: 'Orchard' }))
    fireEvent.click(thing('hen'))
    fireEvent.click(screen.getByRole('button', { name: 'Walled garden' }))
    expect(said()).toBe('The walled garden is full: 60 things stand there. Choose another area, or grow two of a kind together to make room.')
    expect(thingsIn(now, 'o')).toHaveLength(1)
    expect(sent).toBe(0)
  })
})

describe('growing further', () => {
  const two = () => make(1, { a1: rec('b1', 'w', 20, 20), a2: rec('b1', 'w', 70, 70), a3: rec('e2', 'w', 40, 90) })
  const onTwin = () => {
    const from = middle('b1', 20, 20)
    drag(thing('hive'), from, middle('b1', 70, 70))
  }

  it('dropped on its twin it asks first; keeping both, ×, Escape or a press beside it changes nothing', () => {
    open(two())
    const ways = [
      () => fireEvent.click(screen.getByRole('button', { name: 'Keep both' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Close' })),
      () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' }),
      () => fireEvent.pointerDown(document.body),
    ]
    for (const way of ways) {
      onTwin()
      const card = screen.getByRole('dialog', { name: 'Grow these together?' })
      expect(card.textContent).toContain("Two hives become one bee house. They can't be parted again.")
      expect(document.activeElement!.textContent).toBe('Keep both')
      // it hangs over its twin, and stands nowhere else
      expect(document.querySelectorAll('.wg-hangs')).toHaveLength(1)
      expect(screen.getAllByRole('button', { name: /^hive/ })).toHaveLength(1)
      way()
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(screen.getAllByRole('button', { name: /^hive/ })).toHaveLength(2)
      expect(document.activeElement!.getAttribute('data-placed')).toBe('a1')
    }
    expect(sent).toBe(0)
  })

  it('the back button keeps both too, and she stays in the garden', async () => {
    // what the pop-ups of the tests before did to the history settles first
    const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 60)))
    await settle()
    window.history.pushState({ __TSR_key: 'garden', __TSR_index: 5 }, '', '/?view=games')
    open(two())
    onTwin()
    await settle()
    window.history.back()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getAllByRole('button', { name: /^hive/ })).toHaveLength(2)
    expect([sent, said()]).toEqual([0, 'Both hives stay.'])
  })

  it('the round book button steps aside while it is asked: on a phone it lay over "Keep both"', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    expect(css).toMatch(/body:has\(\.wg-ask\) \.quick-fab,[^{}]*\{\s*display: none;/)
    open(two())
    onTwin()
    expect(document.body.matches(':has(.wg-ask)')).toBe(true)
  })

  it('yes: one bee house where the twin stood, and the hen keeps her spot', () => {
    open(two())
    onTwin()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, grow them' }))
    expect(thingsOf(now)).toEqual([
      { id: 'a3', code: 'e2', area: 'w', x: 40, y: 90 },
      { id: 'ga1+a2', code: 'b2', area: 'w', x: 70, y: 70 },
    ])
    expect(said()).toBe('Two hives grew into one bee house.')
    expect(document.activeElement!.getAttribute('aria-label')).toMatch(/^bee house/)
  })

  it('a hen that has walked a little is her twin where she sees it', () => {
    open(two())
    document.querySelector('[data-placed="a2"] .wg-grab')!.getBoundingClientRect = () => new DOMRect(600, 600, 40, 40)
    drag(thing('hive'), middle('b1', 20, 20), [635, 605])
    expect(screen.getByRole('dialog', { name: 'Grow these together?' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep both' }))
    drag(thing('hive'), middle('b1', 20, 20), middle('b1', 70, 70))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('by keyboard: G on a thing with a twin, or its button once it is picked up', () => {
    open(two())
    fireEvent.keyDown(thing('hen'), { key: 'g' })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(thing('hive'), { key: 'g' })
    fireEvent.click(screen.getByRole('button', { name: 'Keep both' }))
    fireEvent.click(thing('hive'))
    fireEvent.click(screen.getByRole('button', { name: 'Grow with its twin' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, grow them' }))
    expect(thingsOf(now)).toHaveLength(2)
  })

  it('one from the board onto its twin asks too; kept, it stays on the board', () => {
    open(make(1, { a2: rec('b1', 'w', 70, 70) }, 'b1' + '--'.repeat(29)))
    const cell = screen.getByRole('button', { name: /column 1: hive/ })
    drag(cell, [0, 0], middle('b1', 70, 70))
    fireEvent.click(screen.getByRole('button', { name: 'Keep both' }))
    expect(sent).toBe(0)
    expect(screen.getByRole('button', { name: /column 1: hive/ })).toBe(document.activeElement)
    drag(cell, [0, 0], middle('b1', 70, 70))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, grow them' }))
    expect(thingsOf(now).map((t) => t.code)).toEqual(['b2'])
    expect(now.b.g).toBe('--'.repeat(30))
  })

  it('next to its twin it is only moved, and a grown thing grows no further', () => {
    open(make(1, { a1: rec('b2', 'w', 20, 20), a2: rec('b2', 'w', 70, 70) }))
    drag(thing('bee house'), middle('b2', 20, 20), middle('b2', 70, 70))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(thingsOf(now)).toHaveLength(2)
    cleanup()
    open(two())
    drag(thing('hive'), middle('b1', 20, 20), middle('b1', 55, 70))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(sent).toBe(2)
  })

  it('two are seen during the question, also when it was dropped right on its twin or is asked from far away', () => {
    for (const v of ['wide', 'tall'] as const)
      for (const code of ['b1', 'e2', 's4', 't4', 'f5'])
        for (let x = 0; x <= 100; x += 10) {
          const onto = lawnPoint(v, x, 50)
          const { w } = grabBox(v, code)
          for (const [dx, dy] of [[0, 0], [3, 2], [-6, 0], [200, 40], [-200, -60]]) {
            const p = hangSpot(v, code, { px: onto.px + dx, py: onto.py + dy }, onto, { px: 0 }, 1)
            const off = Math.abs(p.px - onto.px)
            expect(off >= w * 0.4 && off <= w).toBe(true)
            expect(p.px - w / 2).toBeGreaterThanOrEqual(-1)
          }
        }
    expect(hangSpot('wide', 'b1', { px: 230, py: 150 }, { px: 200, py: 150 }, { px: 0 }, 1)).toEqual({ px: 230, py: 150 })
  })

  it('the question never covers the two, wherever they stand; where it doesn’t fit it goes under the picture', () => {
    let beside = 0
    for (const code of ['b1', 'e2', 's4', 't4', 'f5'])
      for (let x = 0; x <= 100; x += 10)
        for (let y = 0; y <= 100; y += 10) {
          const p = lawnPoint('wide', x, y)
          const around = boxAround('wide', code, [p, { px: p.px + 15, py: p.py - 12 }], 1)
          const spot = cardSpot('wide', around, 720 / 400)
          expect(cardSpot('tall', around, 366 / 288)).toBeNull()
          if (!spot) continue
          beside++
          const [l, t] = [(spot.left / 100) * 400, (spot.top / 100) * 260]
          const [w, h] = [322 / 1.8, 200 / 1.8]
          expect(l < around.r && l + w > around.l && t < around.b && t + h > around.t).toBe(false)
          expect(l >= 0 && t >= 0 && l + w <= 400 && t + h <= 260).toBe(true)
        }
    expect(beside).toBeGreaterThan(300)
  })

  it('in a low window it comes right under the two instead of under the picture, so all of it fits (T-0315)', () => {
    // 1024 x 500: a picture of 543 px, 370 px between the header and the bottom
    const [dot, room] = [543 / 400, 370]
    const around = boxAround('wide', 'b1', [lawnPoint('wide', 20, 2), lawnPoint('wide', 35, 5)], 1)
    expect(cardSpot('wide', around, dot)).toBeNull()
    const spot = lowSpot('wide', around, dot, room, 440)!
    const [left, top] = [(spot.left / 100) * 543, (spot.top / 100) * 260 * dot]
    expect(top).toBeGreaterThan(around.b * dot)
    expect(top + 200 - around.t * dot).toBeLessThan(room)
    expect(left >= 0 && left + 322 <= 543).toBe(true)
    // room enough: it stays under the picture, as it was
    expect(lowSpot('wide', around, dot, 900, 440)).toBeNull()
    expect(lowSpot('tall', boxAround('tall', 'b1', [lawnPoint('tall', 20, 60)], 1), 366 / 288, 660, 4)).toBeNull()
    // a garden narrower than the question: out over the board, never past the window's edge
    expect((lowSpot('wide', around, 220 / 400, 900, 440)!.left / 100) * 220).toBeCloseTo(220 - 322)
    expect((lowSpot('wide', around, 220 / 400, 900, 50)!.left / 100) * 220).toBeCloseTo(-50)
  })

  it('on the narrowest phone it stays inside the window (T-0315)', () => {
    const css = readFileSync('src/styles.css', 'utf8').replaceAll('\r\n', '\n')
    expect(/\n\.wg-ask-beside \{[^}]*\}/.exec(css)![0]).toContain('max-width: calc(100vw - 16px)')
    // 320 px wide: a picture of 296 px, 12 px from the edge
    const dot = 296 / 288
    const spot = lowSpot('tall', boxAround('tall', 'b1', [lawnPoint('tall', 0, 2), lawnPoint('tall', 12, 5)], 1), dot, 300, 4)!
    const left = 12 + (spot.left / 100) * 296
    expect(left).toBeGreaterThanOrEqual(8)
    expect(left + (320 - 16)).toBeLessThanOrEqual(320 - 8)
  })

  it('and the page scrolls until the two and the question are in sight', () => {
    const high = window.innerHeight
    window.innerHeight = 500
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const [t, b] = this.matches('.wg-ask') ? [100, 300] : this.matches('.wg-hangs, .wg-asked') ? [-60, 20] : [0, 0]
      return { top: t, bottom: b, height: b - t, left: 0, right: 0, width: 0, x: 0, y: t, toJSON: () => null }
    })
    const page = render(<div className="scrolls" style={{ overflowY: 'auto' }}><Page start={make(1, { a1: rec('b1', 'w', 20, 2), a2: rec('b1', 'w', 35, 5) })} /></div>)
    const box = page.container.querySelector('.scrolls')!
    box.scrollTop = 400
    fireEvent.keyDown(thing('hive'), { key: 'g' })
    expect(document.querySelector('.wg-asked')).toBeTruthy()
    // the two began 60 px above the window: 68 back
    expect(box.scrollTop).toBe(332)
    window.innerHeight = high
    vi.restoreAllMocks()
  })
})

describe('full, empty and not read yet', () => {
  it('why it didn’t go is brought into sight', async () => {
    const seen: unknown[] = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      seen.push(this.textContent)
    })
    open(make(1, many(MAX_AREA, 'w'), 'e2' + '--'.repeat(29)))
    fireEvent.click(screen.getByRole('button', { name: /column 1: hen/ }))
    fireEvent.click(screen.getByRole('button', { name: /Place the hen/ }))
    await waitFor(() => expect(seen).toEqual([expect.stringMatching(/^The walled garden is full/)]))
    vi.restoreAllMocks()
  })

  it('"Place it" with a full area says why, and it stays on the board', () => {
    open(make(1, many(MAX_AREA, 'w'), 'e2' + '--'.repeat(29)))
    fireEvent.click(screen.getByRole('button', { name: /column 1: hen/ }))
    fireEvent.click(screen.getByRole('button', { name: /Place the hen/ }))
    expect(said()).toBe('The walled garden is full: 60 things stand there. Grow two of a kind together to make room.')
    expect(screen.getByRole('button', { name: /column 1: hen/ })).toBeTruthy()
    expect(sent).toBe(0)
  })

  it('the garden as it was, when the live server keeps no areas: full says so too, and nothing is saved', () => {
    const garden: Garden = { s: 1, o: 13, g: 'e2' + '--'.repeat(29), p: Array.from({ length: 60 }, (_, i) => `b1@${(i * 37) % 101},${(i * 61) % 101}`) }
    open(newWalled(), { state: 'old', garden })
    fireEvent.click(screen.getByRole('button', { name: /column 1: hen/ }))
    fireEvent.click(screen.getByRole('button', { name: /Place the hen/ }))
    expect(said()).toBe('The garden is full: 60 things stand there.')
    expect(screen.getByRole('button', { name: /column 1: hen/ })).toBeTruthy()
    expect(row()).toBeNull()
    expect([sent, onOld.mock.calls.length]).toEqual([0, 0])
  })

  it('from 25 things they are a little smaller, their buttons still 44 px on a phone, and it says where there is room', () => {
    expect([24, 25].map(crowdSize)).toEqual([1, 0.85])
    open(make(2, many(24, 'w', 'f5')))
    const size = () => Number(document.querySelector('.wg-placed .wg-grab')!.getAttribute('height'))
    const was = size()
    expect(screen.queryByText(/getting full/)).toBeNull()
    cleanup()
    open(make(2, many(25, 'w', 'f5')))
    expect(size()).toBeCloseTo(was * 0.85)
    expect(screen.getByText('It is getting full here. Things can also stand in the orchard.')).toBeTruthy()
    // 366 px for 288 parts
    for (const code of ['b1', 'e2']) expect((grabBox('tall', code, 0.85).w * 366) / 288).toBeGreaterThanOrEqual(44)
  })

  it('opens empty and fills later, in the area she looks at', () => {
    const page = open(newWalled(), { state: 'waiting' })
    expect(screen.getByText(/Your garden is being fetched/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Open a packet/ })).toBeNull()
    expect(row()).toBeNull()
    page.rerender(<Page start={newWalled()} state="waiting" cut />)
    expect(screen.queryByText(/being fetched/)).toBeNull()
    expect(screen.getByText(/Your garden can't be fetched right now/)).toBeTruthy()
    page.rerender(<Page key="in" start={layTogether(make(4, many(3, 'w')), undefined)} />)
    expect(screen.getAllByRole('button', { name: /^hive/ })).toHaveLength(3)
    expect(within(row()!).getAllByRole('button')).toHaveLength(AREAS.length + 2)
    expect(screen.getByRole('button', { name: /Open a packet/ })).toBeTruthy()
  })

  it('before her account’s garden was read she can look, and nothing can be changed', () => {
    open(make(1, { a1: rec('b1', 'w', 20, 20), a2: rec('b1', 'w', 70, 70) }, 'f0f0' + '--'.repeat(28)), { state: 'waiting' })
    drag(thing('hive'), [10, 10], [300, 200])
    fireEvent.keyDown(thing('hive'), { key: 'ArrowRight' })
    fireEvent.keyDown(thing('hive'), { key: 'g' })
    fireEvent.click(thing('hive'))
    const seed = screen.getByRole('button', { name: /column 1: seed/ })
    drag(seed, [0, 0], [90, 90])
    fireEvent.click(seed)
    expect(sent).toBe(0)
    expect(document.querySelector('.wg-selected, .wg-picked')).toBeNull()
  })
})

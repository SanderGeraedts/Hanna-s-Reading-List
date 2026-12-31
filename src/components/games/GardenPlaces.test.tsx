import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lawnPoint } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { readPlaced } from '#/lib/walledGarden'
import type { Garden } from '#/lib/walledGarden'
import { GardenGame } from './GardenGame'

/** Dragging and drawing in the walled garden's new picture change nothing in what is saved but the spot (T-0280, D-0172). */

const P = ['e2@50,80', 'f5@50,20', 's4@0,0', 'b1@100,100']
const start = (p = P, g = '--'.repeat(30)): Garden => ({ s: 5, o: 3, g, p })
let view: GardenView = 'wide'
const saves = vi.fn()
let now: Garden
function Page({ garden }: { garden: Garden }) {
  const [g, setG] = useState<Garden | undefined>(garden)
  now = g!
  return <GardenGame books={[]} days={[]} garden={g} volume={0} onChange={(f) => { saves(); setG(f) }} />
}
beforeEach(() => {
  view = 'wide'
  saves.mockClear()
  vi.stubGlobal('matchMedia', () => ({ matches: view === 'tall', addEventListener: () => {}, removeEventListener: () => {} }))
  document.elementFromPoint = () => document.querySelector('.wg-picture')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'elementFromPoint')
})
/** The screen is the drawing, dot for dot. */
const open = (page: ReactElement) => {
  render(page)
  const point = { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y } } }
  Object.assign(document.querySelector('.wg-picture')!, { getScreenCTM: () => ({ inverse: () => ({}) }), createSVGPoint: () => ({ ...point }) })
}
const drag = (el: Element, ...path: [number, number][]) => {
  const at = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, pointerId: 1, button: 0 })
  fireEvent.pointerDown(el, at(path[0]))
  for (const p of path.slice(1)) fireEvent.pointerMove(el, at(p))
  fireEvent.pointerUp(el, at(path.at(-1)!))
}

describe.each(['wide', 'tall'] as const)('the garden on its %s picture', (which) => {
  beforeEach(() => {
    view = which
  })

  it('opening it saves nothing', () => {
    open(<Page garden={start()} />)
    expect(document.querySelectorAll('.wg-placed')).toHaveLength(4)
    expect(saves).not.toHaveBeenCalled()
  })

  it('a thing picked up and put back saves nothing; put elsewhere it alone gets a new spot', () => {
    open(<Page garden={start()} />)
    const hen = screen.getByRole('button', { name: /^hen/ })
    drag(hen, [100, 100], [160, 60], [100, 100])
    expect(saves).not.toHaveBeenCalled()
    const [a, b] = [lawnPoint(view, 50, 80), lawnPoint(view, 20, 35)]
    drag(hen, [100, 100], [100 + b.px - a.px, 100 + b.py - a.py])
    expect(now.p).toEqual(['e2@20,35', ...P.slice(1)])
  })

  it('dropped far over an edge it stands at the lawn’s edge', () => {
    open(<Page garden={start()} />)
    drag(screen.getByRole('button', { name: /^hen/ }), [100, 100], [-900, -900])
    expect(now.p[0]).toBe('e2@0,0')
  })

  it('the nearest stands in front, also after the arrow keys, which move the thing they are on', () => {
    open(<Page garden={start(['e2@50,50', 'f5@50,51'])} />)
    const order = () => [...document.querySelectorAll('.wg-placed')].map((e) => e.getAttribute('aria-label')!.split(':')[0])
    expect(order()).toEqual(['hen', 'flower arch'])
    const hen = screen.getByRole('button', { name: /^hen/ })
    hen.focus()
    fireEvent.keyDown(hen, { key: 'ArrowDown' })
    expect(order()).toEqual(['flower arch', 'hen'])
    expect(now.p).toEqual(['e2@50,53', 'f5@50,51'])
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(now.p).toEqual(['e2@53,53', 'f5@50,51'])
  })

  it('something new comes from the board to where she taps', () => {
    open(<Page garden={start([], 'e2' + '--'.repeat(29))} />)
    expect(screen.getByText('Grow something big to place here')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /column 1: hen/ }))
    const at = lawnPoint(view, 30, 60)
    fireEvent.click(document.querySelector('.wg-picture')!, { clientX: at.px, clientY: at.py })
    expect(now.p).toEqual(['e2@30,60'])
  })

  it('"Place it" moves nothing that stands there, and by keyboard the focus goes to the new thing', () => {
    // where the hive used to go, right behind this fountain
    open(<Page garden={start(['s4@62,60'], 'b1' + '--'.repeat(29))} />)
    fireEvent.click(screen.getByRole('button', { name: /column 1: hive/ }))
    fireEvent.click(screen.getByRole('button', { name: /Place the hive/ }), { detail: 0 })
    expect(now.p).toHaveLength(2)
    expect(now.p[0]).toBe('s4@62,60')
    expect(now.p[1]).toMatch(/^b1@\d+,\d+$/)
    expect(document.activeElement!.getAttribute('aria-label')).toMatch(/^hive: drag/)
  })

  it('a tap on a thing that stands there puts the picked-up one beside it; without one it does nothing', () => {
    open(<Page garden={start(['s4@50,58'], 'b1f0' + '--'.repeat(28))} />)
    const fountain = () => screen.getByRole('button', { name: /^fountain/ })
    fireEvent.click(fountain())
    expect(saves).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /column 2: seed/ }))
    fireEvent.click(fountain())
    expect(saves).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toContain('can grow more first')
    fireEvent.click(screen.getByRole('button', { name: /column 2: seed/ }))
    fireEvent.click(screen.getByRole('button', { name: /column 1: hive/ }))
    const at = lawnPoint(view, 50, 50)
    fireEvent.click(fountain(), { clientX: at.px, clientY: at.py })
    expect(now.p[0]).toBe('s4@50,58')
    const { x, y } = readPlaced(now.p[1])!
    expect(Math.hypot(x - 50, y - 50)).toBeGreaterThan(5)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import * as THREE from 'three'

// the canvas without WebGL: RoomTaps with one book in view, and the page's own events
const three = vi.hoisted(() => ({ state: null as unknown }))
vi.mock('@react-three/fiber', () => ({ useThree: (pick: (s: unknown) => unknown) => pick({ get: () => three.state }), useFrame: () => {} }))
const { RoomTaps } = await import('./RoomTaps')

let canvas: HTMLCanvasElement
let button: HTMLButtonElement
const pressed = vi.fn()
const opened = vi.fn()
let at = 1000

beforeEach(() => {
  canvas = document.body.appendChild(document.createElement('canvas'))
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400 }) as DOMRect
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10)
  camera.position.z = 2
  camera.updateMatrixWorld()
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.1))
  book.userData.bookId = 'a'
  Object.assign(book, { __r3f: { handlers: { onPointerDown: () => {} } } })
  book.updateMatrixWorld()
  three.state = { camera, gl: { domElement: canvas }, internal: { interaction: [book] } }
  button = document.createElement('button')
  for (const t of ['pointerdown', 'mousedown', 'click']) button.addEventListener(t, () => pressed(t))
  // her book's panel: there as soon as the book opens, its button right under the finger
  opened.mockImplementation(() => document.body.append(button))
  at += 5000
  render(<RoomTaps on reduced={{ current: false }} onOpen={opened} />)
})
afterEach(() => {
  cleanup()
  canvas.remove()
  button.remove()
  vi.clearAllMocks()
})

const send = (to: Element, type: string, x: number, o: { t?: number; detail?: number; kind?: string; id?: number } = {}) => {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 200, detail: o.detail ?? 1 })
  Object.defineProperties(e, { timeStamp: { value: o.t ?? at }, pointerId: { value: o.id ?? 1 }, pointerType: { value: o.kind ?? 'touch' } })
  act(() => void to.dispatchEvent(e))
}
/** what a browser sends for one tap of a finger: the mouse events and the click only after letting go, to what is there then */
const tap = (from: Element, x: number, o: { t?: number; kind?: string } = {}) => {
  send(from, 'pointerdown', x, o)
  send(from, 'pointerup', x, o)
  const to = button.isConnected ? button : from
  for (const t of ['mousedown', 'mouseup', 'click']) send(to, t, x, o)
}
/** beside the book, which ends about 28 px right of the middle */
const BESIDE = 235

describe('a tap in the room never presses what it opens (T-0287)', () => {
  it.each(['touch', 'pen'])('beside a book (%s): the book opens, and the same tap’s click reaches nothing of the panel, however late it comes', (kind) => {
    send(canvas, 'pointerdown', BESIDE, { kind })
    send(canvas, 'pointerup', BESIDE, { kind })
    expect(opened).toHaveBeenCalledWith('a')
    for (const t of ['mousedown', 'mouseup', 'click']) send(button, t, BESIDE, { t: at + 4000 })
    expect(pressed).not.toHaveBeenCalled()
    // her next press is hers
    tap(button, BESIDE, { t: at + 5000 })
    expect(pressed.mock.calls.flat()).toEqual(['pointerdown', 'mousedown', 'click'])
  })
  it('on a book or a thing that opens by its own handler: the same', () => {
    canvas.addEventListener('pointerup', () => document.body.append(button))
    tap(canvas, 200)
    expect(button.isConnected).toBe(true)
    expect(pressed).not.toHaveBeenCalled()
  })
  it('the second tap of a double one lands on the panel and does nothing, and neither does a third; the next press does', () => {
    tap(canvas, BESIDE)
    tap(button, BESIDE + 5, { t: at + 200 })
    tap(button, BESIDE, { t: at + 1100 })
    expect(pressed).not.toHaveBeenCalled()
    tap(button, BESIDE, { t: at + 2200 })
    expect(pressed).toHaveBeenCalledWith('click')
  })
  it('the second tap doesn’t move a slider either, which goes by the touch itself, nor does the finger that stays down; a scroll and the next touch do', () => {
    const slider = Object.assign(document.createElement('input'), { type: 'range' })
    const text = document.createElement('p')
    const seen = vi.fn()
    for (const t of ['touchstart', 'touchmove']) slider.addEventListener(t, seen)
    /** whether the browser may still do its own thing with it */
    const touch = (to: Element, type: string) => to.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))
    tap(canvas, BESIDE)
    document.body.append(slider, text)
    send(slider, 'pointerdown', BESIDE, { t: at + 300 })
    expect([touch(slider, 'touchstart'), touch(slider, 'touchmove')]).toEqual([false, false])
    expect(seen).not.toHaveBeenCalled()
    touch(slider, 'touchend')
    // a scroll that begins on the panel's words at the same place goes on
    send(text, 'pointerdown', BESIDE, { t: at + 600 })
    expect(touch(text, 'touchstart')).toBe(true)
    send(slider, 'pointerdown', BESIDE, { t: at + 1700 })
    expect([touch(slider, 'touchstart'), touch(slider, 'touchmove')]).toEqual([true, true])
    expect(seen).toHaveBeenCalledTimes(2)
    slider.remove()
    text.remove()
  })
  it('a miss just beside a button that was there already, and then the button itself, is no double tap', () => {
    button.getClientRects = () => [{}] as unknown as DOMRectList
    document.body.append(button)
    send(canvas, 'pointerdown', 390)
    send(canvas, 'pointerup', 390)
    send(canvas, 'click', 390)
    tap(button, 395, { t: at + 200 })
    expect(pressed).toHaveBeenCalledWith('click')
  })
  it('a press somewhere else right after, the keyboard and a screen reader get through', () => {
    tap(canvas, BESIDE)
    send(button, 'click', 0, { detail: 0 })
    expect(pressed.mock.calls).toEqual([['click']])
    tap(button, BESIDE + 80, { t: at + 100 })
    expect(pressed).toHaveBeenCalledTimes(4)
  })
  it('a hold, a pinch and a cancelled press open nothing beside a book, and leave the next press alone', () => {
    send(canvas, 'pointerdown', BESIDE)
    send(canvas, 'pointerup', BESIDE, { t: at + 700 })
    send(canvas, 'pointerdown', BESIDE, { id: 1, t: at + 2000 })
    send(canvas, 'pointerdown', BESIDE + 40, { id: 2, t: at + 2010 })
    send(canvas, 'pointerup', BESIDE + 40, { id: 2, t: at + 2050 })
    send(canvas, 'pointerup', BESIDE, { id: 1, t: at + 2060 })
    send(canvas, 'pointerdown', BESIDE, { t: at + 3000 })
    send(canvas, 'pointercancel', BESIDE, { t: at + 3050 })
    expect(opened).not.toHaveBeenCalled()
    document.body.append(button)
    tap(button, BESIDE, { t: at + 4000 })
    expect(pressed).toHaveBeenCalledWith('click')
  })
})

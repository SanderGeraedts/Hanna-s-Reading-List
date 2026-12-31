import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '#/lib/creatures/days'
import type { Book } from '#/lib/library'
import type { MovingSheep } from './SheepStage'

/** When the Night page lets its front five move, and when the pictures do it all (T-0276 Design §6 and §7). */

interface StageProps {
  movers: readonly MovingSheep[]
  jumper: string | null
  paused: boolean
  onReady: () => void
  onLost: () => void
}
const stage = vi.hoisted(() => ({ props: null as unknown, loaded: 0, fails: false, has3d: true }))
vi.mock('./SheepStage', () => {
  stage.loaded++
  if (stage.fails) throw new Error('offline')
  return {
    SheepStage: (props: unknown) => {
      stage.props = props
      return <div className="night-sheep-stage" />
    },
  }
})
vi.mock('../creatures/pageHooks', async (load) => ({ ...(await load<object>()), webglAvailable: () => stage.has3d }))

const { NIGHT_JUMP_KEY, NightPage } = await import('./NightPage')
;(await import('./sheepArrive.testing')).sheepArrive()

const TODAY = '2026-12-29'
const book = (n: number): Book => ({
  id: 'a',
  title: 'Sleep a',
  authors: [],
  color: '#335',
  status: 'reading',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(Array.from({ length: n }, (_, i) => [addDays(TODAY, -1 - i), 0.1])),
})
const matching = (...queries: string[]) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: queries.some((x) => q.includes(x)), addEventListener() {}, removeEventListener() {} }))
const wait = () => act(() => new Promise((r) => setTimeout(r, 350)))
const props = () => stage.props as StageProps
const live = (c: HTMLElement) => c.querySelectorAll('.night-sheep-picture.live').length

beforeEach(() => {
  vi.resetModules()
  localStorage.setItem(NIGHT_JUMP_KEY, TODAY)
  Object.assign(stage, { props: null, loaded: 0, fails: false, has3d: true })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the moving five on the Night page', () => {
  it('shows pictures first, and lets the five in front make way once the sheep themselves are there', async () => {
    const { container } = render(<NightPage books={[book(20)]} today={TODAY} />)
    expect(stage.props).toBeNull()
    await wait()
    expect(props().movers).toHaveLength(5)
    expect(live(container)).toBe(0)
    act(() => props().onReady())
    expect(live(container)).toBe(5)
    // every sheep is still a button with a name
    expect(container.querySelectorAll('.night-stage-wrap .night-sheep[role="button"][aria-label]')).toHaveLength(20)
    fireEvent.click(screen.getByRole('button', { name: 'The fence: let the newest sheep jump again' }))
    expect(props().movers).toHaveLength(5)
    expect(props().jumper).toBe('2026-12-28')
    expect(live(container)).toBe(5)
  })

  it('brings the pictures back for good when the 3D is lost', async () => {
    const { container } = render(<NightPage books={[book(20)]} today={TODAY} />)
    await wait()
    act(() => props().onReady())
    act(() => props().onLost())
    expect(live(container)).toBe(0)
    expect(container.querySelector('.night-sheep-stage')).toBeNull()
    await wait()
    expect(container.querySelector('.night-sheep-stage')).toBeNull()
    expect(container.querySelectorAll('.night-stage-wrap .night-sheep image.night-sheep-awake')).toHaveLength(20)
  })

  it.each([
    ['with reduce motion', () => matching('reduce')],
    ['without 3D', () => void (stage.has3d = false)],
    ['without a sheep', () => {}],
  ])('never mounts the moving part %s', async (what, set) => {
    set()
    const { container } = render(<NightPage books={what === 'without a sheep' ? [] : [book(8)]} today={TODAY} />)
    await wait()
    expect(stage.props).toBeNull()
    expect(container.querySelector('.night-sheep-stage')).toBeNull()
  })

  it('waits under her card on a phone, and under anything the app lays over the page', async () => {
    matching('max-width: 599px')
    const { rerender } = render(<NightPage books={[book(8)]} today={TODAY} />)
    await wait()
    expect(props().paused).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /^(Sheep of|.*) ?28 Dec$/ }))
    expect(props().paused).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(props().paused).toBe(false)
    rerender(<NightPage books={[book(8)]} today={TODAY} paused />)
    expect(props().paused).toBe(true)
  })
})

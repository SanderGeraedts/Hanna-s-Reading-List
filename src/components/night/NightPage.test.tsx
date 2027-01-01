import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import { allSheep, sheepKind } from '#/lib/garden/sheep'
import type { SheepKind } from '#/lib/garden/sheep'
import { daySheep, nightSheep } from '../sheep/sheepStillPaths'
import { CREAM, PLAIN_SHADE, SHEEP_YARN } from '#/lib/night/quiltYarn'
import { groundColour, hillSrc, starSrc } from '#/lib/night/scenePictures'
import { NIGHT_JUMP_KEY, NightPage } from './NightPage'
import { sheepArrive } from './sheepArrive.testing'

sheepArrive()

/** The 🌙 Night page (Hanna, 4 Dec 2026). */

const TODAY = '2026-12-05'
const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

const sleepy = (id: string, days: string[], over: Partial<Book> = {}): Book => ({
  id,
  title: `Sleep ${id}`,
  authors: [],
  color: '#335',
  status: 'reading',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
  ...over,
})

let made = 0
class FakeAudio {
  currentTime = 0
  destination = {}
  constructor() {
    made++
  }
  createGain() {
    return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, connect: (x: unknown) => x }
  }
  createOscillator() {
    return { type: '', frequency: { value: 0 }, connect: (x: unknown) => x, start() {}, stop() {} }
  }
  createBiquadFilter() {
    return { type: '', frequency: { value: 0 }, connect: (x: unknown) => x }
  }
  resume() {
    return Promise.resolve()
  }
  close() {
    return Promise.resolve()
  }
}

beforeEach(() => {
  made = 0
  ;(window as unknown as { AudioContext: unknown }).AudioContext = FakeAudio
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the Night page', () => {
  it('says tonight’s sleep read, the filling constellation and the sheep, with the season switch', () => {
    const books = [sleepy('a', [...nights('2026-07-01', 3), ...nights('2026-12-01', 4)], { title: 'Bedtime Fox 2', progress: 0.4 })]
    render(<NightPage books={books} today={TODAY} />)
    expect(screen.getByText('Tonight: Bedtime Fox 2 · Auriga 2 of 5 · 7 sheep this year')).toBeTruthy()
    expect(screen.getByText('Winter 2026–27')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'The season before' }))
    expect(screen.getByText('Autumn 2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'The season before' }))
    expect(screen.getByText('Summer 2026')).toBeTruthy()
    expect(screen.getByText(/Summer 2026 · 3 stars · 3 sheep by its end/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Now' }))
    expect(screen.getByText('Winter 2026–27')).toBeTruthy()
  })

  it('opens a card for a constellation, with its story, its stars and its sleep reads', () => {
    const books = [sleepy('a', nights('2026-12-01', 4))]
    const onShowBook = vi.fn()
    render(<NightPage books={books} today={TODAY} onShowBook={onShowBook} />)
    fireEvent.click(screen.getByRole('button', { name: 'Canis Minor: finished' }))
    const card = screen.getByRole('dialog', { name: 'Canis Minor' })
    expect(within(card).getByText(/The Little Dog trots/)).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Open Sleep a' }))
    expect(onShowBook).toHaveBeenCalledWith('a')
    fireEvent.click(within(card).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    // the star list is the Stars album on the 📚 Albums page now (Hanna, 5 Dec 2026)
    expect(screen.getByRole('button', { name: /✨ Your stars · 1 finished this winter.*in your albums/ })).toBeTruthy()
  })

  it('opens a sheep’s card: "Sheep of 2 Dec", that night’s sleep read', () => {
    // a white sheep's night (a rare one would get a made-up name)
    const day = nights('2026-12-01', 4).find((d) => sheepKind(d, 1, false) === 'white')!
    const name = `Sheep of ${Number(day.slice(8))} ${day.slice(5, 7) === '12' ? 'Dec' : 'Nov'}`
    render(<NightPage books={[sleepy('a', [day])]} today={TODAY} />)
    fireEvent.click(screen.getByRole('button', { name }))
    const card = screen.getByRole('dialog', { name })
    expect(within(card).getByRole('button', { name: 'Open Sleep a' })).toBeTruthy()
    // its toy's picture beside the words, silent (T-0276)
    expect(card.querySelector('img[src*="/sheep/"]')?.getAttribute('src')).toBe(daySheep('white', 'awake'))
    expect(within(card).queryByRole('img')).toBeNull()
  })

  it('makes last night’s sheep jump once on the first open that day, and the fence replays it', () => {
    const books = [sleepy('a', ['2026-12-03', '2026-12-04'])]
    const { container } = render(<NightPage books={books} today={TODAY} />)
    expect(container.querySelector('.night-scene .night-jumper')).toBeTruthy()
    expect(localStorage.getItem(NIGHT_JUMP_KEY)).toBe(TODAY)
    cleanup()
    const again = render(<NightPage books={books} today={TODAY} />)
    expect(again.container.querySelector('.night-scene .night-jumper')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'The fence: let the newest sheep jump again' }))
    expect(again.container.querySelector('.night-scene .night-jumper')).toBeTruthy()
  })

  it('plays nothing by itself; ▶ Lullaby plays and lays the sheep down, an instrument plays its own part', () => {
    vi.useFakeTimers()
    render(<NightPage books={[sleepy('a', nights('2026-11-01', 31))]} today={TODAY} />)
    expect(made).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: '▶ Lullaby' }))
    expect(made).toBe(1)
    expect(document.querySelector('.night-scene.lullaby')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '■ Stop' }))
    expect(document.querySelector('.night-scene.lullaby')).toBeNull()
    const inst = document.querySelector('.night-scene [data-night-instrument]') as Element
    fireEvent.click(inst)
    fireEvent.click(screen.getByRole('button', { name: '▶ Its part of the lullaby' }))
    expect(made).toBe(2)
    expect(screen.getByText(/Joined the night stage on the night of 30 Nov/)).toBeTruthy()
  })

  it("lists Brahms' lullaby and one more per night instrument; ▶ Lullaby plays the newest, a row plays its own (Hanna, 5 Dec 2026)", () => {
    vi.useFakeTimers()
    // 61 nights: two night instruments, so Brahms', Twinkle and Mozart's lullaby
    render(<NightPage books={[sleepy('a', nights('2026-10-01', 61))]} today={TODAY} />)
    const card = screen.getByRole('region', { name: 'Lullabies' })
    expect(within(card).getAllByRole('listitem').map((li) => li.querySelector('strong')?.textContent)).toEqual(["Mozart's lullaby", 'Twinkle, Twinkle, Little Star', "Brahms' lullaby"])
    expect(made).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: '▶ Lullaby' }))
    expect(made).toBe(1)
    expect(screen.getByText("Mozart's lullaby is playing.")).toBeTruthy()
    expect(within(card).getByRole('button', { name: "Stop Mozart's lullaby" })).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: "Play Brahms' lullaby" }))
    expect(made).toBe(2)
    expect(screen.getByText("Brahms' lullaby is playing.")).toBeTruthy()
    expect(document.querySelector('.night-scene.lullaby')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '■ Stop' }))
    expect(document.querySelector('.night-scene.lullaby')).toBeNull()
  })

  it('shows tonight’s listening with one line of numbers and the way to the Sleep bookcase, and the sheep card', () => {
    const onOpenSleepCase = vi.fn()
    const one = sleepy('b', [], { title: 'Bedtime Fox 1', series: 'Bedtime Fox', seriesIndex: 1, status: 'read' })
    render(<NightPage books={[one, sleepy('a', nights('2026-12-01', 3), { title: 'Bedtime Fox 2', series: 'Bedtime Fox', seriesIndex: 2, progress: 0.5 })]} today={TODAY} onOpenSleepCase={onOpenSleepCase} />)
    expect(screen.getByText('Bedtime Fox · book 2 · 50% listened')).toBeTruthy()
    expect(screen.getByText('This month: 3 nights · longest run: 3 nights in a row · 0 sleep reads finished this year')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🌙 Sleep bookcase ›' }))
    expect(onOpenSleepCase).toHaveBeenCalled()
    // the sheep card is the Rare sheep album on the 📚 Albums page now (Hanna, 5 Dec 2026)
    expect(screen.getByRole('button', { name: /🐑 Rare sheep · [0-9]+ in 2026.*in your albums/ })).toBeTruthy()
  })

  it('sits inside the page that keeps room for the header, so it opens with the top line in view', () => {
    const { container } = render(<NightPage books={[]} today={TODAY} />)
    expect(container.querySelector('.dashboard.night-page .night-top')).toBeTruthy()
  })

  it('keeps only this month’s sheep on the hill and the earlier months as squares of a quilt, with an album', () => {
    const { container } = render(<NightPage books={[sleepy('a', [...nights('2026-10-01', 3), ...nights('2026-11-10', 5), ...nights('2026-12-01', 2)])]} today={TODAY} />)
    expect(container.querySelectorAll('.night-stage-wrap .night-sheep')).toHaveLength(2)
    expect(container.querySelectorAll('.night-stage-wrap .night-quilt-on-grass [data-month]')).toHaveLength(11)
    // the quilt album is on the 📚 Albums page now (Hanna, 5 Dec 2026): a link to it
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    fireEvent.click(screen.getByRole('button', { name: /🧵 Quilts · 11 squares.*in your albums/ }))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['quilts'])
  })

  it('draws the night without felt (T-0304) with the toy sheep on it (T-0276): one filter per scene, never on a sheep', () => {
    const { container } = render(<NightPage books={[sleepy('a', [...nights('2026-01-01', 31), ...nights('2026-10-01', 3), ...nights('2026-12-01', 4)])]} today={TODAY} />)
    const scenes = [...container.querySelectorAll('svg.night-scene')]
    // the visible scene and the hidden share copy, each with its own filter (the soft shadow of the quilt) and its own shadow
    expect(scenes).toHaveLength(2)
    const ids = scenes.map((svg) => [...svg.querySelectorAll('filter')].map((f) => f.id))
    for (const own of ids) expect(own).toHaveLength(1)
    expect(new Set(ids.flat()).size).toBe(2)
    for (const svg of scenes) {
      // every filter used in a scene is its own
      const own = [...svg.querySelectorAll('filter')].map((f) => `url(#${f.id})`)
      for (const g of svg.querySelectorAll('[filter]')) expect(own).toContain(g.getAttribute('filter'))
      // no filter on, over or in the constellations, the instruments or the sheep
      for (const el of svg.querySelectorAll('.night-constellation, [data-night-instrument], .night-sheep')) {
        expect(el.closest('[filter]')).toBeNull()
        if (el.matches('.night-sheep')) expect(el.querySelector('[filter]')).toBeNull()
      }
      // every sheep on its own shadow
      const flock = [...svg.querySelectorAll('.night-sheep')]
      expect(flock).toHaveLength(4)
      for (const s of flock) expect(svg.querySelector(s.querySelector('.night-sheep-shadow')!.getAttribute('fill')!.slice(4, -1))).toBeTruthy()
    }
    // on the hill every sheep is its toy's picture, with the same one asleep over it for the lullaby
    for (const s of scenes[0].querySelectorAll('.night-sheep')) {
      const kind = s.getAttribute('data-sheep') as SheepKind
      const [awake, asleep, ...rest] = [...s.querySelectorAll('image')].map((i) => i.getAttribute('href'))
      expect([nightSheep(kind, 'stand'), nightSheep(kind, 'graze')]).toContain(awake)
      expect(asleep).toBe(nightSheep(kind, 'sleep'))
      expect(rest).toEqual([])
    }
    // a drawing inside a picture loads no pictures: the share copy only names them, and `nightShare` fetches them on her tap
    expect(scenes[1].querySelector('image[href]')).toBeNull()
    const wanted = [...scenes[1].querySelectorAll('image')].map((i) => i.getAttribute('data-src'))
    expect(wanted).toContain(hillSrc('square', 'winter'))
    expect(wanted).toContain(starSrc)
    expect(wanted.some((w) => w?.includes('/sheep/'))).toBe(false)
    // until its yarn comes the quilt is a plain drawing (T-0302), its patches by month: January slate, October mustard, each with its picture
    const quilt = scenes[0].querySelector('.night-quilt-on-grass') as Element
    expect(quilt.querySelector('[data-month="2026-01"]')?.getAttribute('data-patch')).toBe('#9fb1c4')
    expect(quilt.querySelector('[data-month="2026-10"]')?.getAttribute('data-patch')).toBe('#d8b96a')
    expect(quilt.querySelectorAll('.night-quilt-motif')).toHaveLength(11)
    // January's 31 nights are all on it, October's 3, and none in a month without
    const flock = (month: string) => [...quilt.querySelectorAll(`[data-month="${month}"] [data-flock]`)].reduce((n, p) => n + p.getAttribute('d')!.split('M').length - 1, 0)
    expect(['2026-01', '2026-10', '2026-05'].map(flock)).toEqual([31, 3, 0])
    // the shade lies over all of it: over the pictures and the sheep, eleven squares
    const shade = quilt.querySelector('.night-quilt-plain')!.lastElementChild!
    expect([shade.getAttribute('fill'), shade.getAttribute('opacity')]).toEqual(['#000', String(PLAIN_SHADE)])
    expect(shade.getAttribute('d')?.match(/M/g)).toHaveLength(11)
    // no felt on it, and few elements: the page holds it twice
    for (const el of quilt.querySelectorAll('[filter]')) expect(el.closest('.night-quilt-plain')).toBeNull()
    expect(quilt.querySelectorAll('*').length).toBeLessThanOrEqual(150)
  })

  it('lets the hill follow the season she is looking at (T-0304)', () => {
    const { container } = render(<NightPage books={[sleepy('a', [...nights('2026-07-01', 3), ...nights('2026-12-01', 4)])]} today={TODAY} />)
    const ground = () => container.querySelector('.night-stage-wrap .night-hill-plain')!.getAttribute('fill')
    expect(ground()).toBe(groundColour('winter'))
    fireEvent.click(screen.getByRole('button', { name: 'The season before' }))
    expect(ground()).toBe(groundColour('autumn'))
    fireEvent.click(screen.getByRole('button', { name: 'The season before' }))
    expect(ground()).toBe(groundColour('summer'))
    expect(container.querySelector('.night-share-scene .night-hill-picture')?.getAttribute('data-src')).toBe(hillSrc('square', 'summer'))
  })

  it('has each kind of sheep in its own colour on the plain quilt, a rare one with its edge, and few elements for a full year', () => {
    const books = [sleepy('a', nights('2026-01-01', 334))]
    const { container } = render(<NightPage books={books} today={TODAY} />)
    const quilt = container.querySelector('.night-stage-wrap .night-quilt-on-grass') as Element
    const want: Record<string, number> = {}
    for (const { day, kind } of allSheep(books, TODAY)) if (day < '2026-12-01') want[kind] = (want[kind] ?? 0) + 1
    const got: Record<string, number> = {}
    for (const p of quilt.querySelectorAll('[data-flock]')) {
      const kind = p.getAttribute('data-flock') as SheepKind
      got[kind] = (got[kind] ?? 0) + p.getAttribute('d')!.split('M').length - 1
      expect(p.getAttribute('fill')).toBe(SHEEP_YARN[kind].wool)
      expect(p.getAttribute('stroke')).toBe(SHEEP_YARN[kind].edge ?? null)
    }
    expect(Object.keys(want).sort()).toEqual(['black', 'lilac', 'pyjamas', 'white'])
    expect(got).toEqual(want)
    expect(quilt.querySelectorAll('*').length).toBeLessThanOrEqual(150)
  })

  it('lays a plain cream strip on the grass in January, without a month, a picture or a sheep', () => {
    const { container } = render(<NightPage books={[sleepy('a', nights('2027-01-01', 4))]} today="2027-01-10" />)
    const quilt = container.querySelector('.night-stage-wrap .night-quilt-on-grass') as Element
    expect(quilt.querySelectorAll('[data-month], .night-quilt-motif, [data-flock]')).toHaveLength(0)
    expect(quilt.querySelector('.night-quilt-plain path')?.getAttribute('fill')).toBe(CREAM)
    // four squares of it a little shaded
    expect(quilt.querySelector('.night-quilt-shade')?.getAttribute('d')?.match(/M/g)).toHaveLength(4)
  })

  it('lets the newest jump without moving the others, and keeps every sheep a button with its name', () => {
    const books = [sleepy('a', nights('2026-12-01', 4))]
    localStorage.setItem(NIGHT_JUMP_KEY, TODAY)
    const { container } = render(<NightPage books={books} today={TODAY} />)
    const all = () => [...container.querySelectorAll('.night-stage-wrap .night-sheep')]
    const names = all().map((s) => s.getAttribute('aria-label'))
    const places = all().map((s) => s.getAttribute('transform'))
    expect(new Set(names).size).toBe(4)
    fireEvent.click(screen.getByRole('button', { name: 'The fence: let the newest sheep jump again' }))
    expect(all().map((s) => s.getAttribute('aria-label'))).toEqual(names)
    expect(all().map((s) => s.getAttribute('transform')).slice(0, 3)).toEqual(places.slice(0, 3))
    for (const s of all()) expect([s.getAttribute('role'), s.getAttribute('tabindex')]).toEqual(['button', '0'])
    // Enter opens the jumping one's card too
    fireEvent.keyDown(all()[3], { key: 'Enter' })
    expect(screen.getByRole('dialog', { name: names[3]! })).toBeTruthy()
  })

  it('with reduce motion shows pictures only: standing through the lullaby, the jump already over', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
    const { container } = render(<NightPage books={[sleepy('a', nights('2026-12-01', 4))]} today={TODAY} />)
    vi.unstubAllGlobals()
    fireEvent.click(screen.getByRole('button', { name: '▶ Lullaby' }))
    const scene = container.querySelector('.night-stage-wrap .night-scene')!
    expect(scene.classList.contains('lullaby')).toBe(false)
    expect(scene.querySelector('.night-sheep-asleep')).toBeNull()
    expect(scene.querySelector('.night-jumper')?.classList.contains('still')).toBe(true)
    expect(container.querySelector('.night-stage-wrap canvas')).toBeNull()
  })

  it('counts only the shown season’s finished constellations in the link to ✨ Your stars', () => {
    // an autumn constellation finished, and two winter nights: Canis Minor finished
    const books = [sleepy('a', [...nights('2026-09-01', 4), ...nights('2026-12-01', 3)])]
    render(<NightPage books={books} today={TODAY} />)
    expect(screen.getByRole('button', { name: /✨ Your stars · 1 finished this winter/ })).toBeTruthy()
    cleanup()
    render(<NightPage books={[sleepy('a', nights('2026-09-01', 4))]} today={TODAY} />)
    expect(screen.getByRole('button', { name: /✨ Your stars · 0 finished this winter/ })).toBeTruthy()
  })

  it('is a quiet sky and hill before the first sleep read', () => {
    render(<NightPage books={[]} today={TODAY} />)
    expect(screen.getByText('Your first sleep read lights the first star.')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: '🐑 Counting sheep' })).toBeNull()
  })

  it('shows a golden milestone on the day after its night', () => {
    const days = nights('2026-10-17', 50)
    render(<NightPage books={[sleepy('a', days)]} today={addDays(days[49], 1)} />)
    expect(within(screen.getByRole('list', { name: 'Milestones' })).getByText(/50 sheep counted!/)).toBeTruthy()
  })
})

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PIECES_PER_COTTAGE } from '#/lib/cottage'
import { surpriseRoll } from '#/lib/surprise'
import { noteSuggestion } from '#/lib/villagers'
import { PIECES_PER_TREEHOUSE, forestOf } from '#/lib/podcasts/treehouse'
import type { Podcast } from '#/lib/podcasts/store'
import { VillagePage } from './VillagePage'
import { TreehouseAlbumPage } from './VillageAlbum'
import { VillageCard } from './VillageCard'

const TODAY = '2026-12-28'
const DAY = { day: '2026-07-15', hour: 13 }

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})
const done = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 10 }, ...extra })
const FIRST = Array.from({ length: 50 }, (_, i) => i).find(surpriseRoll)!
const finishes = (n: number) =>
  Array.from({ length: n }, (_, i) => done(`f${String(i).padStart(3, '0')}`, `2026-12-${String(5 + (i % 22)).padStart(2, '0')}`, { addedAt: i }))

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const stops = () => [...document.querySelectorAll<HTMLElement>('.vp-stop')].map((s) => s.dataset.stop)

describe('the 🏡 Village page (T-0173)', () => {
  it('shows the empty plot and how to lay the first brick in an empty village', () => {
    render(<VillagePage books={[book('p')]} today={TODAY} clock={DAY} />)
    expect(screen.getByRole('heading', { name: '🏡 Village' })).toBeTruthy()
    expect(screen.getByText('Finish a book from your pile to lay the first brick')).toBeTruthy()
    expect(document.querySelector('.vp-plot .ck-svg')).not.toBeNull()
    expect(stops()).toEqual([])
  })

  it('lines the lane with cottages and treehouses by finish day, newest at the top, the tree in progress beside the plot', () => {
    const books = [...finishes(PIECES_PER_COTTAGE * 2), book('p')]
    // three treehouses: the newest finished today (after both cottages), the other two without a kept day
    render(<VillagePage books={books} today={TODAY} clock={DAY} treehouse={{ n: PIECES_PER_TREEHOUSE * 3 + 4, f: [TODAY] }} />)
    expect(stops()).toEqual(['t2', 'c1', 'c0', 't1', 't0'])
    expect(document.querySelector('.vp-tree .th-svg')).not.toBeNull()
    expect(screen.getByText(`Treehouse 4: 4 of ${PIECES_PER_TREEHOUSE} pieces`)).toBeTruthy()
    // the plot shows no second village row of its own
    expect(document.querySelector('.village-row')).toBeNull()
  })

  it('a first tap lets the resident say hello, a second opens the card with what built it', () => {
    const onShowBook = vi.fn()
    render(<VillagePage books={[...finishes(PIECES_PER_COTTAGE), book('p')]} today={TODAY} clock={DAY} onShowBook={onShowBook} />)
    const house = screen.getByRole('button', { name: /^Cottage 1, finished .*Tap to say hello$/ })
    act(() => fireEvent.click(house))
    const hello = document.querySelector('.vp-hello')!
    expect(hello.getAttribute('role')).toBe('status')
    expect(hello.textContent!.length).toBeGreaterThan(10)
    expect(screen.queryByRole('region', { name: 'Cottage 1' })).toBeNull()
    act(() => fireEvent.click(screen.getByRole('button', { name: /^Cottage 1, .*Tap again for more$/ })))
    const card = screen.getByRole('region', { name: 'Cottage 1' })
    expect(card.textContent).toMatch(/lives here · finished/)
    expect(within(card).getByText('Built from')).toBeTruthy()
    act(() => fireEvent.click(within(card).getByRole('button', { name: 'Book f000' })))
    expect(onShowBook).toHaveBeenCalledWith('f000')
    expect(within(card).getByRole('button', { name: 'Open in the album →' })).toBeTruthy()
    act(() => fireEvent.click(within(card).getByRole('button', { name: 'Close' })))
    expect(screen.queryByRole('region', { name: 'Cottage 1' })).toBeNull()
  })

  it('a treehouse card says "built from 20 episodes"; only the newest names its podcasts', () => {
    const pods = [{ i: 'pabc1', n: 'Cosy Crime', t: ['e1'] }] as Podcast[]
    const t = { n: PIECES_PER_TREEHOUSE * 2, k: ['e1'], f: ['2026-12-20', '2026-12-27'] }
    render(<VillagePage books={[book('p')]} today={TODAY} clock={DAY} treehouse={t} podcasts={pods} />)
    const open = (name: string) => {
      act(() => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name},`) })))
      act(() => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name},.*Tap again`) })))
      return screen.getByRole('region', { name })
    }
    const newest = open('Treehouse 2')
    expect(newest.textContent).toContain(`Built from ${PIECES_PER_TREEHOUSE} episodes`)
    expect(newest.textContent).toContain('Cosy Crime')
    expect(document.querySelector('.vp-hello [aria-label="Hazel the squirrel"]')).not.toBeNull()
    const older = open('Treehouse 1')
    expect(older.textContent).toContain(`Built from ${PIECES_PER_TREEHOUSE} episodes`)
    expect(older.textContent).not.toContain('Cosy Crime')
  })

  it('draws the time of day and the season: a winter night with snow on the roofs, Christmas lights in December', () => {
    const books = [...finishes(PIECES_PER_COTTAGE), book('p')]
    render(<VillagePage books={books} today={TODAY} clock={{ day: '2027-01-15', hour: 21 }} />)
    let scene = document.querySelector('.vp-scene')!
    expect(scene.className).toContain('vp-night')
    expect(scene.className).toContain('vp-winter')
    expect(scene.querySelector('.vp-house .ck-mini-snow')).not.toBeNull()
    expect(scene.querySelector('.vp-moon')).not.toBeNull()
    expect(scene.querySelector('.vp-garland')).toBeNull()
    cleanup()
    render(<VillagePage books={books} today={TODAY} clock={{ day: '2026-12-10', hour: 9 }} />)
    scene = document.querySelector('.vp-scene')!
    expect(scene.className).toContain('vp-morning')
    expect(scene.querySelector('.vp-garland')).not.toBeNull()
    cleanup()
    render(<VillagePage books={books} today={TODAY} clock={{ day: '2027-04-10', hour: 13 }} />)
    scene = document.querySelector('.vp-scene')!
    expect(scene.className).toContain('vp-spring')
    expect(scene.querySelector('.vp-blossom')).not.toBeNull()
    expect(scene.querySelector('.ck-mini-snow')).toBeNull()
  })

  it('shows the same suggestion as the dashboard strip, and notes nothing again once it is noted today', () => {
    const shelf = [...finishes(PIECES_PER_COTTAGE * (FIRST + 1)), book('p-old', { pileFrom: '2026-11-01' }), book('p-new', { pileFrom: '2026-12-10' })]
    const note = noteSuggestion(undefined, { day: TODAY, v: FIRST, id: 'p-old' }, shelf)
    const onNote = vi.fn()
    render(
      <>
        <VillageCard books={shelf} today={TODAY} record={note} canNote onNote={onNote} />
        <VillagePage books={shelf} today={TODAY} clock={DAY} record={note} canNote onNote={onNote} />
      </>,
    )
    const bubbles = screen.getAllByRole('group', { name: /suggests a book/ })
    expect(bubbles).toHaveLength(2)
    expect(bubbles.map((b) => b.querySelector('.village-bubble-title')!.textContent)).toEqual(['Book p-old', 'Book p-old'])
    expect(onNote).not.toHaveBeenCalled()
  })
})

describe('a treehouse page in the village album (T-0173)', () => {
  it('shows the drawing, the animal, the finish day and "built from 20 episodes", podcasts only when given', () => {
    const [older, newest] = forestOf({ n: PIECES_PER_TREEHOUSE * 2, f: ['2026-12-27'] }).done
    render(<TreehouseAlbumPage tree={newest} podcasts={['Cosy Crime']} />)
    const page = screen.getByRole('region', { name: 'Treehouse 2' })
    expect(page.querySelector('.th-svg')).not.toBeNull()
    expect(page.textContent).toContain('Hazel the squirrel lives here · finished 27 December 2026')
    expect(page.textContent).toContain(`Built from ${PIECES_PER_TREEHOUSE} episodes`)
    expect(page.textContent).toContain('Cosy Crime')
    cleanup()
    render(<TreehouseAlbumPage tree={older} />)
    const old = screen.getByRole('region', { name: 'Treehouse 1' })
    expect(old.textContent).toContain('Olive the owl lives here')
    expect(old.textContent).not.toContain('finished')
    expect(old.textContent).not.toContain('🎧')
  })
})

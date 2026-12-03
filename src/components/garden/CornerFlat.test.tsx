import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { deriveGarden } from '#/lib/garden/garden'
import { addDays } from '#/lib/creatures/days'
import { GardenFlat } from './GardenFlat'
import { cornerPlaces } from '#/lib/garden/cornerView'
import { yearLayout, pathFit } from '#/lib/garden/pathView'
import { dayPlaces, walkStops } from '#/lib/garden/dayView'
import type { GardenDay } from '#/lib/garden/gardenDay'
import { visitPlaces } from '#/lib/garden/creatureVisits'
import type { VisitDoing } from '#/lib/garden/creatureVisits'

/**
 * The reading corner in the flat garden, her phone's view (Garden part 1, D-0051: both views draw
 * it): the tree with a leaf per book, the pond, the bench with her things on a reading day, her dog.
 */

const TODAY = '2026-07-15'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `b${next++}`, title: `Book ${next}`, authors: [], color: '#aa3355', status: 'read', addedAt: next, ...over })
const series = (name: string, last: string) =>
  [1, 2].map((i) => book({ series: name, seriesIndex: i, finished: [i === 2 ? last : addDays(last, -3)] }))

afterEach(cleanup)

function draw(books: Book[], dog: string[] | null, compact = false) {
  const year = deriveGarden(books, [], { today: TODAY }).years[0]
  return render(<GardenFlat year={year} season="summer" path={year.path} corner={year.corner} dog={dog} compact={compact} />)
}

describe('the reading corner in the flat garden', () => {
  it('draws the tree with a book-leaf per book, the pond and the bench with her things on a reading day, and her dog', () => {
    const books = [...series('A', '2026-03-01'), book({ status: 'reading', color: '#123456', readingLog: { [TODAY]: 0.2 } })]
    const { container } = draw(books, ['#f6eee2', '#fbf7f0', '#8a5a4e'])
    const corner = container.querySelector('.garden-corner')!
    expect(corner).not.toBeNull()
    // two finished books: two leaves in their colour
    const leaves = corner.querySelector('path.book-leaf[fill="#aa3355"]')!
    expect(leaves.getAttribute('d')!.match(/M/g)).toHaveLength(2)
    // the pond's water, the lilac mug, the open book in its colour, the pink blanket, the dog's coat
    expect(corner.querySelector('ellipse[fill="#7fb7d6"]')).not.toBeNull()
    expect(corner.querySelector('rect[fill="#c8b1ee"]')).not.toBeNull()
    expect(corner.querySelector('path[fill="#123456"]')).not.toBeNull()
    expect(corner.querySelector('rect[fill="#f4b6cf"]')).not.toBeNull()
    expect(corner.querySelector('ellipse[fill="#f6eee2"]')).not.toBeNull()
  })

  it('has no pond without a finished series, an empty bench on a quiet day, and no dog when she has none', () => {
    const { container } = draw([book({ finished: ['2026-03-01'], readingLog: { '2026-03-01': 0.3 } })], null)
    const corner = container.querySelector('.garden-corner')!
    expect(corner.querySelector('ellipse[fill="#7fb7d6"]')).toBeNull()
    expect(corner.querySelector('rect[fill="#c8b1ee"]')).toBeNull()
    expect(corner.querySelector('ellipse[fill="#f6eee2"]')).toBeNull()
  })

  it('is not in the dashboard’s small garden', () => {
    const { container } = draw([book({ finished: ['2026-03-01'] })], null, true)
    expect(container.querySelector('.garden-corner')).toBeNull()
  })
})

/** Today in the flat garden (Garden part 2): the surprise, the visitor, her dog's pose, the treasure. */
describe('today in the flat garden', () => {
  const DOG = ['#f6eee2', '#fbf7f0', '#8a5a4e']
  function drawDay(books: Book[], day: GardenDay) {
    const year = deriveGarden(books, [], { today: TODAY }).years[0]
    const layout = yearLayout(year.beds, 1, !!year.path, true, false, true)
    const at = dayPlaces(day, cornerPlaces(layout, false), walkStops(year.path, pathFit(year.beds, 1)), !year.corner!.bench)
    return render(<GardenFlat year={year} season="summer" path={year.path} corner={year.corner} dog={DOG} today={{ day, at }} />)
  }

  it('draws a rainbow, a deer and her dog sitting up to say hello (one dog only)', () => {
    const { container } = drawDay([book({ finished: ['2026-03-01'], readingLog: { '2026-03-01': 0.3 } })], { surprise: 'rainbow', visitor: 'deer', dog: 'greet', treasure: null })
    const today = container.querySelector('.garden-today')!
    expect(today.getAttribute('data-surprise')).toBe('rainbow')
    expect(today.getAttribute('data-visitor')).toBe('deer')
    expect(today.querySelectorAll('path[stroke="#f4a3a8"]')).toHaveLength(1)
    expect(container.querySelectorAll('.garden-dog')).toHaveLength(1)
    expect(container.querySelector('.garden-dog')!.getAttribute('data-pose')).toBe('sit')
  })

  it('shows what she dug up beside her, lying down', () => {
    const { container } = drawDay([book({ finished: ['2026-03-01'] })], { surprise: 'mushrooms', visitor: null, dog: 'dig', treasure: 'key' })
    expect(container.querySelector('[data-treasure="key"]')).not.toBeNull()
    expect(container.querySelector('.garden-dog')!.getAttribute('data-pose')).toBe('lie')
    expect(container.querySelector('.garden-today')!.getAttribute('data-surprise')).toBe('mushrooms')
  })

  it('stays under the flat garden’s shape limit with 114 plants and the busiest day', () => {
    const books = Array.from({ length: 114 }, (_, i) =>
      book({ finished: [addDays('2026-01-01', i * 1.5 | 0)], readingLog: { [addDays('2026-01-01', i * 1.5 | 0)]: 0.3 }, genres: [['Fantasy', 'Romance', 'Poetry'][i % 3]], color: `#${(0x200000 + i * 0x0a1f3).toString(16).slice(-6)}` }),
    )
    const quiet = drawDay(books, { surprise: null, visitor: null, dog: 'rest', treasure: null }).container.querySelectorAll('svg.garden-svg *').length
    cleanup()
    let most = 0
    for (const day of [
      { surprise: 'frost', visitor: 'deer', dog: 'greet', treasure: null },
      { surprise: 'rainbow', visitor: null, dog: 'butterflies', treasure: null },
      { surprise: 'puddle', visitor: null, dog: 'dig', treasure: 'bone' },
    ] as GardenDay[]) {
      most = Math.max(most, drawDay(books, day).container.querySelectorAll('svg.garden-svg *').length)
      cleanup()
    }
    // eslint-disable-next-line no-console
    console.log(`the flat garden with 114 plants: ${quiet} SVG shapes on a quiet day, ${most} on the busiest`)
    expect(most - quiet).toBeLessThanOrEqual(30)
    expect(most).toBeLessThan(1200)
  })
})

/** Her creatures visiting the flat garden (Hanna, 3 Dec 2026): sitting where what they do happens. */
describe('her creatures in the flat garden', () => {
  const DOG = ['#f6eee2', '#fbf7f0', '#8a5a4e']
  const PALETTE = { body: '#df7a35', belly: '#f7efe4', accent: '#3a2a24', nose: '#2b2a2f', eye: '#111114' }
  function drawVisits(books: Book[], doings: VisitDoing[]) {
    const year = deriveGarden(books, [], { today: TODAY }).years[0]
    const layout = yearLayout(year.beds, 1, !!year.path, true, false, true)
    const places = cornerPlaces(layout, false)
    const day: GardenDay = { surprise: 'rainbow', visitor: null, dog: 'butterflies', treasure: null }
    const at = dayPlaces(day, places, walkStops(year.path, pathFit(year.beds, 1)), !year.corner!.bench)
    const visits = doings.map((doing, i) => ({ petId: `p${i}`, name: `P${i}`, doing }))
    const creatures = visitPlaces(visits, places, at, year.corner!.pond?.radius ?? 0).map((place) => ({ place, palette: PALETTE, stage: 'grown' as const }))
    return render(<GardenFlat year={year} season="summer" path={year.path} corner={year.corner} dog={DOG} today={{ day, at }} creatures={creatures} />)
  }
  const books = () => [...series('Moon', '2026-05-01'), book({ finished: ['2026-03-01'] })]

  it('draws each visitor once, saying what it does, beside one dog', () => {
    const { container } = drawVisits(books(), ['splash', 'water'])
    const shown = [...container.querySelectorAll('.garden-creature')].map((g) => g.getAttribute('data-doing'))
    expect(shown).toEqual(['splash', 'water'])
    expect(container.querySelectorAll('.garden-dog')).toHaveLength(1)
  })

  it('costs at most ten plain shapes a visitor, and no picture', () => {
    const shelf = books()
    const quiet = drawVisits(shelf, []).container.querySelectorAll('svg.garden-svg *').length
    cleanup()
    let most = 0
    for (const pair of [
      ['water', 'leaf'],
      ['dog-chase', 'seed'],
      ['splash', 'splash'],
    ] as VisitDoing[][]) {
      const { container } = drawVisits(shelf, pair)
      expect(container.querySelector('.garden-creature image')).toBeNull()
      most = Math.max(most, container.querySelectorAll('svg.garden-svg *').length)
      cleanup()
    }
    expect(most - quiet).toBeLessThanOrEqual(20)
  })
})

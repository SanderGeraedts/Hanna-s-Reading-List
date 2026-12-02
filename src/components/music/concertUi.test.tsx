import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
// each series has its own random instrument (Hanna, 3 December 2026): fixed here so the screens can be checked
vi.mock('#/lib/music/instruments', async (orig) => ({
  ...(await orig<typeof import('#/lib/music/instruments')>()),
  instrumentForSeries: (key: string) => (/dune/i.test(key) ? 'glockenspiel' : 'violin'),
}))

const { YearStory } = await import('../YearStory')
const { GardenFlat } = await import('../garden/GardenFlat')
const { deriveGarden } = await import('#/lib/garden/garden')
const { ConcertSlide } = await import('./ConcertSlides')

/** The year's concert and programme in the wrap-up, and the orchestra in the flat garden (T-0156 Done when 10). */

afterEach(cleanup)

let n = 0
const series = (name: string, last: string, genres: string[]): Book[] =>
  [1, 2].map((i) => ({ id: `b${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : '2026-01-02'], genres }))

const books = [...series('Dune', '2026-03-01', ['Science fiction']), ...series('Emma', '2026-04-01', ['Classics'])]

const walkTo = (title: string) => {
  for (let i = 0; i < 30 && !screen.queryByRole('heading', { name: title }); i++) fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
}

describe('the wrap-up story', () => {
  it('ends with the night concert and the programme, her oboe first, before the closing slide', async () => {
    render(<YearStory books={books} year={2026} onShowBook={() => {}} onClose={() => {}} />)
    walkTo('The year’s concert'.replace('’', "'"))
    expect(screen.getByRole('img', { name: "The year's concert: 2 musicians, from Dune, Emma. Your orchestra: oboe (you), glockenspiel (Dune), violin (Emma)" })).toBeTruthy()
    expect(screen.getByText('From: Dune, Emma')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
    expect(screen.getByRole('heading', { name: 'Concert programme' })).toBeTruthy()
    const items = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(items).toEqual(['1. Dune', '2. Emma', 'Oboe · you', 'Glockenspiel', 'Violin'])
    expect(screen.getByRole('button', { name: 'Share a picture of your 2026 concert programme' }).textContent).toBe('Save the programme')
    fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
    expect(screen.getByRole('heading', { name: '2026 in books' })).toBeTruthy()
  })
  it('has no concert slides in a year without a musician', async () => {
    render(<YearStory books={[{ ...books[0], series: undefined, seriesIndex: undefined }]} year={2026} onShowBook={() => {}} onClose={() => {}} />)
    walkTo('2026 in books')
    expect(screen.queryByText('Concert programme')).toBeNull()
  })
})

describe('the concert as instruments (Hanna, 2 December)', () => {
  const music = deriveGarden(books, [], { today: '2026-11-28' }).years[0].music!
  it('draws no figures: each instrument as itself, her oboe in the middle with a star, ribbons and names', () => {
    const { container } = render(<ConcertSlide music={music} />)
    expect(container.querySelector('.garden-musician, [data-musician]')).toBeNull()
    const placed = [...container.querySelectorAll('[data-instrument]')].map((g) => `${g.getAttribute('data-place')}:${g.getAttribute('data-instrument')}`)
    // strings left of her, the rest right: violin, her oboe, glockenspiel
    expect(placed).toEqual([expect.stringMatching(/:violin$/), 'her:oboe', expect.stringMatching(/:glockenspiel$/)])
    const her = container.querySelector('[data-place="her"]')!
    expect(her.querySelector('.concert-star')?.textContent).toBe('★')
    expect(container.querySelectorAll('.concert-star')).toHaveLength(1)
    expect(container.querySelectorAll('.concert-ribbon')).toHaveLength(3)
    expect([...container.querySelectorAll('.concert-name')].map((t) => t.textContent)).toEqual(['Emma', 'You', 'Dune'])
    expect(container.querySelector('.concert-slide.playing')).toBeNull()
  })
  it('notes rise from every instrument while the orchestra plays', () => {
    const { container } = render(<ConcertSlide music={music} playing />)
    expect(container.querySelector('.concert-slide.playing')).not.toBeNull()
    expect(container.querySelectorAll('.concert-rise')).toHaveLength(3)
  })
})

describe('the orchestra in the flat garden (still figures there)', () => {
  it('stands on the grass without a bandstand; a concert with reduce motion is a still, with no floating notes', () => {
    const year = deriveGarden(books, [], { today: '2026-11-28' }).years[0]
    const { container } = render(<GardenFlat year={year} season="autumn" path={year.path} music={year.music} concert reduce />)
    expect(container.querySelectorAll('[data-musician]')).toHaveLength(3)
    expect(container.querySelector('.garden-bandstand')).toBeNull()
    expect(container.querySelector('.garden-music.concert.still')).not.toBeNull()
    expect(container.querySelector('.garden-concert-note')).toBeNull()
  })
})

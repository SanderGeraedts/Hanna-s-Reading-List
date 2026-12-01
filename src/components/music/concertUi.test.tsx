import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { YearStory } = await import('../YearStory')
const { GardenFlat } = await import('../garden/GardenFlat')
const { deriveGarden } = await import('#/lib/garden/garden')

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
    expect(screen.getByRole('img', { name: "The year's concert: 2 musicians, from Dune, Emma" })).toBeTruthy()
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

describe('the orchestra in the flat garden', () => {
  it('stands on the grass without a bandstand; a concert with reduce motion is a still, with no floating notes', () => {
    const year = deriveGarden(books, [], { today: '2026-11-28' }).years[0]
    const { container } = render(<GardenFlat year={year} season="autumn" path={year.path} music={year.music} concert reduce />)
    expect(container.querySelectorAll('[data-musician]')).toHaveLength(3)
    expect(container.querySelector('.garden-bandstand')).toBeNull()
    expect(container.querySelector('.garden-music.concert.still')).not.toBeNull()
    expect(container.querySelector('.garden-concert-note')).toBeNull()
  })
})

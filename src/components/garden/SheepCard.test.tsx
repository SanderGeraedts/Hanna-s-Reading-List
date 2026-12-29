import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import { SHEEP_HOW, SHEEP_NAME, rareAlbum, yearFlock } from '#/lib/garden/sheep'
import { daySheep } from '../sheep/sheepStillPaths'
import { SheepCard } from './SheepCard'

afterEach(cleanup)

const flockOf = (nights: number) => {
  const readingLog = Object.fromEntries(Array.from({ length: nights }, (_, i) => [addDays('2026-01-01', i), 0.1]))
  const book: Book = { id: 'a', title: 'Sleep', authors: [], color: '#335', status: 'reading', addedAt: 0, sleepRead: true, readingLog }
  return yearFlock([book], 2026, '2026-12-05')
}

describe('the rare sheep album (T-0276)', () => {
  it.each([1, 20, 300])('shows the toy of every kind she has and a "?" for the others, after %i nights', (nights) => {
    const flock = flockOf(nights)
    const album = rareAlbum(flock)
    render(<SheepCard flock={flock} />)
    const tiles = within(screen.getByRole('list', { name: 'Rare sheep' })).getAllByRole('listitem')
    expect(tiles).toHaveLength(album.length)
    tiles.forEach((tile, i) => {
      const { kind, count } = album[i]
      expect(tile.querySelector('img')?.getAttribute('src') ?? null).toBe(count ? daySheep(kind, 'awake') : null)
      expect(within(tile).getByText(SHEEP_NAME[kind])).toBeTruthy()
      if (count) expect(tile.textContent).not.toContain('?')
      else {
        expect(tile.textContent).toContain('?')
        expect(tile.textContent).toContain(SHEEP_HOW[kind])
      }
    })
    // the pictures are silent: the words say it all
    expect(screen.queryByRole('img')).toBeNull()
  })
})

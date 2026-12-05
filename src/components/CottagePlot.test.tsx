import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import { PIECES_PER_COTTAGE, readCottageSeen, writeCottageSeen } from '#/lib/cottage'
import { CottagePlot } from './CottagePlot'
import { VillageAlbum } from './VillageAlbum'

const TODAY = '2026-12-04'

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
const finished = (id: string, day = TODAY) => book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 20 } })
const many = (n: number) => Array.from({ length: n }, (_, i) => finished(`f${i}`, `2026-12-0${2 + (i % 3)}`))

const pet = (id: string, name: string): Pet =>
  ({ id, name, species: 'red-fox', shiny: false, stage: 'grown', hatchDay: '2026-11-01' }) as unknown as Pet

beforeEach(() => {
  localStorage.clear()
  // jsdom has no showModal
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(cleanup)

describe('CottagePlot', () => {
  it('shows the pieces built and a material per pile book, and plays nothing the first time', () => {
    const { container } = render(<CottagePlot books={[book('a'), book('b'), finished('c')]} today={TODAY} />)
    expect(screen.getByText(`1 of ${PIECES_PER_COTTAGE} pieces · ${PIECES_PER_COTTAGE - 1} books to go`)).toBeTruthy()
    expect(screen.getByText('Next: the first walls')).toBeTruthy()
    expect(screen.getByText('2 books of materials on your pile')).toBeTruthy()
    expect(container.querySelectorAll('.ck-materials > rect')).toHaveLength(2)
    expect(container.querySelector('.ck-foundation:not(.ck-ghost)')).not.toBeNull()
    expect(container.querySelector('.ck-wall-low.ck-ghost')).not.toBeNull()
    expect(container.querySelector('.ck-pop')).toBeNull()
    expect(readCottageSeen()).toBe(1)
  })

  it('pops the new piece in once per device', () => {
    writeCottageSeen(1)
    const books = [book('a'), finished('b'), finished('c')]
    const { container } = render(<CottagePlot books={books} today={TODAY} />)
    expect(container.querySelector('.ck-pop.ck-wall-low')).not.toBeNull()
    cleanup()
    const again = render(<CottagePlot books={books} today={TODAY} />)
    expect(again.container.querySelector('.ck-pop')).toBeNull()
  })

  it('lets the resident wave hello when a cottage was finished since', () => {
    writeCottageSeen(PIECES_PER_COTTAGE - 1)
    render(<CottagePlot books={many(PIECES_PER_COTTAGE)} pets={[pet('p1', 'Pip')]} today={TODAY} />)
    expect(screen.getByRole('status').textContent).toContain('Pip moved in and waves hello')
    expect(screen.getByText(/A fresh plot/)).toBeTruthy()
    // the village row scrolls sideways now (5 Dec 2026), with its own album button
    expect(screen.getByRole('list', { name: /Your village: 1 building, newest first/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Open the village album/ })).toBeTruthy()
  })

  it('lets the builder nap after 4 days without reading, never nagging', () => {
    const old = finished('x', '2026-11-29')
    render(<CottagePlot books={[book('a'), old]} today={TODAY} />)
    expect(screen.getByText(/napping on the bricks/)).toBeTruthy()
  })

  it('opens the village album on the Albums page on a tap', () => {
    const asked = vi.fn()
    window.addEventListener('hrl:open-album', (e) => asked((e as CustomEvent).detail))
    render(<CottagePlot books={[book('a'), finished('c')]} today={TODAY} />)
    act(() => fireEvent.click(screen.getByRole('button', { name: /Your cottage/ })))
    expect(asked).toHaveBeenCalledWith('village')
  })

  it('opens a book from the village album', () => {
    const onShowBook = vi.fn()
    render(<VillageAlbum books={[book('a'), finished('c')]} today={TODAY} onShowBook={onShowBook} />)
    const album = screen.getByRole('region', { name: 'Your village' })
    expect(within(album).getByText('Cottage 1')).toBeTruthy()
    act(() => fireEvent.click(within(album).getByRole('button', { name: /Book c/ })))
    expect(onShowBook).toHaveBeenCalledWith('c')
  })
})

describe('VillageAlbum', () => {
  it('shows every finished cottage with its resident and day, newest first, and the one in progress', () => {
    const books = [...many(PIECES_PER_COTTAGE * 2), finished('new')]
    render(<VillageAlbum books={books} pets={[pet('p1', 'Pip'), pet('p2', 'Moss')]} today={TODAY} />)
    const names = screen.getAllByText(/^Cottage \d/).map((e) => e.textContent)
    expect(names).toEqual(['Cottage 3being built', 'Cottage 2', 'Cottage 1'])
    expect(screen.getByText(/Pip lives here · finished/)).toBeTruthy()
    expect(screen.getByText(/Moss lives here · finished/)).toBeTruthy()
    expect(screen.getByText('2 cottages finished · 41 books from your pile')).toBeTruthy()
  })

  it('draws a cute silhouette when she has no creatures yet', () => {
    const { container } = render(<VillageAlbum books={many(PIECES_PER_COTTAGE)} today={TODAY} />)
    expect(container.querySelector('.ck-silhouette')).not.toBeNull()
    expect(screen.getByText(/A little visitor lives here/)).toBeTruthy()
  })
})

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { BookPanel } from './BookPanel'

/** The top of the book panel in the paper look (T-0275): the cover, the title and one big number. */

const book = (over: Partial<Book> = {}) => ({ id: 'b1', title: 'The Way of Kings', authors: ['A Writer'], color: '#2e5a8a', status: 'reading', pages: 940, progress: 0.24, addedAt: 1, ...over }) as Book
const none = () => {}
const panel = (b: Book, extra: Partial<Parameters<typeof BookPanel>[0]> = {}) => (
  <BookPanel book={b} onFace={none} onStatus={none} onProgress={none} onUpdate={none} genreOptions={[]} onChangeCover={none} shelf={[b]} onMerge={none} onRemove={none} onClose={none} {...extra} />
)
const top = () => document.querySelector<HTMLElement>('.panel-book')!
const number = () => top().querySelector('.panel-number')?.textContent

afterEach(cleanup)

describe('the top of the panel', () => {
  it('changes with the status, the slider and her stars', async () => {
    const { rerender } = render(panel(book()))
    expect(number()).toBe('24%page 226 of 940')
    rerender(panel(book({ progress: 0.5 })))
    // it counts up to it
    await waitFor(() => expect(number()).toBe('50%page 470 of 940'))
    rerender(panel(book({ status: 'read', rating: 4.5, finished: ['2026-12-03'] })))
    expect(number()).toBe('4½ ★Finished 3 December 2026')
    rerender(panel(book({ status: 'read', rating: 5 })))
    expect(number()).toBe('5 ★')
    rerender(panel(book({ status: 'want', progress: undefined })))
    expect(number()).toBe('940pages')
    rerender(panel(book({ status: 'want', pages: undefined, progress: undefined })))
    expect(number()).toBeUndefined()
  })

  it('says "Stopped at" once, at the top and not in the Reading tab', () => {
    render(panel(book({ status: 'dnf' })))
    expect(screen.getAllByText(/^Stopped at/)).toHaveLength(1)
    expect(top().textContent).toMatch(/Stopped at/)
  })

  it('has the cover, the pencil on the line of the last word, and a grey line without the pages', () => {
    render(panel(book({ year: 2010, isbn: '9780765326355' })))
    expect(top().querySelector('.paper-cover')).toBeTruthy()
    const end = top().querySelector<HTMLElement>('.title-end')!
    expect(end.textContent).toBe('Kings✎')
    expect(within(end).getByRole('button', { name: 'Rename' })).toBeTruthy()
    expect(top().querySelector('.panel-facts')!.textContent).toBe('2010 · ISBN 9780765326355')
  })

  it('closes with one ×, on paper like every page', () => {
    const onClose = vi.fn()
    render(panel(book(), { onClose }))
    fireEvent.click(screen.getByRole('button', { name: 'Put back on the shelf' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.panel')!.hasAttribute('data-look')).toBe(false)
  })
})

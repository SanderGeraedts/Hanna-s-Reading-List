import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { BookPanel } from './BookPanel'

/** Storytel split in two in "How I have it" (Hanna, 30 November). */

const book = (over: Partial<Book> = {}): Book => ({ id: 'b1', title: 'The Book', authors: ['A Writer'], color: '#2e5a8a', status: 'want', addedAt: 1, ...over }) as Book

function show(b: Book, onUpdate: (patch: Partial<Book>) => void = () => {}) {
  return render(
    <BookPanel
      book={b}
      onFace={() => {}}
      onStatus={() => {}}
      onProgress={() => {}}
      onUpdate={onUpdate}
      genreOptions={['Fantasy']}
      onChangeCover={() => {}}
      shelf={[b]}
      onMerge={() => {}}
      onRemove={() => {}}
      onClose={() => {}}
    />,
  )
}

const choice = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

afterEach(cleanup)

describe('the Storytel choices in the book panel', () => {
  it('offers Storytel 🎧 listen and Storytel 📖 read, and an old Storytel book is listen', () => {
    show(book({ storytelId: 'st-1' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Details' }))
    expect(choice('Storytel 🎧 listen').getAttribute('aria-pressed')).toBe('true')
    expect(choice('Storytel 📖 read').getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByRole('button', { name: 'Storytel' })).toBeNull()
  })

  it('ticking 📖 read on a listen book makes it both', () => {
    const onUpdate = vi.fn()
    show(book({ formats: ['storytel'] }), onUpdate)
    fireEvent.click(screen.getByRole('tab', { name: 'Details' }))
    fireEvent.click(choice('Storytel 📖 read'))
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ formats: ['storytel', 'storytel-read'] }))
  })

  it('a book she only reads on Storytel shows 📖 read ticked', () => {
    show(book({ formats: ['storytel-read'] }))
    fireEvent.click(screen.getByRole('tab', { name: 'Details' }))
    expect(choice('Storytel 📖 read').getAttribute('aria-pressed')).toBe('true')
    expect(choice('Storytel 🎧 listen').getAttribute('aria-pressed')).toBe('false')
  })
})

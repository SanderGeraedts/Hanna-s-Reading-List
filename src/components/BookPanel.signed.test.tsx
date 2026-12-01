import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { BookPanel } from './BookPanel'

/** BOOKS A: a signed copy, ticked on the Looks tab; a small pen by the author. */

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

afterEach(cleanup)

describe('Signed copy', () => {
  it('is a checkbox on Looks that sets signed, and unticking leaves no trace', () => {
    const onUpdate = vi.fn()
    show(book(), onUpdate)
    fireEvent.click(screen.getByRole('tab', { name: 'Looks' }))
    const box = screen.getByRole('checkbox', { name: /Signed copy/ }) as HTMLInputElement
    expect(box.checked).toBe(false)
    fireEvent.click(box)
    expect(onUpdate).toHaveBeenLastCalledWith({ signed: true })
    cleanup()
    show(book({ signed: true }), onUpdate)
    fireEvent.click(screen.getByRole('tab', { name: 'Looks' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Signed copy/ }))
    expect(onUpdate).toHaveBeenLastCalledWith({ signed: undefined })
  })
  it('shows a small pen by the author on a signed copy only', () => {
    show(book({ signed: true }))
    expect(screen.getByRole('img', { name: 'Signed copy' })).toBeTruthy()
    cleanup()
    show(book())
    expect(screen.queryByRole('img', { name: 'Signed copy' })).toBeNull()
  })
})

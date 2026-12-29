import { render, screen } from '@testing-library/react'
import { beforeAll, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { ReadingJournalDialog } from './ReadingJournal'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
})

it('the Year box is one of ours, not the browser’s own (T-0290 review)', () => {
  render(<ReadingJournalDialog books={[] as Book[]} onClose={() => {}} onOpen={() => {}} />)
  expect(screen.getByRole('combobox', { name: 'Year', hidden: true }).className).toBe('input')
})

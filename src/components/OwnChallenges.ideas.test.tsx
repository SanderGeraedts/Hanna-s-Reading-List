import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => null,
  saveChallenges: async () => true,
}))

const { NewChallengeForm, OwnChallengeCard } = await import('./OwnChallenges')
type OwnChallenge = import('#/lib/ownChallenges').OwnChallenge

/** Ready-made ideas and "Every year" in the new-challenge form (Hanna, 29 November 2026). */

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#2050d0',
  status: 'read',
  readCount: 1,
  addedAt: 0,
  finished: ['2027-03-01'],
  ...extra,
})

afterEach(cleanup)

describe('the new-challenge form', () => {
  it('fills in an idea, which she can change before saving', () => {
    const onSave = vi.fn()
    render(<NewChallengeForm books={[]} year={2027} onSave={onSave} onCancel={() => {}} />)
    const ideas = screen.getByLabelText(/Start from an idea/) as HTMLSelectElement
    const old = [...ideas.options].find((o) => o.textContent?.includes('published before 1950'))!
    fireEvent.change(ideas, { target: { value: old.value } })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Golden oldies')
    expect((screen.getByLabelText('Which') as HTMLSelectElement).value).toBe('1950')
    fireEvent.change(screen.getByLabelText('How many'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Golden oldies', target: 4, rule: 'before', value: '1950', year: 2027 }))
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('repeat')
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('month')
  })

  it('shows the ideas in her four groups, without cover colours', () => {
    render(<NewChallengeForm books={[]} year={2027} onSave={() => {}} onCancel={() => {}} />)
    const ideas = screen.getByLabelText(/Start from an idea/) as HTMLSelectElement
    expect([...ideas.querySelectorAll('optgroup')].map((g) => g.label)).toEqual(['About the book', 'About my pile', 'About how I read', 'Fun & seasonal'])
    expect(ideas.textContent).not.toMatch(/cover/i)
    const counts = screen.getByLabelText('What counts') as HTMLSelectElement
    expect([...counts.options].map((o) => o.textContent)).not.toContain('Cover colour')
  })

  it('a seasonal idea comes back every year, only in its month', () => {
    const onSave = vi.fn()
    render(<NewChallengeForm books={[]} year={2027} onSave={onSave} onCancel={() => {}} />)
    const ideas = screen.getByLabelText(/Start from an idea/) as HTMLSelectElement
    const winter = [...ideas.options].find((o) => o.textContent?.includes('winter word'))!
    fireEvent.change(ideas, { target: { value: winter.value } })
    expect((screen.getByLabelText('When') as HTMLSelectElement).value).toBe('12')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0][0]).toMatchObject({ rule: 'titleword', value: 'winter', month: '12', repeat: true })
  })

  it('keeps an old cover-colour challenge as it was when she changes it', () => {
    const onSave = vi.fn()
    const start: OwnChallenge = { id: 'c1', name: 'Blue covers', target: 3, year: 2027, rule: 'colour', value: 'blue' }
    render(<NewChallengeForm books={[]} year={2027} start={start} onSave={onSave} onCancel={() => {}} />)
    expect((screen.getByLabelText('What counts') as HTMLSelectElement).value).toBe('colour')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0][0]).toMatchObject({ rule: 'colour', value: 'blue' })
  })

  it('saves "Every year" as a challenge that comes back', () => {
    const onSave = vi.fn()
    render(<NewChallengeForm books={[]} year={2027} onSave={onSave} onCancel={() => {}} />)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ten a year' } })
    fireEvent.click(screen.getByRole('button', { name: 'Every year' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0][0]).toMatchObject({ name: 'Ten a year', repeat: true })
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('untilDone')
  })
})

describe('a challenge that comes back every year', () => {
  it("counts the year on show, and says it comes back", () => {
    const c: OwnChallenge = { id: 'c1', name: 'Blue year', target: 2, year: 2026, rule: 'colour', value: 'blue', repeat: true }
    const books = [book('old', { finished: ['2026-05-01'] }), book('new')]
    render(<OwnChallengeCard challenge={c} books={books} year={2027} onShowBook={() => {}} editable onChange={() => {}} onDelete={() => {}} />)
    expect(screen.getByText(/comes back every year/)).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1')
    expect(screen.getAllByRole('button', { name: /^Book / }).map((b) => b.getAttribute('aria-label'))).toEqual(['Book new'])
  })
})

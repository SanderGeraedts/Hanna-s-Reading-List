import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => null,
  saveChallenges: async () => true,
}))

const { NewChallengeForm, OwnChallengeCard } = await import('./OwnChallenges')
const { BADGE_COLOURS, BADGE_PICTURES, cleanChallenges } = await import('#/lib/ownChallenges')
type OwnChallenge = import('#/lib/ownChallenges').OwnChallenge

/** Her own challenge's badge: she picks the picture and colour (Hanna, 2 Dec 2026). */

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#888888', status: 'read', readCount: 1, addedAt: 0, finished: ['2026-03-01'] })
afterEach(cleanup)

describe('picking her own challenge badge', () => {
  it('saves the picture and colour she picks', () => {
    const onSave = vi.fn()
    render(<NewChallengeForm books={[book('a')]} year={2026} onSave={onSave} onCancel={() => {}} />)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Butterflies' } })
    fireEvent.click(within(screen.getByRole('group', { name: 'Badge picture' })).getByRole('button', { name: '🦋' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lilac' }))
    expect(screen.getByRole('button', { name: 'Lilac' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0][0]).toMatchObject({ name: 'Butterflies', badge: '🦋', colour: 'lilac' })
  })

  it('leaves both out when she keeps the default, so the saved challenge stays small', () => {
    const onSave = vi.fn()
    render(<NewChallengeForm books={[book('a')]} year={2026} onSave={onSave} onCancel={() => {}} />)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Plain' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0][0].badge).toBeUndefined()
    expect(onSave.mock.calls[0][0].colour).toBeUndefined()
  })

  it('shows the badge on the card: grey until done, in her colour once done', () => {
    const c: OwnChallenge = { id: 'c1', name: 'Mine', target: 1, year: 2026, rule: 'any', badge: '🐝', colour: 'butter' }
    const props = { books: [book('a')], onShowBook: () => {}, editable: false, onChange: () => {}, onDelete: () => {} }
    render(<OwnChallengeCard challenge={{ ...c, target: 2 }} {...props} />)
    let mini = document.querySelector('.own-badge-mini')!
    expect(mini.textContent).toBe('🐝')
    expect(mini.className).toContain('locked')
    cleanup()
    render(<OwnChallengeCard challenge={c} {...props} />)
    mini = document.querySelector('.own-badge-mini')!
    expect(mini.className).toContain('earned')
    expect((mini as HTMLElement).style.getPropertyValue('--own-colour')).toBe('#f6e3a1')
  })
})

describe('keeping her badge when saved', () => {
  const base = { id: 'c1', name: 'Mine', target: 3, year: 2026, rule: 'any' }
  it('keeps a picture and colour from the lists, and drops anything else', () => {
    expect(cleanChallenges([{ ...base, badge: '🦄', colour: 'mint' }])[0]).toMatchObject({ badge: '🦄', colour: 'mint' })
    const odd = cleanChallenges([{ ...base, badge: '<script>', colour: '#ff0000' }])[0]
    expect(odd.badge).toBeUndefined()
    expect(odd.colour).toBeUndefined()
    // a challenge from before badges is byte-for-byte what it was
    expect(cleanChallenges([base])[0]).toEqual(base)
  })

  it('every picture and colour on offer survives a save', () => {
    for (const p of BADGE_PICTURES) expect(cleanChallenges([{ ...base, badge: p }])[0].badge).toBe(p)
    for (const c of BADGE_COLOURS) expect(cleanChallenges([{ ...base, colour: c.key }])[0].colour).toBe(c.key)
  })

  it('49 challenges with the longest picture and colour stay under the 20 kB field', () => {
    const longest = [...BADGE_PICTURES].sort((a, b) => b.length - a.length)[0]
    const many = Array.from({ length: 49 }, (_, i) => ({
      id: `c${(1_764_000_000_000 + i).toString(36)}abcd`,
      name: `Fantasy by Sarah J. Maas ${i}`.padEnd(60, '.'),
      target: 2000,
      year: 2026,
      rule: 'genre',
      value: 'Fantasy',
      unit: 'pages',
      and: 'author',
      andValue: 'Sarah J. Maas',
      badge: longest,
      colour: 'butter',
    }))
    const saved = cleanChallenges(many)
    expect(saved).toHaveLength(49)
    expect(new TextEncoder().encode(JSON.stringify(saved)).length).toBeLessThan(20 * 1024)
  })
})

import { describe, expect, it } from 'vitest'
import { demoCover, demoShelf } from './devDemo'

describe('demo covers (Hanna, 2 December)', () => {
  it('gives every demo book a drawn cover, so the year poster has something to show', () => {
    const shelf = demoShelf('2026-12-02')
    expect(shelf.every((b) => b.coverUrl?.startsWith('data:image/svg+xml'))).toBe(true)
    expect(shelf.some((b) => b.reactions?.length)).toBe(true)
  })
  it('keeps the title safe inside the picture', () => {
    const svg = decodeURIComponent(demoCover({ title: 'Tea & <Toast>', authors: ['A'], color: '#335577' }, 0))
    expect(svg).toContain('Tea &amp;')
    expect(svg).toContain('&lt;Toast&gt;')
  })
})

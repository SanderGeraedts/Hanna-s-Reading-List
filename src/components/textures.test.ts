import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEEP_GOLD, GOLD, contrastRatio, fadedSpine, inkFor, paintSpine, spineColours, spineInk, spineLettering } from './textures'
import type { Book } from '#/lib/library'
import type { WearTier } from '#/lib/bookLooks'

describe('spineColours (#180)', () => {
  it('letters a dark hardcover spine in off-white, not gold, with gold bands', () => {
    const { ink, bands } = spineColours('#1d2a44')
    expect(ink).toBe('#f6efe1')
    expect(ink).not.toBe(GOLD)
    expect(bands).toBe(GOLD)
  })

  it('letters a light spine in near-black, with deep-gold bands', () => {
    const { ink, bands } = spineColours('#f2e6c8')
    expect(ink).toBe('#1d1a16')
    expect(ink).not.toBe(DEEP_GOLD)
    expect(bands).toBe(DEEP_GOLD)
  })
})

describe('inkFor keeps spine lettering readable (T-0019)', () => {
  it('reads at 3:1 or better on every colour of a sweep', () => {
    for (let r = 0; r < 256; r += 16)
      for (let g = 0; g < 256; g += 16)
        for (let b = 0; b < 256; b += 16) {
          const bg = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
          expect(contrastRatio(inkFor(bg), bg)).toBeGreaterThanOrEqual(3)
        }
  })

  it('keeps white lettering on dark spines and dark lettering on light ones', () => {
    expect(inkFor('#1d2a44')).toBe('#f6efe1')
    expect(inkFor('#7a2e2e')).toBe('#f6efe1')
    expect(inkFor('#f2e6c8')).toBe('#1d1a16')
  })

  it('switches to dark lettering on a bright middle colour where white would be hard to read', () => {
    // bright green: below the brightness threshold, but white reads under 3:1
    expect(contrastRatio('#f6efe1', '#30c030')).toBeLessThan(3)
    expect(inkFor('#30c030')).toBe('#1d1a16')
  })
})

describe('the title reads on a faded spine too (T-0283)', () => {
  /** every wear with every colour of a sweep, on paper and on cloth */
  const sweep = (tiers: WearTier[], check: (bg: string, tier: WearTier, cloth: boolean) => void) => {
    for (const tier of tiers)
      for (let r = 0; r < 256; r += 15)
        for (let g = 0; g < 256; g += 15)
          for (let b = 0; b < 256; b += 15) {
            const bg = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
            for (const cloth of [false, true]) check(bg, tier, cloth)
          }
  }

  it('reads at 4.5:1 or better from three reads, on every colour', () => {
    sweep(['loved', 'battered'], (bg, tier, cloth) => {
      const { ground, ink } = spineLettering(bg, tier, cloth)
      expect(ground).toBe(fadedSpine(bg, tier, cloth))
      expect(contrastRatio(ink, ground), `${bg} ${tier}`).toBeGreaterThanOrEqual(4.5)
    })
  })

  it('keeps the title colour of a book read less than three times as it was', () => {
    sweep(['new', 'fresh', 'hint'], (bg, tier, cloth) => {
      expect(spineLettering(bg, tier, cloth), `${bg} ${tier}`).toEqual({ ground: bg, ink: spineColours(bg).ink })
    })
  })

  it('keeps the usual off-white and near-black where they already read', () => {
    expect(spineInk('#1d2a44')).toBe('#f6efe1')
    expect(spineInk('#f2e6c8')).toBe('#1d1a16')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('is lettered after the cloth has faded, in the ink that reads on it', () => {
    const calls: Array<{ what: string; fill: unknown; text?: string }> = []
    const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
      get: (kept, key: string) => {
        if (key in kept) return kept[key]
        if (key === 'measureText') return (t: string) => ({ width: t.length * 5 })
        if (key.startsWith('create')) return () => ({ addColorStop: () => {} })
        return (...a: unknown[]) => void calls.push({ what: key, fill: kept.fillStyle, text: String(a[0]) })
      },
    })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const book = { id: 'x', title: 'A Made Up Title', authors: ['Nobody'], color: '#a8893f', status: 'read', readCount: 5, formats: ['paperback'], pages: 300, addedAt: 0 } as unknown as Book
    paintSpine(book, { w: 0.18, h: 0.27, t: 0.03 }, false, undefined, 0, false, 'paperback')
    const veil = calls.findIndex((c) => c.what === 'fillRect' && c.fill === 'rgba(246, 238, 222, 0.2)')
    const title = calls.findIndex((c) => c.what === 'fillText' && c.text === book.title)
    expect(veil).toBeGreaterThan(-1)
    expect(title).toBeGreaterThan(veil)
    expect(calls[title].fill).toBe(spineInk(fadedSpine('#a8893f', 'battered')))
  })
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_FONT, DEFAULT_THEME, FONTS, THEMES, cleanFont, cleanTheme, fontHref, paletteFor } from './look'
import type { Palette } from './look'
import { DEFAULT_ROOM, cleanRoom } from './room'

describe('themes', () => {
  it('offers Classic (today), Pastel lilac, Cosy wood, Library green and Seasonal, Classic first', () => {
    expect(THEMES.map((t) => t.label)).toEqual(['Classic', 'Pastel lilac', 'Cosy wood', 'Library green', 'Seasonal'])
    expect(DEFAULT_THEME).toBe('classic')
  })

  it('Seasonal follows the season of the day; the others are themselves', () => {
    expect(paletteFor('seasonal', '2026-12-02')).toBe('winter')
    expect(paletteFor('seasonal', '2027-02-28')).toBe('winter')
    expect(paletteFor('seasonal', '2027-03-01')).toBe('spring')
    expect(paletteFor('seasonal', '2027-05-31')).toBe('spring')
    expect(paletteFor('seasonal', '2027-06-01')).toBe('summer')
    expect(paletteFor('seasonal', '2027-08-31')).toBe('summer')
    expect(paletteFor('seasonal', '2027-09-01')).toBe('autumn')
    expect(paletteFor('seasonal', '2027-11-30')).toBe('autumn')
    expect(paletteFor('seasonal', 'nonsense')).toBe('classic')
    expect(paletteFor('lilac', '2027-06-01')).toBe('lilac')
    expect(paletteFor('classic', '2027-06-01')).toBe('classic')
  })

  it('an unknown saved theme is Classic', () => {
    expect(cleanTheme('neon')).toBe('classic')
    expect(cleanTheme(undefined)).toBe('classic')
    expect(cleanTheme('library')).toBe('library')
  })
})

describe('fonts', () => {
  it('offers clean (today), bookish serif, round & friendly and handwritten titles, Clean first', () => {
    expect(FONTS.map((f) => f.id)).toEqual(['clean', 'bookish', 'round', 'handwritten'])
    expect(DEFAULT_FONT).toBe('clean')
  })

  it('loads nothing extra for today’s font and one free Google font (no key) for each other', () => {
    expect(fontHref('clean')).toBeUndefined()
    for (const f of FONTS.filter((x) => x.id !== 'clean')) {
      expect(f.href).toMatch(/^https:\/\/fonts\.googleapis\.com\/css2\?family=[^&]+&display=swap$/)
      expect(f.href).not.toMatch(/key=/)
    }
  })

  it('an unknown saved font is Clean & simple', () => {
    expect(cleanFont('wingdings')).toBe('clean')
    expect(cleanFont('round')).toBe('round')
  })
})

describe('kept with the room on this device', () => {
  it('defaults to today’s look, and an older saved room keeps it', () => {
    expect(DEFAULT_ROOM.theme).toBe('classic')
    expect(DEFAULT_ROOM.font).toBe('clean')
    const older = { ...DEFAULT_ROOM } as Partial<typeof DEFAULT_ROOM>
    delete older.theme
    delete older.font
    const r = cleanRoom(older)
    expect([r.theme, r.font]).toEqual(['classic', 'clean'])
  })

  it('remembers her choice', () => {
    const r = cleanRoom(JSON.parse(JSON.stringify({ ...DEFAULT_ROOM, theme: 'seasonal', font: 'handwritten' })))
    expect([r.theme, r.font]).toEqual(['seasonal', 'handwritten'])
  })
})

/* ---- every theme block in styles.css stays readable (WCAG AA) ---- */

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
const blockOf = (selector: string): string => {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`${selector} is missing`)
  return css.slice(start, css.indexOf('}', start))
}
const root = blockOf(':root')
const nightBlock = blockOf("html[data-night='on']")

type RGBA = [number, number, number, number]
function parse(colour: string, block: string): RGBA {
  const v = colour.trim()
  if (v.startsWith('var(')) return parse(tokenIn(v.slice(6, -1), block), block)
  if (v.startsWith('#')) {
    const n = parseInt(v.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
  }
  const m = v.match(/rgba?\(([^)]+)\)/)
  if (!m) throw new Error(`can't read ${colour}`)
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim())
  return [Number(r), Number(g), Number(b), Number(a)]
}
/** A token from the block, or from :root when the block leaves it alone. */
function tokenIn(name: string, block: string): string {
  const m = block.match(new RegExp(`--${name}:\\s*([^;]+);`)) ?? root.match(new RegExp(`--${name}:\\s*([^;]+);`))
  if (!m) throw new Error(`--${name} is not defined`)
  return m[1].trim()
}
const over = (top: RGBA, under: RGBA): RGBA => [
  top[0] * top[3] + under[0] * (1 - top[3]),
  top[1] * top[3] + under[1] * (1 - top[3]),
  top[2] * top[3] + under[2] * (1 - top[3]),
  1,
]
const luminance = ([r, g, b]: RGBA) => {
  const ch = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}
const contrast = (a: RGBA, b: RGBA) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const PALETTES: Palette[] = ['classic', 'lilac', 'wood', 'library', 'winter', 'spring', 'summer', 'autumn']

describe.each(PALETTES)('the %s colours', (palette) => {
  const block = palette === 'classic' ? root : blockOf(`html[data-theme='${palette}']`)
  const c = (name: string) => parse(tokenIn(name, block), block)
  // a card sits over the wallpaper: the pale lavender by day, the dark brown in night mode
  const walls = [parse(tokenIn('wall-top', root), root), parse(tokenIn('wall-top', nightBlock), nightBlock)]
  const cards = [...walls.map((w) => over(c('surface'), w)), c('surface-solid')]
  const buttons = cards.map((card) => over(c('surface-raised'), card))
  const hovered = cards.map((card) => over(c('surface-hover'), card))

  it.each(['text', 'muted', 'accent', 'danger', 'warning', 'pastel-lilac', 'pastel-pink', 'pastel-mint', 'pastel-blue', 'pastel-peach', 'pastel-butter'])(
    '--%s is readable on a card (4.5:1)',
    (name) => {
      for (const card of cards) expect(contrast(c(name), card)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('text and helper text are readable on a button and a chosen chip, hovered too', () => {
    for (const bg of [...buttons, ...hovered, ...cards.map((card) => over(c('accent-soft'), card))]) {
      expect(contrast(c('text'), bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c('muted'), bg)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('the ink on a gold (accent) button is readable, hovered too', () => {
    expect(contrast(c('accent-ink'), c('accent'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('accent-ink'), c('accent-hover'))).toBeGreaterThanOrEqual(4.5)
  })

  it('a chosen outline stands out from the card (3:1)', () => {
    for (const card of cards) expect(contrast(over(c('accent-line'), card), card)).toBeGreaterThanOrEqual(3)
  })
})

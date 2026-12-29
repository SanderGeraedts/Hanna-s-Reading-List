import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_FONT, FONTS, OLD_LOOK_VIEWS, cleanFont, fontHref, hasOldLook } from './look'
import { DEFAULT_ROOM, cleanRoom } from './room'

describe('the views that still have the old walnut cards (D-0149)', () => {
  it('are the worlds, the games and Darts, and no normal page', () => {
    for (const v of ['garden', 'valley', 'games', 'darts', 'bracket']) expect(hasOldLook(v), v).toBe(true)
    for (const v of ['dashboard', 'series', 'authors', 'stats', 'albums', 'calendar', 'challenges', 'azplan', 'lookback', 'settings', null, undefined]) expect(hasOldLook(v), String(v)).toBe(false)
  })
  it('only ever get fewer', () => expect(OLD_LOOK_VIEWS.length).toBeLessThanOrEqual(16))
})

describe('fonts', () => {
  it('offers round titles, bookish serif, round & friendly and handwritten titles, Round titles first', () => {
    expect(FONTS.map((f) => f.id)).toEqual(['clean', 'bookish', 'round', 'handwritten'])
    // the id stays 'clean': it is what her browsers have saved
    expect(FONTS[0].label).toBe('Round titles')
    expect(DEFAULT_FONT).toBe('clean')
  })

  it('loads nothing extra for today’s font and one free Google font (no key) for each other', () => {
    expect(fontHref('clean')).toBeUndefined()
    for (const f of FONTS.filter((x) => x.id !== 'clean')) {
      expect(f.href).toMatch(/^https:\/\/fonts\.googleapis\.com\/css2\?family=[^&]+&display=swap$/)
      expect(f.href).not.toMatch(/key=/)
    }
  })

  it('an unknown saved font is Round titles', () => {
    expect(cleanFont('wingdings')).toBe('clean')
    expect(cleanFont('round')).toBe('round')
  })
})

describe('kept with the room on this device', () => {
  it('a room saved before the font picker has the first font', () => {
    expect(cleanRoom({ wood: 'cherry' }).font).toBe('clean')
    expect(cleanRoom(JSON.parse(JSON.stringify({ ...DEFAULT_ROOM, font: 'handwritten' }))).font).toBe('handwritten')
  })

  it.each(['classic', 'lilac', 'wood', 'library', 'seasonal', 'neon', 7])('a saved colour theme (%s) is ignored; everything else she chose stays', (theme) => {
    const hers = { ...DEFAULT_ROOM, wood: 'cherry', wallpaper: 'midnight', font: 'bookish', night: 'on', plant: false, calmSounds: true, soundVolume: 0.7 } as const
    const r = cleanRoom(JSON.parse(JSON.stringify({ ...hers, theme })))
    expect(r).toEqual(hers)
    expect(r).not.toHaveProperty('theme')
  })
})

/* ---- the colours of styles.css stay readable (WCAG AA) ---- */

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
const blockOf = (selector: string): string => {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`${selector} is missing`)
  return css.slice(start, css.indexOf('}', start))
}
const root = blockOf(':root')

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

/* ---- the paper look (T-0275, every page since T-0290): both states, every pair of the design's table ---- */

const PASTELS = ['lilac', 'pink', 'mint', 'blue', 'peach', 'butter']
const paperDay = root
const paperCandle = blockOf("html[data-candle='on']")
const walnut = blockOf("[data-look='walnut']")
const namesIn = (block: string) => [...block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--([\w-]+):/g)].map((m) => m[1])

describe.each([
  ['by day', paperDay],
  // by candlelight what its own block leaves alone comes from the day's block
  ['by candlelight', paperCandle + paperDay],
])('the paper look %s', (_, block) => {
  const c = (name: string) => parse(tokenIn(name, block), block)
  const under = ['surface', 'surface-sunken', 'surface-raised', 'surface-hover', 'glow'].map(c)
  const least = (inks: string[], grounds: RGBA[], atLeast: number) => {
    for (const ink of inks) for (const g of grounds) expect(contrast(c(ink), g), `--${ink}`).toBeGreaterThanOrEqual(atLeast)
  }

  it('text, titles, links, warnings and every pastel word read on card, well, button and hover (4.5:1)', () => {
    least(['text', 'muted', 'title', 'accent', 'accent-hover', 'warning', 'danger', 'success', ...PASTELS.map((p) => `pastel-${p}`)], under, 4.5)
  })
  it('the ink on a lilac button, hovered too, on every pastel fill and on gold (4.5:1)', () => {
    least(['button-ink'], [c('button-fill'), c('button-hover'), c('pastel-lilac-soft')], 4.5)
    least(['fill-ink'], PASTELS.map((p) => c(`fill-${p}`)), 4.5)
    least(['pastel-ink'], PASTELS.map((p) => c(`pastel-${p}`)), 4.5)
    least(['gold-ink'], [c('gold-fill'), c('gold-soft')], 4.5)
    least(['accent-ink'], [c('accent')], 4.5)
  })
  it('text and helper text on every soft wash (4.5:1)', () => {
    least(['text', 'muted'], [...PASTELS.map((p) => c(`pastel-${p}-soft`)), c('accent-soft')], 4.5)
  })
  it('stars, edges, bars and the softer big number (3:1)', () => {
    least(['gold', 'button-line', 'accent-line', 'border-strong', ...PASTELS.map((p) => `line-${p}`)], under, 3)
  })
  it('a calendar day reads in each of its four lilac steps (4.5:1)', () => {
    const steps = ['surface-sunken', 'pastel-lilac-soft', 'fill-lilac'].map(c)
    least(['text'], steps, 4.5)
  })
})

describe('candlelight', () => {
  const at = (name: string, block: string) => parse(tokenIn(name, block), block)
  it('nothing is near-white, and every ground is darker than by day', () => {
    for (const g of ['surface', 'surface-sunken', 'surface-raised', 'surface-hover', 'glow']) {
      expect(luminance(at(g, paperCandle)), g).toBeLessThan(0.86)
      if (g !== 'glow') expect(luminance(at(g, paperCandle)), g).toBeLessThan(luminance(at(g, paperDay)))
    }
  })
  it('gives every colour of the day its own value, unless it points at another', () => {
    const candle = new Set([...namesIn(paperCandle), ...namesIn(blockOf("html[data-candle='on']:not([data-wallpaper='midnight'])"))])
    // the 3D room's wall has its own evening; the darts board and the walk-on are the same plum all day
    const same = /^(wall-|darts-(plum|walkon)$)/
    const loose = namesIn(root).filter((n) => /^(#|rgba?\()/.test(tokenIn(n, root)) && !same.test(n) && !candle.has(n))
    expect(loose).toEqual([])
  })
})

describe('the walnut cards of what is not converted yet', () => {
  const c = (name: string) => parse(tokenIn(name, walnut), walnut)
  it('their letters read on the walnut card on every page colour, and on a button (4.5:1)', () => {
    for (const sel of [':root', "html[data-wallpaper='midnight']", "html[data-night='on'][data-night='on']"]) {
      const card = over(c('surface'), parse(tokenIn('page', blockOf(sel)), blockOf(sel)))
      for (const ink of ['text', 'muted', 'accent', 'warning', 'danger', 'success', ...PASTELS.map((p) => `pastel-${p}`)]) {
        expect(contrast(c(ink), card), ink).toBeGreaterThanOrEqual(4.5)
        expect(contrast(c(ink), over(c('surface-raised'), card)), ink).toBeGreaterThanOrEqual(4.5)
      }
    }
    expect(contrast(c('button-ink'), c('button-fill'))).toBeGreaterThanOrEqual(4.5)
  })
  it('have a value of their own for every card colour, and name no page, header or pill colour', () => {
    const names = new Set(namesIn(walnut))
    const everyones = /^(page|header|pill|wall|cover-line)/
    expect([...names].filter((n) => everyones.test(n))).toEqual([])
    expect(namesIn(paperCandle).filter((n) => !everyones.test(n) && !names.has(n))).toEqual([])
  })
})

describe('the plain page behind everything', () => {
  const lavender = root
  const midnight = blockOf("html[data-wallpaper='midnight']")
  const candle = blockOf("html[data-candle='on']:not([data-wallpaper='midnight'])") + paperCandle
  const candleMidnight = blockOf("html[data-candle='on'][data-wallpaper='midnight']") + paperCandle
  const night = blockOf("html[data-night='on'][data-night='on']")
  const PAGES: Array<[string, string]> = [
    ['lavender', lavender],
    ['midnight', midnight],
    ['lavender by candlelight', candle],
    ['midnight by candlelight', candleMidnight],
    ['night mode', night],
  ]
  it.each(PAGES)('%s: the title and the ink straight on it read (4.5:1)', (_, block) => {
    const page = parse(tokenIn('page', block), block)
    for (const ink of ['page-title', 'header-ink', 'header-muted']) expect(contrast(parse(tokenIn(ink, block), block), page), ink).toBeGreaterThanOrEqual(4.5)
  })
  it.each(PAGES)('%s: the header and its buttons read (4.5:1)', (_, block) => {
    const band = parse(`rgb(${tokenIn('header-fade', block)})`, block)
    for (const ink of ['page-title', 'header-ink', 'header-muted']) expect(contrast(parse(tokenIn(ink, block), block), band), ink).toBeGreaterThanOrEqual(4.5)
    for (const bg of ['pill-bg', 'pill-hover']) {
      const v = tokenIn(bg, block)
      const pill = over(parse(v === '#fff' ? '#ffffff' : v, block), band)
      for (const ink of ['pill-ink', 'pill-muted']) expect(contrast(parse(tokenIn(ink, block), block), pill), `${ink} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('the round letters (Nunito 800, SIL Open Font License)', () => {
  const at = (...p: string[]) => join(process.cwd(), ...p)
  it('is one small file with its licence beside it', () => {
    expect(readFileSync(at('public', 'fonts', 'nunito-800-latin.woff2')).length).toBeLessThanOrEqual(20 * 1024)
    expect(readFileSync(at('public', 'fonts', 'OFL.txt'), 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })
  it('is never preloaded, and is one token for every title', () => {
    for (const f of [['src', 'routes', '__root.tsx'], ['src', 'routes', 'index.tsx'], ['public', 'sw.js']]) expect(readFileSync(at(...f), 'utf8')).not.toContain('nunito')
    expect(css.match(/'Nunito Round'/g)).toHaveLength(2)
    expect(tokenIn('title-font', root)).toMatch(/^ui-rounded, 'Nunito Round'/)
  })
})

describe('found in the UX review of the sample (T-0275)', () => {
  it('no code comment stands as text between two tags in the app’s page', () => {
    // a `//` line after a `>` in JSX is drawn on the page
    const page = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')
    expect(page).not.toMatch(/<[A-Z][\w.]*(?: [^<>\n]*)?>\r?\n\s*\/\/ [^\n]*\r?\n\s*</)
  })
  it('the pencil beside the panel’s title is helper ink, not faded', () => {
    expect(blockOf('.panel-book .rename.rename')).toMatch(/color: var\(--muted\);\s*opacity: 1;/)
  })
})

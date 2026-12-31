import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ACCENTS, DEFAULT_FONT, FONTS, cleanFont, fontHref } from './look'
import { PERSON_COLOURS } from '#/components/darts/predict/colours'
import { DEFAULT_ROOM, cleanRoom } from './room'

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

// the last six are only an accent of a world or a game (D-0152)
const PASTELS = ['lilac', 'pink', 'mint', 'blue', 'peach', 'butter', 'leaf', 'iris', 'teal', 'sand', 'orchid', 'coral']
const paperDay = root
const paperCandle = blockOf("html[data-candle='on']")
const film = blockOf("[data-look='film']")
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

/** `color-mix(in srgb, a n%, b)` */
const mix = (a: RGBA, n: number, b: RGBA): RGBA => [0, 1, 2, 3].map((i) => a[i] * n + b[i] * (1 - n)) as RGBA

describe.each([
  ['by day', paperDay, root],
  ['by candlelight', paperCandle + paperDay, blockOf("html[data-candle='on']:not([data-wallpaper='midnight'])")],
])('the accents of the worlds and games %s (D-0152)', (_, block, page) => {
  const c = (name: string) => parse(tokenIn(name, block), block)
  const atLeast = (a: RGBA, b: RGBA, n: number, what: string) => expect(contrast(a, b), what).toBeGreaterThanOrEqual(n)
  it.each(ACCENTS)('%s: its button, titles and edges read', (a) => {
    const [ink, wash, fill, line] = [c(`pastel-${a}`), c(`pastel-${a}-soft`), c(`fill-${a}`), c(`line-${a}`)]
    // the main button, and hovered as [data-accent] mixes it
    atLeast(c('button-ink'), fill, 4.5, 'button')
    atLeast(c('button-ink'), mix(fill, 0.85, line), 4.5, 'button, hovered')
    // titles and links on a card, in a well and straight on the page
    const grounds = [c('surface'), c('surface-sunken'), parse(tokenIn('page', page), page)]
    for (const g of grounds) {
      atLeast(ink, g, 4.5, 'title')
      atLeast(line, g, 3, 'edge')
    }
    atLeast(mix(ink, 0.82, c('text')), c('surface'), 4.5, 'link, hovered')
    for (const t of [c('text'), c('muted'), ink]) atLeast(t, wash, 4.5, 'on its wash')
    // on the dark pages the page's own title takes the fill
    for (const dark of ["html[data-night='on'][data-night='on']", "html[data-wallpaper='midnight']", "html[data-candle='on'][data-wallpaper='midnight']"]) atLeast(fill, parse(tokenIn('page', blockOf(dark)), blockOf(dark)), 4.5, `title on ${dark}`)
  })
})

describe('the Night page, always its own dark (D-0152)', () => {
  const night = blockOf('.night-page')
  const c = (name: string) => parse(tokenIn(name, night), night)
  it('its text, iris and gold read on the page, a card, a panel and a chosen thing, by day and by night', () => {
    const page = c('page')
    const card = over(c('surface'), page)
    for (const under of [page, card, c('surface-solid')]) {
      for (const ink of ['text', 'muted', 'title', 'page-title', 'accent', 'accent-hover', 'gold', 'header-ink', 'header-muted', 'warning', 'danger', 'success']) expect(contrast(c(ink), under), ink).toBeGreaterThanOrEqual(4.5)
      for (const edge of ['accent-line', 'button-line', 'tint-fill']) expect(contrast(c(edge), under), edge).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(c('text'), over(c('accent-soft'), card)), 'text on what is chosen').toBeGreaterThanOrEqual(4.5)
    for (const fill of ['button-fill', 'button-hover']) expect(contrast(c('button-ink'), c(fill)), fill).toBeGreaterThanOrEqual(4.5)
  })
  it('gold is not one of its buttons, and the paper of its cards is its own', () => {
    expect(night).toMatch(/--paper: var\(--surface\);/)
    for (const t of ['button-fill', 'accent', 'title']) expect(tokenIn(t, night)).toBe('#b9c0f2')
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

describe('the header at dusk (T-0286 review)', () => {
  it('glides from the day’s own colours to the candle’s', () => {
    const dusk = blockOf('html[data-dusk] :is(.topbar:not(.on-page), .bottom-bar, .zoom-controls, .shelf-pan)')
    const names = namesIn(dusk).filter((n) => n !== 'candle')
    expect(names.length).toBeGreaterThan(5)
    for (const n of names) expect(tokenIn(n, dusk), n).toBe(`color-mix(in srgb, ${tokenIn(n, paperCandle)} var(--candle), ${tokenIn(n, root)})`)
    for (const [sel, day, candle] of [
      ["html[data-dusk]:not([data-wallpaper='midnight']) .topbar:not(.on-page)", root, "html[data-candle='on']:not([data-wallpaper='midnight'])"],
      ["html[data-dusk][data-wallpaper='midnight'] .topbar:not(.on-page)", blockOf("html[data-wallpaper='midnight']"), "html[data-candle='on'][data-wallpaper='midnight']"],
    ] as const) {
      const at = (share: number) => [...tokenIn('header-fade', blockOf(sel)).matchAll(/calc\((\d+) ([+-]) (\d+) \* var\(--dusk\)\)/g)].map(([, a, s, b]) => Number(a) + (s === '-' ? -1 : 1) * Number(b) * share).join(', ')
      expect(at(0)).toBe(tokenIn('header-fade', day))
      expect(at(1)).toBe(tokenIn('header-fade', blockOf(candle)))
    }
  })
})

describe('the full-screen stories, dark with gold (T-0300)', () => {
  // a name the film block leaves alone would come from the page around it, light or dark
  const c = (name: string) => parse(tokenIn(name, film), film)
  it('their letters read on the film and its cards, whatever page colour lies under it (4.5:1)', () => {
    for (const sel of [':root', "html[data-wallpaper='midnight']", "html[data-night='on'][data-night='on']"]) {
      const card = over(c('surface'), parse(tokenIn('page', blockOf(sel)), blockOf(sel)))
      for (const ink of ['text', 'title', 'muted', 'accent', 'gold', 'pastel-lilac'])
        for (const g of [c('bg'), card, over(c('surface-raised'), card)]) expect(contrast(c(ink), g), ink).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(c('button-ink'), c('button-fill'))).toBeGreaterThanOrEqual(4.5)
  })
  it('name no page, header or pill colour', () => {
    expect(namesIn(film).filter((n) => /^(page|header|pill|wall|cover-line)/.test(n))).toEqual([])
  })
  it('are the only dark thing left: the old walnut look is gone (D-0149)', () => {
    expect(css).not.toMatch(/data-look='(?!film)|old-look/)
    const asks = ['YearStory', 'SeasonStory', 'ShelfReplay']
    for (const f of readdirSync(join(process.cwd(), 'src'), { recursive: true, encoding: 'utf8' }).filter((x) => x.endsWith('.tsx') && !x.endsWith('.test.tsx'))) {
      const looks = [...readFileSync(join(process.cwd(), 'src', f), 'utf8').matchAll(/data-look=(\S+)/g)].map((m) => m[1])
      expect(looks.filter((x) => x !== '"film"'), f).toEqual([])
      if (looks.length) expect(asks.some((x) => f.includes(x)), f).toBe(true)
    }
  })
})

describe('the scenes of Darts, the same by day and at night (T-0300)', () => {
  it('the green TV board: cream, helper text, gold and everyone’s colour read on each of its greens (4.5:1)', () => {
    const board = blockOf(':is(.bracket-tv .dash-card, .bracket-bar)')
    const c = (name: string) => parse(tokenIn(name, board), board)
    const greens = ['surface', 'surface-raised', 'surface-sunken', 'surface-hover'].map(c)
    for (const g of greens) {
      for (const ink of ['text', 'muted', 'title', 'accent', 'gold', 'success']) expect(contrast(c(ink), g), ink).toBeGreaterThanOrEqual(4.5)
      // a person's colour is the round behind a letter; nobody hovers it
      if (g !== greens[3]) for (const p of PERSON_COLOURS) expect(contrast(parse(p, board), g), p).toBeGreaterThanOrEqual(4.5)
      expect(contrast(over(c('border-strong'), g), g), 'the edge of a button').toBeGreaterThanOrEqual(3)
    }
    expect(contrast(c('surface-sunken'), c('text')), 'a chosen name').toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('gold-ink'), c('gold-fill')), 'a winner').toBeGreaterThanOrEqual(4.5)
    for (const f of ['button-fill', 'button-hover']) expect(contrast(c('button-ink'), c(f)), f).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('pastel-ink'), c('danger')), 'a seed').toBeGreaterThanOrEqual(4.5)
    for (const p of PERSON_COLOURS) expect(contrast(parse(tokenIn('fill-ink', root), root), parse(p, root)), `a letter on ${p}`).toBeGreaterThanOrEqual(4.5)
    // no evening or night of its own: a board on TV
    expect(css).not.toMatch(/html\[data-(?:night|candle)[^{]*\.bracket-(?:tv|bar)/)
  })
  it('the plum score bug, the live score and the walk-on: every letter reads (4.5:1)', () => {
    const plum = blockOf(':is(.darts-board, .darts-live, .darts-walkon)')
    for (const ground of ['darts-plum', 'darts-walkon'])
      for (const ink of ['text', 'title', 'muted', 'accent', 'darts-lilac', 'darts-pink', 'darts-peach', 'darts-butter', 'darts-mint', 'darts-sky']) expect(contrast(parse(tokenIn(ink, plum), plum), parse(tokenIn(ground, root), root)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
  })
  it('won, lost and chosen never differ by colour alone', () => {
    for (const sel of ['.bracket-player.lost .bracket-name', '.bracket-tree-btn.lost .bracket-name', '.tonight-player.lost .tonight-name', '.bracket-player.dead .bracket-name']) expect(blockOf(sel), sel).toContain('text-decoration: line-through')
    for (const sel of ['.bracket-player.on', '.bracket-player.won', '.bracket-tree-btn.mine', '.bracket-tree-btn.won', '.bracket-mode.on', '.bracket-who-btn.on', '.darts-tab.on', '.darts-week-day.on', '.tonight-player.mine', '.darts-level-choice.on']) expect(blockOf(sel), sel).toMatch(/font-weight: 700/)
    // a lost player is struck through and quiet, not half invisible
    for (const sel of ['.bracket-player.lost', '.bracket-tree-btn.lost', '.bracket-leaders tr.out', '.tonight-player.lost:not(.mine)']) {
      expect(blockOf(sel), sel).toContain('color: var(--muted)')
      expect(blockOf(sel), sel).not.toContain('opacity')
    }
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

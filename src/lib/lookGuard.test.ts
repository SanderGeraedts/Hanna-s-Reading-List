import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { declarations, inlineLoose, looseIn, looseKind } from './lookGuard'
import type { Loose } from './lookGuard'
import { OLD_LOOK_VIEWS } from './look'

/**
 * Every normal page is built from one set of letters, corners, shadows and colours: the tokens at
 * the top of styles.css (D-0149). This test finds what is written out instead. When it fails, use
 * the token nearest to your value; a new size or colour of its own is a new token, and a design.
 */

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), 'utf8').replace(/\r\n/g, '\n')
const css = read('src', 'styles.css')
const decls = declarations(css)

/** Sections of styles.css (by the start of their heading) that are not converted yet, with their task. Only gets shorter. */
const NOT_YET: Record<string, string> = {
  'make a wish': 'T-0291, pop-ups',
  'the monthly wrap-up': 'T-0291, pop-ups',
  'the finishing party': 'T-0291, pop-ups',
  'missing details': 'T-0291, pop-ups',
  'the pile tournament': 'T-0291, pop-ups',
  'her dog (T-0154)': 'T-0291, pop-ups',
  "her dog's walks": 'T-0291, pop-ups',
  'the 🐾 button': 'T-0291, pop-ups',
  'her dog: About her': 'T-0291, pop-ups',
  'the year poster': 'T-0291, pop-ups',
  'podcasts': 'T-0291, pop-ups',
  'the podcast treehouse': 'T-0291, pop-ups',
  'The Advent calendar': 'T-0291, pop-ups',
  'Sinterklaas': 'T-0291, pop-ups',
  'her concerts': 'T-0291, pop-ups',
  '📦 Blind date': 'T-0291, pop-ups',
  '📔 Reading journal': 'T-0291, pop-ups',
  'the shelf replay': 'T-0291, pop-ups',
  'scan a barcode': 'T-0291, pop-ups',
  'little magic moments': 'T-0291, pop-ups',
  'the book creatures': 'T-0292, worlds',
  'eggs, the album': 'T-0292, worlds',
  'the creature shop': 'T-0292, worlds',
  'the reading garden': 'T-0292, worlds',
  "the garden's tools": 'T-0292, worlds',
  'a closer look': 'T-0292, worlds',
  'D-0083': 'T-0292, worlds',
  'customer orders': 'T-0292, worlds',
  'music (T-0156)': 'T-0292, worlds',
  'the cottage builder': 'T-0292, worlds',
  'the 🎻 Orchestra': 'T-0292, worlds',
  'her star sky': 'T-0292, worlds',
  'Counting sheep': 'T-0292, worlds',
  'The night stage': 'T-0292, worlds',
  '🌙 Night page': 'T-0292, worlds',
  'the patchwork quilt': 'T-0292, worlds',
  'the 🏛️ Village museum': 'T-0292, worlds',
  'Someday, round 2': 'T-0292, worlds',
  '❄️ Snow globes': 'T-0292, worlds',
  '🏞️ Valley': 'T-0292, worlds',
  '📖 Pop-up book': 'T-0292, worlds',
  '🐨 Home': 'T-0292, worlds',
  '🛋️ Reading nook': 'T-0292, worlds',
  '🛂 the reading passport': 'T-0292, worlds',
  '🍭 the Sweet shop': 'T-0292, worlds',
  '🧁 the Macarons page': 'T-0292, worlds',
  'the bookshop': 'T-0296, games and Darts',
  'darts (T-0150)': 'T-0296, games and Darts',
  'darts part 3': 'T-0296, games and Darts',
  'darts part 2': 'T-0296, games and Darts',
  'the Games page': 'T-0296, games and Darts',
  'Bookbinding': 'T-0296, games and Darts',
  'the prediction brackets': 'T-0296, games and Darts',
  'Games: readable': 'T-0296, games and Darts',
  'More Packing': 'T-0296, games and Darts',
  '🥕 Veg patch': 'T-0296, games and Darts',
  'the Darts page': 'T-0296, games and Darts',
  'the Darts tab row': 'T-0296, games and Darts',
}

/** Drawings: a thing shown, not a part of the page. Only gets shorter, or a new one with its reason. */
const ALLOWED: Array<[RegExp, string]> = [
  [/^\.(?:album-(?:nook|spine|book|page|turn)|nook-|spine-|story-album)|^html\[data-night='on'\] \.album-page|^\.pattern-(?:gingham|dots|stripes|paper|linen|flowers)$/, 'the shelf with her albums, and an open album, are a scrapbook of their own'],
  [/^\.azscarf/, 'the knitted scarf is the A–Z plan page’s one picture'],
  [/^\.room-swatch|^\.wood-|^\.paper-(?:lavender|midnight)|^\.pattern-(?:swatch|\w+\.on-)/, 'samples of the room’s own woods and wallpapers'],
  [/^\.evening-|^\.sparkle-burst/, 'light and dust over the 3D room'],
  [/^\.medal/, 'a felt medal (D-0038)'],
  [/^\.felt-patch|^\.album-inline/, 'the felt stickers of the albums and the month stamps'],
  [/^\.dash-cover\.blank|^\.series-s(?:helf|pine)/, 'a book’s own colour, and the little wooden shelf'],
  [/^\.btn\.storytel-link/, 'Storytel’s own orange'],
  [/^\.spice-fill/, 'hot peppers'],
]

/** What still stood loose on the normal pages when this test came in (T-0290, step 2). Only goes down. */
const LEFT: Record<string, number> = {
}

const isNotYet = (section: string) => Object.keys(NOT_YET).some((s) => section.startsWith(s))
const allowed = (l: Loose) => ALLOWED.some(([re]) => re.test(l.selector))
const loose = looseIn(decls).filter((l) => !isNotYet(l.section) && !allowed(l))

/** The value of a token of a kind, to name the nearest one in a failure. */
const tokens = decls.filter((d) => d.selector === ':root')
const px = (v: string) => (/^[\d.]+rem/.test(v) ? parseFloat(v) * 16 : /^[\d.]+px/.test(v) ? parseFloat(v) : NaN)
const rgb = (v: string) => {
  const m = v.match(/#([0-9a-f]{6})\b/i)
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
  const r = v.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/)
  return r ? r.slice(1, 4).map(Number) : null
}
function nearest(l: Loose): string {
  const far = (d: { prop: string; value: string }): number => {
    if (l.kind === 'letters') return d.prop.startsWith('--fs-') ? Math.abs(px(d.value) - px(l.value)) : NaN
    if (l.kind === 'corners') return d.prop.startsWith('--radius-') ? Math.abs(px(d.value) - px(l.value)) : NaN
    if (l.kind === 'shadow') return d.prop === '--shadow-card' ? 0 : NaN
    const [a, b] = [rgb(d.value), rgb(l.value)]
    return a && b ? a.reduce((n, x, i) => n + (x - b[i]) ** 2, 0) : NaN
  }
  const best = tokens.map((d) => [far(d), d.prop] as const).filter(([n]) => !Number.isNaN(n)).sort((x, y) => x[0] - y[0])[0]
  return best ? `var(${best[1]})` : 'a token'
}
const say = (l: Loose) => `styles.css:${l.line} ${l.selector.slice(0, 80)} { ${l.prop}: ${l.value} } -> ${nearest(l)}`

describe('the shared set (D-0149)', () => {
  it('no section of a normal page has more loose values than it is known to have', () => {
    const by = new Map<string, Loose[]>()
    for (const l of loose) by.set(l.section, [...(by.get(l.section) ?? []), l])
    for (const [section, list] of by) expect(list.length <= (LEFT[section] ?? 0) ? [] : list.map(say), section).toEqual([])
    // and what was cleaned up stays clean
    for (const [section, n] of Object.entries(LEFT)) expect(by.get(section)?.length ?? 0, `LEFT['${section}'] can go down`).toBe(n)
  })

  it('the lists only get shorter, and name what is there', () => {
    expect(Object.keys(NOT_YET).length).toBeLessThanOrEqual(58)
    expect(ALLOWED.length).toBeLessThanOrEqual(9)
    expect(OLD_LOOK_VIEWS.length).toBeLessThanOrEqual(16)
    const sections = [...new Set(decls.map((d) => d.section))]
    for (const s of Object.keys(NOT_YET)) expect(sections.some((x) => x.startsWith(s)), s).toBe(true)
    for (const [re] of ALLOWED) expect(decls.some((d) => re.test(d.selector)), String(re)).toBe(true)
  })

  it('no new loose gaps: the number of different ones only falls', () => {
    const gaps = new Set(decls.filter((d) => /^(?:gap|row-gap|column-gap|padding|margin)(?:-|$)/.test(d.prop) && !isNotYet(d.section)).flatMap((d) => d.value.match(/(?<![\w-])\.?\d[\d.]*(?:rem|px|em)\b/g) ?? []))
    expect(gaps.size).toBeLessThanOrEqual(55)
  })

  it('no loose value in the style={{…}} of a normal page', () => {
    // the drawings, the worlds, the games and Darts have folders and files of their own
    const NORMAL = /^(?:AuthorsPage|SeriesPage|Stats\w*|CalendarPage|Challenge\w*|Dashboard\w*|DayStrip|LookBack\w*|NewBlocks|PictureBlocks|ReadingTodayCard|WaitingCard|YourWeekCard|MoreGoals|RoomPanel|ShelfBar|SearchRow|BookPanel|HolidaySetting|AzPlanPage|AlphabetCard|SignIn|PageTabs|UpNext|TreatsBlock|MyYearCard|WelcomeCard|MonthStamps|WrapUpCard|common|settings\/\w+)\.tsx$/
    const dir = join(process.cwd(), 'src', 'components')
    const files = (readdirSync(dir, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => NORMAL.test(f) && !f.includes('.test.'))
    expect(files.length).toBeGreaterThan(20)
    const found = files.flatMap((f) => inlineLoose(readFileSync(join(dir, f), 'utf8')).map((v) => `${f}: ${v}`))
    expect(found, 'write a class with a token instead').toEqual([])
    expect(inlineLoose("<p style={{ fontSize: '0.83rem', color: '#fff' }} />")).toHaveLength(2)
    expect(inlineLoose("<p style={{ borderRadius: 12 }} />")).toHaveLength(1)
    expect(inlineLoose("<p style={{ background: b.color || '#8a7a9a', width: '40%', color: 'var(--muted)' }} />")).toEqual([])
  })

  it('finds each kind of loose value, and leaves the shared set alone', () => {
    const bad: Array<[string, string]> = [['font-size', '0.83rem'], ['font-family', 'Georgia, serif'], ['border-radius', '12px'], ['box-shadow', '0 2px 4px var(--border)'], ['color', '#fff'], ['background', 'rgba(0, 0, 0, 0.2)'], ['border', '1px solid white'], ['border', '1px dashed var(--border)'], ['--mine', '#123456']]
    for (const [p, v] of bad) expect(looseKind(p, v), `${p}: ${v}`).not.toBeNull()
    const good: Array<[string, string]> = [['font-size', 'var(--fs-body)'], ['border-radius', 'var(--radius-card) var(--radius-card) 0 0'], ['border-radius', '50%'], ['box-shadow', 'inset 0 0 0 2px var(--accent), var(--shadow-card)'], ['color', 'currentColor'], ['background', 'color-mix(in srgb, var(--accent) 20%, transparent)'], ['white-space', 'nowrap']]
    for (const [p, v] of good) expect(looseKind(p, v), `${p}: ${v}`).toBeNull()
  })
})

describe('the old look is gone', () => {
  it('no colour theme, and no prefix for the paper: paper is what everything is', () => {
    expect(css).not.toMatch(/data-theme|data-look='paper'|data-page-look|var\(--serif\)/)
    const files = (readdirSync(join(process.cwd(), 'src'), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
    for (const f of files) expect(read('src', f), f).not.toMatch(/data-theme|dataset\.theme|data-page-look|usePaper|look="paper"/)
  }, 30_000)
})

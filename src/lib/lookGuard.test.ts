import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { declarations, inlineLoose, looseIn, looseKind } from './lookGuard'
import type { Loose } from './lookGuard'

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
}

/** Drawings: a thing shown, not a part of the page. Only gets shorter, or a new one with its reason. */
const ALLOWED: Array<[RegExp, string]> = [
  [/^\.(?:album-(?:nook|spine|book|page|turn)|nook-|spine-|story-album)|^html\[data-night='on'\] \.album-page|^\.pattern-(?:gingham|dots|stripes|paper|linen|flowers)$/, 'the shelf with her albums, and an open album, are a scrapbook of their own'],
  [/^\.azscarf/, 'the knitted scarf is the A–Z plan page’s one picture'],
  [/^\.room-swatch|^\.wood-|^\.paper-(?:lavender|midnight)|^\.pattern-(?:swatch|\w+\.on-)/, 'samples of the room’s own woods and wallpapers'],
  [/^\.evening-|^\.sparkle-|^\.cosy-fire-glow|^\.ny-fireworks$/, 'light and dust over the 3D room'],
  [/^\.medal/, 'a felt medal (D-0038)'],
  [/^\.felt-patch|^\.album-inline/, 'the felt stickers of the albums and the month stamps'],
  [/^\.dash-cover\.blank|^\.series-s(?:helf|pine)/, 'a book’s own colour, and the little wooden shelf'],
  [/^\.btn\.storytel-link/, 'Storytel’s own orange'],
  [/^\.spice-fill/, 'hot peppers'],
  [/^\.journal-/, 'the reading journal is a felt book with drawn pages'],
  [/^\.(?:concert-gala|gala-|concert-ticket)/, 'the gala on its stage, and the paper ticket'],
  [/^\.(?:th-|walk-(?:map|land))/, 'the drawn treehouse, and the map in the postcard book'],
  [/^\.(?:advent-|blind-parcel|sint-present)|^button\.advent-door/, 'little doors and wrapped presents'],
  [/^\.scanner/, 'the lines and words over the camera’s picture'],
]

/** The scene of a world, which keeps its own colours and letters whatever the look around it does (D-0152). */
const SCENES: Array<[RegExp, string]> = [
  [/^\.sweet-(?:shop(?: \.sweet-sign.*)?|awning|sign|plank|empty-sign|glint)$/, 'scene: the shop front with its awning, sign on its cords and planks, and the light on a star'],
  [/^\.macaron(?:-(?:page|scene|tag|portrait)|::before)?$/, 'scene: the pink wallpaper behind the cake stand (also in the label, where a black macaron needs it), the paper tag on it, and the outline and shadow of a crocheted macaron'],
  [/^\.mbox(?!-note)/, 'scene: the cardboard gift boxes with their paper and handwritten labels, on the table and opened'],
  [/^\.valley-(?:scroll|hit|label|sign)/, 'scene: the felt valley and the name tags sewn on it'],
  [/^\.aq-/, 'scene: the tanks with their water, plants and fish'],
  [/^\.tree-(?:art|crown)/, 'scene: the tree in its light sky'],
  [/^\.den-(?:stage|fade)/, 'scene: the den before it is drawn, and its veil'],
  [/^\.garden-(?:stage|block-stage|plant|spot|border|sheep-more|mover|guest|job)|^\.gh-/, 'scene: the lawn with its plants, today’s small jobs in their light, the visitor and the hidden find, and the greenhouse, outside and in'],
  [/^\.ck-|^\.fs-(?:art|note|sign|winter|harvest)|^\.shop-sign-text/, 'scene: the drawn cottages, shops and festival, with their little signs'],
  [/^\.vp-(?!card|books|shop-books|tree-keepsake|foot|news|top|tile)/, 'scene: the hillside with its lane, houses, sky and what the residents say'],
  [/^\.mu-(?:hall|floor|piece|spot|plate|figure|plinth|sparkle|cabinet|glare|empty|plaque|night|case)/, 'scene: the dark halls of the museum with their plinths, cabinets and plaques'],
  [/^\.night-page$/, 'scene: Night is always its own dark: the paper tokens in navy and iris (pairs in look.test.ts)'],
  [/^\.night-(?:scene|constellation|stage-scene|moon-name|gold)|^\.sky-picture|^\.garden-musician/, 'scene: the night sky with its stars and moon, and what is written on it'],
  [/^\.sleep-month-(?:spots|stitch|bed|z)/, 'scene: the felt shelf with its blankets and sleeping moons'],
  [/^\.(?:orchestra-stage|programme-(?:card|year))/, 'scene: the concert stage under its evening sky, and the printed programme'],
  [/^\.(?:someday-|dream-)/, 'scene: the dream sky over the Someday bookcase, always a night'],
  [/^\.popup-(?:stage|boards|cast|glue|pull-(?:slot|tab)|leaf)/, 'scene: the desk and the paper pop-up book with its tabs'],
  [/^\.sleep-moon/, 'scene: the twelve moons on their strip of night, on Stats'],
  [/^\.nook-(?:room|tap|spot|bed)|nook-pulse/, 'scene: the room in its frame, and the rings round its places'],
  [/^\.(?:yarn|blanket|basket)-/, 'scene: the crocheted blanket and the wool basket, with the small pieces that lie on them'],
  [/^\.quilt-grass$/, 'scene: the grass her sheep quilt lies on in its album and card'],
  [/^\.quilt-months$/, 'the months under her quilt are never smaller than 13 px (docs/task-notes/T-0302.md)'],
  [/^\.nook-frame/, 'scene: a past year’s corner in its little wooden frame'],
  [/^\.passport-(?:standing|shelf-board|cover|book|leaf|sparkles|stamp|ink)/, 'scene: her felt passports on their shelf, with their paper pages and stamps'],
  [/^\.wg-(?:board|cell|empty|top|selected|twin|picture|planting|placed|ghost)/, 'scene: the walled garden’s board of grass, and the garden behind its wall'],
  [/^\.pk-(?:attic|stack|crate|label|tape-swatch|bow|case|tag|svg|gridline|box|cursor|hint|table-text|piece|grab|selected|hinted|dragging|lid)/, 'scene: Packing’s attic with its boxes and suitcases, their tapes, and the box on its table'],
  [/^\.shop-(?:stage|zoom-spine|board|magnet)/, 'scene: the drawn bookshop, a shelf of it close up, and the magnet board with her customers’ notes'],
  [/^\.veg-(?:bed-btn|ripe|sparkles|shelf|jar|plank|moon)/, 'scene: the felt beds with their sparkles, the moonlit one at night, and the shelf of the pantry'],
  [/^:is\(\.darts-board, \.darts-live|^\.darts-(?:walkon|worlds)/, 'scene: the plum TV scoreboard, the live score and the walk-on with its lights'],
  [/^\.dart-(?:board-number|seg|clock-n$|preview-dart)/, 'scene: the dartboard in its real colours, the clock of numbers, and her darts'],
  [/^:is\(\.bracket-tv \.dash-card, \.bracket-bar\)$|^\.bracket-double-count$/, 'scene: the green TV board of the bracket, the same by day and at night (pairs in look.test.ts)'],
  [/^\.bracket-(?:xmas|lights)/, 'scene: the snow and the fairy lights of the Worlds at Christmas'],
  [/^\.tcard(?!s)|^\.tcards, |^\.tcards-(?:turn|envelope|flap|page)|tcard-glow/, 'scene: her trading cards of felt, their pack, and the oat pages of the album'],
  [/^\.(?:valley-)?gold-dot$|^\.answer-button:focus/, 'scene: the gold dot of her worlds, the same gold in every look (T-0295), and a focus ring that shows on any picture'],
  [/^\.(?:bb-|bp-|gn-)/, 'scene: the special editions and the postcards of her albums, printed on their own paper'],
]

/** What still stood loose on the normal pages when this test came in (T-0290, step 2). Only goes down. */
const LEFT: Record<string, number> = {
}

const isNotYet = (section: string) => Object.keys(NOT_YET).some((s) => section.startsWith(s))
const allowed = (l: Loose) => [...ALLOWED, ...SCENES].some(([re]) => re.test(l.selector))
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
    expect(Object.keys(NOT_YET).length).toBe(0)
    expect(ALLOWED.length).toBeLessThanOrEqual(14)
    const sections = [...new Set(decls.map((d) => d.section))]
    for (const s of Object.keys(NOT_YET)) expect(sections.some((x) => x.startsWith(s)), s).toBe(true)
    for (const [re] of [...ALLOWED, ...SCENES]) expect(decls.some((d) => re.test(d.selector)), String(re)).toBe(true)
  })

  it('no new loose gaps: the number of different ones only falls', () => {
    const gaps = new Set(decls.filter((d) => /^(?:gap|row-gap|column-gap|padding|margin)(?:-|$)/.test(d.prop) && !isNotYet(d.section)).flatMap((d) => d.value.match(/(?<![\w-])\.?\d[\d.]*(?:rem|px|em)\b/g) ?? []))
    expect(gaps.size).toBeLessThanOrEqual(55)
  })

  it('no loose value in the style={{…}} of a normal page', () => {
    // the drawings, the worlds, the games and Darts have folders and files of their own
    const NORMAL = /^(?:AuthorsPage|SeriesPage|Stats\w*|CalendarPage|Challenge\w*|Dashboard\w*|DayStrip|LookBack\w*|NewBlocks|PictureBlocks|ReadingTodayCard|WaitingCard|YourWeekCard|MoreGoals|RoomPanel|ShelfBar|SearchRow|BookPanel|HolidaySetting|AzPlanPage|AlphabetCard|SignIn|PageTabs|UpNext|TreatsBlock|MyYearCard|WelcomeCard|MonthStamps|WrapUpCard|common|PageBack|GardenPage|garden\/(?:GardenStage|Greenhouse|SheepCard)|CreaturesPage|creatures\/(?:PetsCard|EggsCard|Shop|Reveal|parts|bits|Album)|ValleyPage|VillagePage|VillageSuggestion|VillageAlbum|MuseumPage|PassportPage|PassportStamp|nook\/NookPage|popup\/PopupBookPage|night\/NightPage|night\/SleepMonth|music\/(?:OrchestraPage|ConcertsCard|SeatChoice|NightStage|PracticeLine)|CottagePlot|AquariumPage|tree\/ChoiceOffer|tree\/ChoiceTreePage|games\/(?:GamesPage|GamesWaiting|GardenGame|PackingGame)|bookshop\/(?:BookshopCard|BookshopShop)|veg\/VegPatchPage|sweetshop\/\w+|macarons\/\w+|settings\/\w+|darts\/\w+|darts\/predict\/\w+)\.tsx$/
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

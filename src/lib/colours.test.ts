import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LAWN } from '#/components/games/GardenArt'
import { describe, expect, it } from 'vitest'

/**
 * The colour check: every text colour in the design system against what it
 * sits on, by the WCAG contrast ratio (4.5 for text, 3 for big numbers and
 * outlines). The colours are read from the top of styles.css, so a change
 * there that makes something hard to read fails here.
 *
 * Since D-0149 every normal page is light paper, checked in look.test.ts. This file keeps the
 * older walnut cards readable: the worlds, the games and Darts wear them until they are converted
 * (T-0291, T-0292, T-0296). A name the walnut block leaves alone comes from :root, as on the page.
 */

// line endings as on the build server, so the test reads the same on Windows (CRLF checkouts)
const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))
const walnutAt = css.indexOf("\n[data-look='walnut'] {")
const walnut = css.slice(walnutAt, css.indexOf('}', walnutAt))
const token = (name: string): string => {
  const m = walnut.match(new RegExp(`--${name}:\\s*([^;]+);`)) ?? root.match(new RegExp(`--${name}:\s*([^;]+);`))
  if (!m) throw new Error(`--${name} is not defined`)
  return m[1].trim()
}

type RGBA = [number, number, number, number]
function parse(colour: string): RGBA {
  const v = colour.trim()
  if (v.startsWith('var(')) return parse(token(v.slice(6, -1)))
  if (v.startsWith('#')) {
    const n = parseInt(v.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
  }
  const m = v.match(/rgba?\(([^)]+)\)/)
  if (!m) throw new Error(`can't read ${colour}`)
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim())
  return [Number(r), Number(g), Number(b), Number(a)]
}
/** A see-through colour over a solid one. */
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
const c = (name: string) => parse(token(name))

// the midnight wallpaper (Make the room yours): its own wallpaper tokens over the :root ones
const midStart = css.indexOf("html[data-wallpaper='midnight'] {")
const midnight = css.slice(midStart, css.indexOf('}', midStart))
const mid = (name: string): RGBA => {
  const m = midnight.match(new RegExp(`--${name}:\\s*([^;]+);`))
  return m ? parse(m[1]) : c(name)
}

// the header's own colour, --header-fade, is written as "r, g, b" (for rgba(var(--header-fade), a))
const fadeIn = (block: string): string => {
  const m = block.match(/--header-fade:\s*([^;]+);/)
  if (!m) throw new Error('--header-fade is not defined')
  return m[1].trim()
}
const fade = (rgb: string, alpha: number): RGBA => [...(rgb.split(',').map((x) => Number(x.trim())) as [number, number, number]), alpha]
const lavFade = fadeIn(root)
const midFade = midnight.includes('--header-fade') ? fadeIn(midnight) : lavFade

// night mode (D-0085): its own tokens over the :root ones, like the midnight wallpaper's
const nightStart = css.indexOf("html[data-night='on'][data-night='on'] {")
const nightBlock = css.slice(nightStart, css.indexOf('}', nightStart))
const night = (name: string): RGBA => {
  const m = nightBlock.match(new RegExp(`--${name}:\s*([^;]+);`))
  return m ? parse(m[1]) : c(name)
}
const nightFade = nightBlock.includes('--header-fade') ? fadeIn(nightBlock) : lavFade
/** The body of a rule in styles.css, by its exact selector. */
const rule = (selector: string): string => {
  const at = css.indexOf(`\n${selector} {`)
  if (at < 0) throw new Error(`no rule for ${selector}`)
  return css.slice(at, css.indexOf('}', at))
}
/** How see-through --header-fade is where a rule uses it: rgb(var(--header-fade)) is solid, else its alpha (a number or a token). */
const fadeAlpha = (body: string): number => {
  const m = body.match(/rgba?\(var\(--header-fade\)(?:,\s*(var\(--[\w-]+\)|[\d.]+))?\)/)
  if (!m) throw new Error('the rule does not use --header-fade')
  if (!m[1]) return 1
  return m[1].startsWith('var(') ? Number(token(m[1].slice(6, -1))) : Number(m[1])
}
// the header's haze over the shelf: its densest stop, at the top (where the title sits)
const hazeAlpha = fadeAlpha(rule('.topbar'))
// the header's band over the pages (Dashboard, Challenges, Calendar): solid, or its opacity from a token (T-0035)
const bandAlpha = fadeAlpha(rule('.topbar.on-page'))
// the worst a card, a cover or a white button could put under the band
const blackAndWhite: RGBA[] = [
  [0, 0, 0, 1],
  [255, 255, 255, 1],
]
const lavBand = blackAndWhite.map((u) => over(fade(lavFade, bandAlpha), u))
const midBand = blackAndWhite.map((u) => over(fade(midFade, bandAlpha), u))
const headerButton = (bg: RGBA) => over([255, 255, 255, 0.72], bg)

// the backgrounds: the plain page, and a card on it
const walls = ['page'].map(c)
const cardsOnWall = walls.map((w) => over(c('surface'), w))

describe('colour check: everything stays readable', () => {
  const cases: Array<[string, RGBA, RGBA[], number]> = [
    ['text on a card', c('text'), cardsOnWall, 4.5],
    ['helper text on a card', c('muted'), cardsOnWall, 4.5],
    ['gold on a card (titles, ticks)', c('accent'), cardsOnWall, 3],
    ['warning on a card', c('warning'), cardsOnWall, 4.5],
    ['danger on a card', c('danger'), cardsOnWall, 4.5],
    ['text on a gold button', c('accent-ink'), [c('accent')], 4.5],
    ['header text on the wallpaper', c('header-ink'), walls, 4.5],
    // a chosen format chip: a gold wash over a card
    ['text on a gold wash over a card', c('text'), cardsOnWall.map((card) => over(c('accent-soft'), card)), 4.5],
    // the buying jar below zero: "🪙 −1.4 coins" in the sunken well over a card (T-0016)
    ['warning on a sunken well over a card', c('warning'), cardsOnWall.map((card) => over(c('surface-sunken'), card)), 4.5],
    ['header helper text on the wallpaper', c('header-muted'), walls, 4.5],
  ]
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts lilac on a card', c('darts-lilac'), cardsOnWall, 4.5])
  cases.push(['darts lilac on the plum board', c('darts-lilac'), [c('darts-plum')], 4.5])
  cases.push(['darts lilac on the walk-on', c('darts-lilac'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts pink on a card', c('darts-pink'), cardsOnWall, 4.5])
  cases.push(['darts pink on the plum board', c('darts-pink'), [c('darts-plum')], 4.5])
  cases.push(['darts pink on the walk-on', c('darts-pink'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts peach on a card', c('darts-peach'), cardsOnWall, 4.5])
  cases.push(['darts peach on the plum board', c('darts-peach'), [c('darts-plum')], 4.5])
  cases.push(['darts peach on the walk-on', c('darts-peach'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts butter on a card', c('darts-butter'), cardsOnWall, 4.5])
  cases.push(['darts butter on the plum board', c('darts-butter'), [c('darts-plum')], 4.5])
  cases.push(['darts butter on the walk-on', c('darts-butter'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts mint on a card', c('darts-mint'), cardsOnWall, 4.5])
  cases.push(['darts mint on the plum board', c('darts-mint'), [c('darts-plum')], 4.5])
  cases.push(['darts mint on the walk-on', c('darts-mint'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // darts (T-0150 Design): the pastels on the cards, on the plum score bug and on the walk-on
  cases.push(['darts sky on a card', c('darts-sky'), cardsOnWall, 4.5])
  cases.push(['darts sky on the plum board', c('darts-sky'), [c('darts-plum')], 4.5])
  cases.push(['darts sky on the walk-on', c('darts-sky'), [c('darts-plum'), c('darts-walkon')], 4.5])
  cases.push(['cream text on the plum board and the walk-on', c('text'), [c('darts-plum'), c('darts-walkon')], 4.5])
  // on the midnight wallpaper: the text straight on it, and the cards on it
  const midWalls = ['page'].map(mid)
  const nightWalls = ['page'].map(night)
  const nightCards = nightWalls.map((w) => over(c('surface'), w))
  const nightPill = (bg: RGBA) => over(night('pill-bg'), bg)
  const nightBand = blackAndWhite.map((u) => over(fade(nightFade, bandAlpha), u))
  const midCards = midWalls.map((w) => over(c('surface'), w))
  cases.push(
    ['header text on the midnight wallpaper', mid('header-ink'), midWalls, 4.5],
    ['header helper text on the midnight wallpaper', mid('header-muted'), midWalls, 4.5],
    ['text on a card on the midnight wallpaper', c('text'), midCards, 4.5],
    ['helper text on a card on the midnight wallpaper', c('muted'), midCards, 4.5],
    ['gold on a card on the midnight wallpaper', c('accent'), midCards, 3],
    ['text on a gold wash over a card on the midnight wallpaper', c('text'), midCards.map((card) => over(c('accent-soft'), card)), 4.5],
    ['warning on a sunken well over a card on the midnight wallpaper', c('warning'), midCards.map((card) => over(c('surface-sunken'), card)), 4.5],
    // the white round buttons in the header keep dark text on both wallpapers
    ['text on a header button (lavender)', c('pill-ink'), walls.map((w) => over([255, 255, 255, 0.72], w)), 4.5],
    ['text on a header button (midnight)', c('pill-ink'), midWalls.map((w) => over([255, 255, 255, 0.72], w)), 4.5],
    // the bookcase switch over the shelf: All · Read · To read · Digital · Wishlist (T-0096).
    // Hanna could hardly read the unchosen ones, which were --pill-ink at 0.72 opacity on a
    // 0.75 white pill: over dark wood that came out at about 3:1.
    ['an unchosen bookcase on its pill (lavender)', c('pill-muted'), walls.map((w) => over([255, 255, 255, 0.92], w)), 4.5],
    ['an unchosen bookcase on its pill (midnight)', c('pill-muted'), midWalls.map((w) => over([255, 255, 255, 0.92], w)), 4.5],
    // the worst thing the pill can sit on is the dark wood of the bookcase, not the wallpaper
    ['an unchosen bookcase on its pill, over the darkest wood', c('pill-muted'), [over([255, 255, 255, 0.92], [43, 29, 18, 1])], 4.5],
    ['the chosen bookcase on its gold fill', c('accent-ink'), [c('accent')], 4.5],
    // night mode (D-0085): the pages go dark after dark, and the white round buttons with them
    ['header text on the pages at night', night('header-ink'), nightWalls, 4.5],
    ['header helper text on the pages at night', night('header-muted'), nightWalls, 4.5],
    ['text on a card at night', c('text'), nightCards, 4.5],
    ['helper text on a card at night', c('muted'), nightCards, 4.5],
    ['gold on a card at night', c('accent'), nightCards, 3],
    ['text on a header button at night', night('pill-ink'), nightWalls.map(nightPill), 4.5],
    ['an unchosen bookcase at night', night('pill-muted'), nightWalls.map(nightPill), 4.5],
    ['a header button at night, over the darkest wood', night('pill-ink'), [nightPill([43, 29, 18, 1])], 4.5],
    ['header text on the band at night', night('header-ink'), nightBand, 4.5],
    ['header helper text on the band at night', night('header-muted'), nightBand, 4.5],
    // the header text over the header's haze, on the midnight wallpaper
    ['header text over the midnight haze', mid('header-ink'), midWalls.map((w) => over(fade(midFade, hazeAlpha), w)), 4.5],
    // the header's band on the pages, over black and over white underneath, on both wallpapers (T-0035)
    ['header text on the band (lavender)', c('header-ink'), lavBand, 4.5],
    ['header helper text on the band (lavender)', c('header-muted'), lavBand, 4.5],
    ['text on a header button over the band (lavender)', c('pill-ink'), lavBand.map(headerButton), 4.5],
    ['header text on the band (midnight)', mid('header-ink'), midBand, 4.5],
    ['header helper text on the band (midnight)', mid('header-muted'), midBand, 4.5],
    ['text on a header button over the band (midnight)', mid('pill-ink'), midBand.map(headerButton), 4.5],
  )
  // ---- every page readable in every look (T-0115, D-0087) ------------------
  // measured with scripts/measure-contrast.mjs on the Dashboard, Stats, Challenges,
  // Calendar, Creatures and Garden pages, in all three looks.
  // ---- Hanna's pastels (T-0145, D-0112): every pair the app uses, in every look ----------
  const pastels = ['lilac', 'pink', 'mint', 'blue', 'peach', 'butter'] as const
  const medalFace: Record<string, (typeof pastels)[number]> = { gold: 'butter', silver: 'blue', bronze: 'peach' }
  for (const [look, cards, nightLook] of [
    ['lavender', cardsOnWall, false],
    ['midnight', midCards, false],
    ['night', nightCards, true],
  ] as const) {
    const p = (name: string) => (nightLook ? night(name) : c(name))
    for (const pastel of pastels) {
      // a progress bar and a challenge ring: on the card, and on the bar's own track over the card
      cases.push([`a ${pastel} ring or bar on a card (${look})`, p(`pastel-${pastel}`), cards, 3])
      cases.push([`a ${pastel} bar on its track over a card (${look})`, p(`pastel-${pastel}`), cards.map((card) => over(c('surface-hover'), card)), 3])
      // a finished challenge ring is a filled pastel disc with its number on it
      cases.push([`the number on a finished ${pastel} ring (${look})`, p('pastel-ink'), [p(`pastel-${pastel}`)], 4.5])
    }
    // chosen chips and format chips: cream text and the muted × on the lilac wash, and the lilac rim
    const lilacWash = cards.map((card) => over(p('pastel-lilac-soft'), card))
    cases.push([`text on a chosen chip's lilac wash (${look})`, c('text'), lilacWash, 4.5])
    cases.push([`the × on a chip's lilac wash (${look})`, c('muted'), lilacWash, 4.5])
    cases.push([`a chip's lilac rim on a card (${look})`, p('pastel-lilac'), cards, 3])
    // the chosen tab in a dialog: a lilac underline on the card
    cases.push([`the chosen tab's lilac underline (${look})`, p('pastel-lilac'), cards, 3])
    // the chosen segment (All · Paper …, the bookcase switch) and the active page tab: plum on lilac
    cases.push([`text on a chosen lilac segment or page tab (${look})`, p('pastel-ink'), [p('pastel-lilac')], 4.5])
    // Waiting for you: a peach title and band on the card, and the row icons on a peach wash
    cases.push([`the peach title of Waiting for you (${look})`, p('pastel-peach'), cards, 4.5])
    cases.push([`the peach band on Waiting for you (${look})`, p('pastel-peach'), cards, 3])
    cases.push([`text beside a peach wash in Waiting for you (${look})`, c('text'), cards.map((card) => over(p('pastel-peach-soft'), card)), 4.5])
    // the cookie pill (treats): cream number on the butter wash, and its butter rim
    cases.push([`the cookie number on its butter wash (${look})`, c('text'), cards.map((card) => over(p('pastel-butter-soft'), card)), 4.5])
    cases.push([`the cookie pill's butter rim on a card (${look})`, p('pastel-butter'), cards, 3])
  }
  // the active page tab sits straight on the wallpaper (or the header's band) among the white
  // pills: its plum rim or its lilac fill must stand out 3:1 from what is behind it
  const standsOut = (rim: RGBA, fill: RGBA, behind: RGBA) => Math.max(contrast(rim, behind), contrast(fill, behind))
  it('lets the active lilac page tab stand out on both wallpapers, on the band and at night (T-0145)', () => {
    const looks: Array<[RGBA, RGBA, RGBA[]]> = [
      [c('pastel-ink'), c('pastel-lilac'), [...walls, ...lavBand, ...walls.map((w) => over(fade(lavFade, hazeAlpha), w))]],
      [mid('pastel-ink'), mid('pastel-lilac'), [...midWalls, ...midBand]],
      [night('pastel-ink'), night('pastel-lilac'), [...nightWalls, ...nightBand]],
    ]
    for (const [rim, fill, behinds] of looks) for (const behind of behinds) expect(standsOut(rim, fill, behind)).toBeGreaterThanOrEqual(3)
    // the fill and the edge of a chosen thing, the same everywhere since D-0149
    expect(rule('.page-tab.active')).toContain('background: var(--fill-lilac)')
    expect(rule('.page-tab.active')).toContain('border-color: var(--line-lilac)')
  })
  it('defines the six pastels, their soft washes and the ink, and keeps gold on the buttons (T-0145, D-0112)', () => {
    for (const pastel of pastels) {
      expect(() => c(`pastel-${pastel}`)).not.toThrow()
      expect(c(`pastel-${pastel}-soft`)[3]).toBeLessThan(1)
    }
    expect(() => c('pastel-ink')).not.toThrow()
    expect(rule('.btn.primary')).toContain('background: var(--button-fill)')
    expect(token('button-fill')).toBe('var(--accent)')
  })
  const starEmpty = parse(rule("[data-look='walnut'] .star-empty").match(/-webkit-text-stroke-color:\s*([^;]+);/)![1])
  for (const [look, cards] of [
    ['lavender', cardsOnWall],
    ['midnight', midCards],
    ['night', nightCards],
  ] as const) {
    // a calendar day that has books: the day number is helper text on the gold wash.
    // On the pale lavender paper the card let the wallpaper through and this was 3.9:1.
    cases.push([`helper text on a gold wash over a card (${look})`, c('muted'), cards.map((card) => over(c('accent-soft'), card)), 4.5])
    // an empty star and an unlit pepper say "out of five": outlines, so 3:1
    cases.push([`an empty star on a card (${look})`, over(starEmpty, cards[0]), [cards[0]], 3])
    cases.push([`an empty star on a gold wash over a card (${look})`, over(starEmpty, over(c('accent-soft'), cards[0])), [over(c('accent-soft'), cards[0])], 3])
    // the ☰ menu's panel is a dark card hanging from the light header
    cases.push([`helper text in the ☰ menu (${look})`, c('muted'), [c('surface-solid')], 4.5])
    // the garden's year and bed switches stand on the wallpaper, on the card's own fill
    cases.push([`text on a garden switch on the wallpaper (${look})`, c('text'), cards, 4.5])
    // the grey hint in an empty box: in a sunken well on a card, and in the garden's box,
    // which is a card of its own on the wallpaper
    cases.push([`the hint in an empty box on a card (${look})`, c('muted'), cards.map((card) => over(c('surface-sunken'), card)), 4.5])
    cases.push([`the hint in the garden's search box (${look})`, c('muted'), cards, 4.5])
    cases.push([`text on the chosen garden switch (${look})`, c('text'), cards.map((card) => over(c('accent-soft'), card)), 4.5])
  }
  it('keeps the ☰ menu’s helper text on the card’s cream, not the header’s plum (T-0115)', () => {
    expect(rule('.topbar .view-menu-list .muted')).toContain('color: var(--muted)')
  })
  it('gives the games’ text straight on the wallpaper its dark ink, and Packing’s buttons a card (T-0176)', () => {
    // helper text on the lilac wallpaper was the cards' pale grey: 1.6:1 by day (UX review, 9 Dec 2026)
    expect(rule('.bp > p.muted')).toContain('color: var(--header-muted)')
    expect(rule('.wg-hint')).toContain('color: var(--header-ink)')
    // the box view's ← All months / Hint / Turn were cream on lilac (1.2:1): now on a card
    expect(rule('.pk-play > .tidy-play-head')).toContain('background: var(--surface)')
  })
  it('gives the author page’s ← Authors the wallpaper’s dark ink, over the dashboard’s link button (T-0260)', () => {
    // it was cream var(--text) on the pale lilac page: `.dashboard .link-btn` outranked `.authors-back`
    const body = rule('.dashboard .link-btn.authors-back')
    expect(body).toContain('color: var(--header-ink)')
    expect(body).toContain('font-size: var(--fs-body)')
  })
  it('puts More Packing’s text on cards with their own ink (T-0182)', () => {
    // the open box's heading and its tapes were dark on the night card
    expect(rule('.pk-contents')).toContain('color: var(--text)')
    // the Cosy/Tricky choice and the finished box with its tapes sit on a card, not the wallpaper
    const cards = css.slice(css.indexOf('\n.pk-choose,'), css.indexOf('}', css.indexOf('\n.pk-choose,')))
    expect(cards).toContain('.pk-play > .tidy-finished')
    expect(cards).toContain('background: var(--surface)')
    expect(cards).toContain('color: var(--text)')
    expect(rule('.pk-mode span')).toContain('color: var(--muted)')
  })
  it('gives the bookcase switch its white pill whatever the order of the file (T-0115)', () => {
    // .segmented comes later and would otherwise put its sunken dark fill back
    expect(rule('.segmented.shelf-cases')).toContain('background: var(--pill-bg)')
  })
  it('does not fade a calendar day that cannot be opened (T-0115)', () => {
    expect(rule('.calendar .day-cell:disabled')).not.toContain('opacity')
  })
  it('keeps an unlit pepper visible (T-0115)', () => {
    const opacity = Number(rule('.stars.spice .star-empty').match(/opacity:\s*([\d.]+);/)![1])
    expect(opacity).toBeGreaterThanOrEqual(0.4)
  })
  it('gives the hint in an empty box the card’s cream, not the browser’s grey (T-0115)', () => {
    const body = rule('.input::placeholder')
    expect(body).toContain('color: var(--muted)')
    expect(body).toContain('opacity: 1')
  })
  it('puts the garden’s year and bed switches and its search box on the card’s own fill (T-0115)', () => {
    // a rule over several lines, so written out here (the file may have Windows line endings)
    const lines = css.replace(/\r\n/g, '\n')
    const at = lines.indexOf('\n.garden-years .btn,\n.garden-beds .btn,\n.garden-find .input {')
    expect(at).toBeGreaterThan(0)
    expect(lines.slice(at, lines.indexOf('}', at))).toContain('background: var(--surface)')
    const active = lines.indexOf('\n.garden-years .btn.active,\n.garden-beds .btn.active {')
    expect(active).toBeGreaterThan(0)
    expect(lines.slice(active, lines.indexOf('}', active))).toContain('background-color: var(--surface)')
  })
  // the badge medals (T-0042, D-0038): the rims are outlines (3:1) on a card and on the earned
  // face over a card; a hidden medal's "?" is text (4.5:1) on its dark face over a card
  for (const [wallpaper, cards] of [
    ['lavender', cardsOnWall],
    ['midnight', midCards],
  ] as const) {
    for (const tier of ['gold', 'silver', 'bronze']) {
      cases.push([`${tier} medal rim on a card (${wallpaper})`, c(`medal-${tier}`), cards, 3])
      // the earned face is a soft pastel since D-0112: butter for gold, baby blue for silver, peach for bronze
      const face = c(`pastel-${medalFace[tier]}-soft`)
      cases.push([`${tier} medal rim on an earned medal's pastel face (${wallpaper})`, c(`medal-${tier}`), cards.map((card) => over(face, card)), 3])
      cases.push([`the icon's cream on an earned ${tier} medal's pastel face (${wallpaper})`, c('text'), cards.map((card) => over(face, card)), 4.5])
    }
    cases.push([`the "?" on a hidden medal (${wallpaper})`, c('muted'), cards.map((card) => over(c('medal-hidden'), card)), 4.5])
  }
  // a chosen medal (T-0043 F11): the cream ring inside the rim, against its dark gap
  cases.push(['a chosen medal’s cream ring on its dark gap', c('text'), [c('surface-solid')], 3])
  it('draws a chosen medal as a cream ring inside the rim with a dark gap, and no outer ring (T-0043 F11)', () => {
    const bodies = css.split('\n.medal.chosen {').slice(1).map((s) => s.slice(0, s.indexOf('}')))
    const shadow = bodies.map((b) => b.match(/box-shadow:([^;]+);/)?.[1]).find(Boolean)!
    const rings = shadow.split(/,(?![^(]*\))/).map((r) => r.trim())
    expect(rings).toEqual(['inset 0 0 0 2px var(--surface-solid)', 'inset 0 0 0 4px var(--text)'])
    expect(rings.every((r) => r.startsWith('inset'))).toBe(true)
  })
  it('reads the midnight wallpaper’s own colours', () => {
    expect(midStart).toBeGreaterThan(0)
    expect(mid('header-ink')).not.toEqual(c('header-ink'))
    expect(mid('wall-top')).not.toEqual(c('wall-top'))
  })
  it('reads the band and the haze from styles.css (T-0035)', () => {
    expect(midFade).not.toEqual(lavFade)
    expect(hazeAlpha).toBeGreaterThan(0)
    expect(hazeAlpha).toBeLessThan(1)
    expect(bandAlpha).toBeGreaterThan(0)
    expect(bandAlpha).toBeLessThanOrEqual(1)
  })
  for (const [what, fg, bgs, min] of cases) {
    it(`${what} (at least ${min}:1)`, () => {
      for (const bg of bgs) expect(Math.round(contrast(fg, bg) * 100) / 100).toBeGreaterThanOrEqual(min)
    })
  }
})

describe('Missing details in the header reads like the other header buttons (BOOKS A review)', () => {
  it('uses the tested header-button colours (pill ink on the pill background), not the plain button text', () => {
    const rule = css.match(/\.topbar \.btn\.read-next,\s*\.topbar \.btn\.header-pill \{([^}]*)\}/)
    expect(rule).not.toBeNull()
    expect(rule![1]).toContain('var(--pill-ink)')
    expect(rule![1]).toContain('var(--pill-bg)')
    const tsx = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')
    // T-0270: also a round icon from 600 to 860 px (tool-icon); still a header pill
    expect(tsx).toMatch(/className="btn header-pill tool-icon desktop-only"\s+aria-label="Missing details"\s+title="[^"]*"\s+onClick=\{\(\) => setMissingOpen\(true\)\}/)
  })
})

describe('An open album is cream scrapbook paper with dark ink (Hanna, 5 Dec 2026)', () => {
  const start = css.indexOf('.album-page {\n  --paper')
  const block = css.slice(start, css.indexOf('}', start))
  const nightStart = css.indexOf("html[data-night='on'] .album-page {")
  const night = css.slice(nightStart, css.indexOf('}', nightStart))
  const own = (b: string, name: string): RGBA => {
    const m = b.match(new RegExp(`--${name}:\s*([^;]+);`))
    if (!m) throw new Error(`--${name} is not on the album page`)
    return parse(m[1])
  }
  const paper = own(block, 'paper')
  const nightPaper = own(night, 'paper')
  it('redefines the card colours on the page, so a card inside is paper, not dark walnut', () => {
    expect(start).toBeGreaterThan(0)
    expect(luminance(paper)).toBeGreaterThan(0.8)
    expect(luminance(nightPaper)).toBeGreaterThan(0.7)
    expect(luminance(over(own(block, 'surface'), paper))).toBeGreaterThan(0.8)
  })
  for (const name of ['text', 'muted', 'accent', 'pastel-lilac', 'pastel-pink', 'pastel-mint', 'pastel-blue', 'pastel-peach', 'pastel-butter']) {
    it(`--${name} reads on the paper, day and night (at least 4.5:1)`, () => {
      for (const bg of [paper, nightPaper, over(own(block, 'surface-sunken'), nightPaper)])
        expect(Math.round(contrast(own(block, name), bg) * 100) / 100).toBeGreaterThanOrEqual(4.5)
    })
  }
})

describe('Games stay readable (Hanna, 5 Dec 2026)', () => {
  const colourOf = (sel: string, prop: 'color' | 'fill') => parse(rule(sel).match(new RegExp(`\\b${prop}:\\s*([^;]+);`))![1])
  it('what waits on a game card reads on a card (at least 4.5:1)', () => {
    for (const card of cardsOnWall) expect(contrast(colourOf('.games-waits', 'color'), card)).toBeGreaterThanOrEqual(4.5)
  })
  it('the empty garden line is dark green on the lawn', () => {
    expect(contrast(colourOf('.wg-empty-text', 'fill'), parse(LAWN))).toBeGreaterThanOrEqual(4.5)
  })
  it('box labels are dark ink on cream paper', () => {
    expect(contrast(colourOf('.pk-label', 'color'), parse('#fffaf0'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colourOf('.pk-lid-label', 'fill'), parse('#fffaf0'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colourOf('.pk-table-text', 'fill'), parse('#f7efe3'))).toBeGreaterThanOrEqual(4.5)
  })
  it('the empty attic line reads on the attic wall', () => {
    expect(contrast(colourOf('.pk-attic-empty', 'color'), parse('#5a4232'))).toBeGreaterThanOrEqual(4.5)
  })
  it('Book post: wish cards, the swap button, the post office sign and the postcard backs are dark ink on cream (T-0168)', () => {
    const cream = parse('#fffaf0')
    expect(contrast(colourOf('.bp-card', 'color'), cream)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colourOf('.bp-swap', 'color'), cream)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colourOf('.bp-scene-sign', 'fill'), cream)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colourOf('.bp-card-sign', 'fill'), cream)).toBeGreaterThanOrEqual(4.5)
    // the postcard back's ruled lines are a touch darker than cream
    for (const bg of [cream, parse('#efe2cf')]) expect(contrast(colourOf('.bp-back', 'color'), bg)).toBeGreaterThanOrEqual(4.5)
  })
  it("the friends' names on the wish cards are dark ink on cream (Hanna, 6 Dec 2026)", () => {
    expect(contrast(colourOf('.bp-card strong', 'color'), parse('#fffaf0'))).toBeGreaterThanOrEqual(4.5)
    // and the card panel's light ink never wins on a card: the card rule comes after it
    expect(css.lastIndexOf('.bp-card strong {')).toBeGreaterThan(css.indexOf('.bp-panel strong {'))
  })
})

describe('The 🏡 Village page stays readable, by day and by night (T-0173)', () => {
  it('the name pills and hello bubbles are dark ink on light paper by day, light on dark at night', async () => {
    const { SCENE_COLOURS } = await import('./villagePage')
    for (const [part, s] of Object.entries(SCENE_COLOURS)) expect(contrast(parse(s.pillInk), parse(s.pill)), part).toBeGreaterThanOrEqual(4.5)
  })
  it('a line written straight on the hillside reads in every season', async () => {
    const { GROUND, SCENE_COLOURS } = await import('./villagePage')
    for (const [season, g] of Object.entries(GROUND)) {
      for (const part of ['morning', 'day', 'evening'] as const) expect(contrast(parse(SCENE_COLOURS[part].groundInk), parse(g.day)), `${season} ${part}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(parse(SCENE_COLOURS.night.groundInk), parse(g.night)), `${season} night`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('the keepsake star is gold with a dark outline that stands out on a card and on the lilac highlight', () => {
    const star = rule('.village-gift-star')
    const fill = parse(star.match(/\bcolor:\s*([^;]+);/)![1])
    const outline = parse(star.match(/-webkit-text-stroke:\s*[\d.]+px\s+([^;]+);/)![1])
    for (const bg of ['#d9ccf2', '#ffffff', '#fffaf3']) expect(contrast(outline, parse(bg)), bg).toBeGreaterThanOrEqual(3)
    expect(contrast(fill, outline)).toBeGreaterThanOrEqual(3)
    expect(Number(star.match(/font-size:\s*([\d.]+)rem/)![1])).toBeGreaterThanOrEqual(1)
  })
})

describe('The 🐠 Aquarium page stays readable (T-0177)', () => {
  it('the line under the title is the wallpaper’s dark ink, the tanks’ text sits on cards', () => {
    expect(rule('.aq-sum.muted')).toContain('color: var(--header-muted)')
    const card = rule('.aq-card')
    expect(card).toContain('background: var(--surface)')
    expect(card).toContain('color: var(--text)')
    expect(rule('.aq-line')).toContain('color: var(--muted)')
    for (const bg of cardsOnWall) expect(contrast(c('muted'), bg)).toBeGreaterThanOrEqual(4.5)
  })
  it('a fish’s title label is dark ink on cream, and in the evening it sits above the dusk (T-0224)', () => {
    const label = rule('.aq-label')
    const ink = parse(label.match(/\bcolor:\s*([^;]+);/)![1])
    const paper = parse(label.match(/\bbackground:\s*([^;]+);/)![1])
    expect(contrast(ink, paper)).toBeGreaterThanOrEqual(4.5)
    const dusk = Number(rule('.aq-dusk').match(/z-index:\s*(\d+)/)![1])
    expect(Number(rule('.aq-night .aq-fish-spot.active').match(/z-index:\s*(\d+)/)![1])).toBeGreaterThan(dusk)
  })
})

describe('The felt 🥕 Veg patch stays readable (T-0223)', () => {
  it('the pantry shelf, the recipe cards and their buttons keep dark ink on felt', async () => {
    const { RECIPES } = await import('./veg/catalogue')
    const ink = parse(rule('.veg-jar').match(/\bcolor:\s*([^;]+);/)![1])
    const shelf = parse(rule('.veg-shelf').match(/\bbackground:\s*([^;]+);/)![1])
    expect(contrast(ink, shelf)).toBeGreaterThanOrEqual(4.5)
    const card = rule('.veg-recipe')
    const cardInk = parse(card.match(/\bcolor:\s*([^;]+);/)![1])
    const oat = parse(card.match(/\bbackground:\s*([^;]+);/)![1])
    const soft = parse(rule('.veg-recipe .veg-unlocks').match(/\bcolor:\s*([^;]+);/)![1])
    const off = parse(rule('.veg-recipe .veg-cook:disabled').match(/\bcolor:\s*([^;]+);/)![1])
    for (const bg of [oat, ...RECIPES.map((r) => parse(r.card))]) {
      expect(contrast(cardInk, bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(soft, bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(off, bg)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('styles.css is whole', () => {
  it('closes every block it opens, so no page’s rules end up inside another rule or a media query', () => {
    // a merge left the Spine sort's reduced-motion block open (9 Dec 2026): every rule after it,
    // More Packing's and the Aquarium's, then only applied with reduced motion on
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^'\n]*'|"[^"\n]*"/g, '""')
    let depth = 0
    let lowest = 0
    for (const ch of plain) {
      if (ch === '{') depth++
      if (ch === '}') lowest = Math.min(lowest, --depth)
    }
    expect(lowest).toBe(0)
    expect(depth).toBe(0)
  })
})

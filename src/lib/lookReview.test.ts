import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { declarations } from './lookGuard'

/**
 * What the UX review of T-0290 found in the browser and no test had seen: boxes that are too wide,
 * hang off the screen or cut their words. Each rule here was measured in the running app.
 */
const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
const decls = declarations(css)
/** Every value of a property in the rules of exactly this selector, in the order of the file. */
const values = (selector: string, prop: string) =>
  decls.filter((d) => d.prop === prop && d.selector.split(',').some((s) => s.trim() === selector)).map((d) => d.value)

describe('the UX review of T-0290', () => {
  it('a small cover is as wide as its picture: no pale box beside it', () => {
    expect(values('.paper-cover.small', 'width')).toEqual(['auto'])
    // same weight as .dash-cover.small, so it has to come later
    expect(css.indexOf('\n.paper-cover.small {')).toBeGreaterThan(css.indexOf('\n.dash-cover.small {'))
    for (const place of ['.calendar-mini-covers', '.bingo-cover']) expect(values(`${place} .dash-cover.small`, 'width'), place).toEqual([])
    expect(values('.calendar-mini-covers .dash-cover.small', '--cover-h')).toEqual(['31px'])
  })

  it('the bingo covers are lower on a phone, so the words under them are whole', () => {
    expect(values('.bingo-cover .dash-cover.small', '--cover-h')).toEqual(['34px', '22px'])
  })

  it('the search opens to the left on every page but the Bookshelf, and the phone keeps its own place', () => {
    const page = ':where(.topbar.on-page) .search-pop'
    expect([values(page, 'left'), values(page, 'right')]).toEqual([['auto'], ['0']])
    expect(values('.search-pop', 'left')).toEqual(['0', '16px'])
    // the phone's rule weighs the same, so it has to come later
    expect(css.lastIndexOf('\n  .search-pop {')).toBeGreaterThan(css.indexOf(`\n${page} {`))
  })

  it('the format chips wrap inside the Filters card', () => {
    expect(values('.shelf-formats', 'flex-wrap')).toEqual(['wrap'])
    expect(values('.shelf-formats', 'max-width')).toEqual(['100%'])
    expect(values('.shelf-formats .chips', 'min-width')).toEqual(['0'])
  })

  it('Dress up in the Advent calendar is the lilac main button', () => {
    expect(css).not.toContain('advent-dress')
  })
})

describe('the tester of T-0290: letters on a dark page (Night mode, midnight)', () => {
  it('what stands on a card takes a card’s ink, what stands on the page the page’s', () => {
    expect(values('.signin-card h1', 'color')).toEqual(['var(--title)'])
    expect(values('.series-page > p', 'color')).toEqual(['var(--header-muted)'])
    expect(values('.legend-tick', 'color')).toEqual(['inherit'])
    // "Coming out soon" is a card on the Series page
    expect(values('.series-soon h2', 'color')).toEqual([])
  })

  it('a switched-off button over the room is dark at night, like the ones beside it', () => {
    for (const s of ['.zoom-controls .btn', '.toolbar > .btn', '.toolbar > .sort > .input'])
      expect(values(`html[data-night='on'] ${s}:disabled`, 'background'), s).toEqual(['var(--page)'])
  })

  it('signed in: the account button is round by finger, and its dot is light on the dark button of the night', () => {
    expect(values('.topbar .account-btn', 'width').at(-1)).toBe('var(--tap)')
    expect(values('.topbar .account-btn', 'height').at(-1)).toBe('var(--tap)')
    expect(values("html[data-night='on'] .sync-dot", 'background')).toEqual(['var(--fill-mint)'])
  })

  it('the contrast script opens Night mode without the preview that turns it off, and fails in the wrong look', () => {
    const script = readFileSync(join(process.cwd(), 'scripts', 'measure-contrast.mjs'), 'utf8')
    expect(script).toMatch(/night: \{ wallpaper: 'lavender', night: 'on', preview: 'off', dark: true \}/)
    expect(script).toContain('process.exitCode = 1')
    // and with the worlds it opens every tab of Darts and the example bracket (T-0300)
    expect(script).toContain("['season', 'players', 'cards', 'more', 'bracket'].map((tab) => `darts-${tab}`)")
  })
})

describe('the tabs above a page can be pressed (29 December 2026)', () => {
  it('the open page is a neighbour of its tabs, with no wrapper between them', () => {
    // a wrapper around the page once put it over the tabs: nothing could be pressed
    expect(css).toMatch(/^\.hub-tabs ~ \.dashboard \{\s*z-index: 0;/m)
    const route = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')
    expect(route).not.toMatch(/<\/?\w*Look\b/)
  })
  it('"← Valley" and "← All games" stand inside the page, not under it', () => {
    const route = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')
    expect(route).not.toMatch(/← (?:Valley|All games)\s*</)
    for (const f of ['VillagePage', 'AquariumPage', 'CreaturesPage', 'GardenPage', 'tree/ChoiceTreePage', 'veg/VegPatchPage']) {
      const source = readFileSync(join(process.cwd(), 'src', 'components', `${f}.tsx`), 'utf8')
      // before the page's title, inside its column
      expect(source, f).toMatch(/className="dashboard">\s*<div className="[\w-]+"[^>]*>[\s\S]*?<PageBack \/>\s*<(?:header|Head)/)
    }
  })
})

describe('a nickname on the dashboard (Hanna, 29 December 2026)', () => {
  it('takes the ink of the paper card, not the cream of the green board', () => {
    expect(values('.bracket-today-name .bracket-nick', 'color')).toEqual(['var(--muted)'])
  })
})

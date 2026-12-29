import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ACCENTS, ACCENT_OF, GAME_ACCENT, accentOf } from './look'
import { declarations } from './lookGuard'
import { HUBS } from './pageTabs'
import { VALLEY_PARTS } from './valley'

/**
 * Every world and game has one soft colour of its own in the shared frame (D-0152). When this fails
 * for a new page: give it one line in ACCENT_OF (look.ts), with a colour its menu neighbours lack.
 */

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
const decls = declarations(css)
/** the pages by themselves; "bracket" is an old address of Darts */
const PAGES: Record<string, string> = { ...ACCENT_OF, ...Object.fromEntries(Object.entries(GAME_ACCENT).map(([g, a]) => [`games/${g}`, a])) }
delete PAGES.bracket

describe('one accent per world and game (D-0152)', () => {
  it('every world, every treat and Darts has its accent', () => {
    for (const v of ['darts', 'games', ...VALLEY_PARTS]) expect(accentOf(v), v).toBeDefined()
    for (const h of HUBS.filter((x) => x.id === 'worlds' || x.id === 'treats')) for (const s of h.subs) expect(accentOf(s.view), s.view).toBeDefined()
  })

  it('a normal page has none: it is lilac by itself', () => {
    for (const v of ['shelf', 'dashboard', 'stats', 'albums', 'settings', 'toString', '', null, undefined]) expect(accentOf(v), String(v)).toBeUndefined()
  })

  it('a game inside Games has its own, and the page with the tiles is lilac', () => {
    expect(accentOf('games')).toBe('lilac')
    expect(accentOf('games', 'garden')).toBe('pink')
    expect(accentOf('games', 'pack')).toBe('sand')
    expect(accentOf('games', 'gone')).toBe('lilac')
    // the walled garden is a game; the Valley garden is not
    expect(accentOf('garden', 'garden')).toBe('mint')
  })

  it('none is gold or butter, and each exists by day and by candlelight', () => {
    expect(ACCENTS).not.toContain('gold')
    expect(ACCENTS).not.toContain('butter')
    for (const a of new Set(Object.values(PAGES))) {
      for (const block of [':root', "html[data-candle='on']"])
        for (const t of [`--pastel-${a}`, `--pastel-${a}-soft`, `--fill-${a}`, `--line-${a}`]) expect(decls.some((d) => d.selector === block && d.prop === t), `${t} in ${block}`).toBe(true)
      if (a !== 'lilac') expect(decls.filter((d) => d.selector.includes(`[data-accent='${a}']`)).map((d) => d.prop)).toEqual(['--tint', '--tint-soft', '--tint-fill', '--tint-line'])
    }
  })

  it('at most two pages share one, and Darts shares its with nobody', () => {
    for (const a of ACCENTS) expect(Object.entries(PAGES).filter(([, x]) => x === a).length, a).toBeLessThanOrEqual(2)
    expect(Object.entries(PAGES).filter(([, a]) => a === ACCENT_OF.darts).map(([v]) => v)).toEqual(['darts'])
    expect(accentOf('bracket')).toBe(accentOf('darts'))
  })

  it('the darts look dresses the room, never the page: Darts stays coral with it on (D-0119, D-0152)', () => {
    expect(accentOf('darts')).toBe('coral')
    const page = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')
    // the accent is asked for by the open page alone
    expect(page.match(/data-accent=\{[^}]*\}/g)).toEqual(['data-accent={accentOf(view, search.game)}'])
    expect(decls.filter((d) => /data-(?:darts|look='darts')/.test(d.selector)).map((d) => d.selector)).toEqual([])
  })

  it('never two the same in one menu: a row of tabs, the parts of the valley, the tiles of Games', () => {
    const menus = [...HUBS.map((h) => h.subs.map((s) => s.view as string)), ['valley', ...VALLEY_PARTS], ['games', 'games/garden', 'games/pack', 'games/bookshop', 'veg']]
    for (const m of menus) {
      const colours = m.map((v) => PAGES[v]).filter(Boolean)
      expect(new Set(colours).size, m.join(', ')).toBe(colours.length)
    }
  })

  it('the accent only gives tokens: no page has rules of its own for its colour', () => {
    const own = decls.filter((d) => d.selector.includes('[data-accent') && !d.prop.startsWith('--')).map((d) => `styles.css:${d.line} ${d.selector} { ${d.prop} }`)
    expect(own, 'read --title, --accent, --button-* or --tint-* instead').toEqual([])
    expect(decls.filter((d) => /\[data-accent[^\]]*\]\s*[.>+~ ]/.test(d.selector)).map((d) => d.selector)).toEqual([])
  })

  it('what the review of the worlds sent back stays right (T-0292)', () => {
    const value = (selector: string, prop: string) => decls.find((d) => d.selector === selector && d.prop === prop)?.value
    // the bar above a card's title would push the gala's curtain down
    expect(decls.find((d) => d.selector.startsWith('.dash-card:not(') && d.selector.endsWith('::before'))?.selector).toContain('.concert-gala')
    // the chosen year on Night is the main button's colour, not a shade lighter
    expect(value(".night-page .btn:is(.active, [aria-pressed='true']):not(.primary)", 'background')).toBe('var(--button-fill)')
    // "← Valley" and the title stand in one column on every world
    for (const page of ['aq', 'creatures', 'garden', 'nook', 'passport', 'tree', 'village']) {
      const widths = decls.filter((d) => d.prop === 'max-width' && (d.selector === `.${page}-page` || (d.selector.startsWith(':is(') && d.selector.includes(`.${page}-page`))))
      expect(widths.map((d) => d.value), page).toEqual(['var(--world-w)'])
    }
  })
})

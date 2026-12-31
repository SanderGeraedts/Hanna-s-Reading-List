import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The header over the pages (T-0035): read straight from styles.css, like the colour check.
 * The band's colours are checked in src/lib/colours.test.ts; this checks the rules are there.
 */

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
/** The body of a rule, by its exact selector at the start of a line. */
const rule = (selector: string): string => {
  const at = css.indexOf(`\n${selector} {`)
  if (at < 0) throw new Error(`no rule for ${selector}`)
  return css.slice(at, css.indexOf('\n}', at))
}
const prop = (body: string, name: string) => body.match(new RegExp(`\\n\\s*${name}:\\s*([^;]+);`))?.[1].trim()

describe('the header over the pages (T-0035)', () => {
  it('the pages scroll what is focused or scrolled to below the header (scroll-padding-top from --header-h)', () => {
    const padding = prop(rule('.dashboard'), 'scroll-padding-top')
    expect(padding).toBeDefined()
    expect(padding).toContain('var(--header-h')
  })

  it('while arranging, the scroll padding adds the Arrange bar’s measured height', () => {
    const padding = prop(rule('.dashboard:has(.dashboard-bar.arranging)'), 'scroll-padding-top')
    expect(padding).toContain('var(--header-h')
    expect(padding).toContain('var(--arrange-h')
  })

  it('on the pages the header has a solid band in its own colour, with a soft fade under it', () => {
    const band = rule('.topbar.on-page')
    expect(prop(band, 'background')).toContain('--header-fade')
    // one colour over the whole height, not a gradient like the haze (any see-through comes from a
    // token and is checked by colours.test.ts)
    expect(prop(band, 'background')).not.toContain('gradient')
    expect(prop(rule('.topbar.on-page::after'), 'background')).toContain('--header-fade')
  })

  it('the band changes the background only, not the header’s size', () => {
    const band = rule('.topbar.on-page')
    for (const p of ['padding', 'height', 'min-height', 'margin', 'border', 'gap', 'font-size']) expect(prop(band, p)).toBeUndefined()
    // the fade hangs below the header, out of the layout
    expect(prop(rule('.topbar.on-page::after'), 'position')).toBe('absolute')
  })

  it('the scroll padding stays in step with where the first card starts, also while arranging (tester)', () => {
    const dash = rule('.dashboard')
    const padding = prop(dash, 'scroll-padding-top')!
    // .dashboard's padding-top (#181) is the same sum: a focused element stops where the first card starts
    expect(prop(dash, 'padding')!.startsWith(padding)).toBe(true)
    // the arranging rule repeats that sum and adds the bar; if one is changed alone, this fails
    const arranging = prop(rule('.dashboard:has(.dashboard-bar.arranging)'), 'scroll-padding-top')!.replace(/\s+/g, ' ')
    expect(arranging).toContain(padding)
  })

  it('the shelf keeps its haze', () => {
    expect(prop(rule('.topbar'), 'background')).toMatch(/^linear-gradient\(/)
  })
})

/** The body of a media block, by its exact query at the start of a line (up to the closing brace at column 0). */
const media = (query: string): string => {
  const at = css.indexOf(`\n@media ${query} {`)
  if (at < 0) throw new Error(`no @media ${query}`)
  return css.slice(at, css.indexOf('\n}', at))
}
/** The body of a rule nested (indented) inside a media block. */
const nested = (block: string, selector: string): string => {
  const at = block.indexOf(`\n  ${selector} {`)
  if (at < 0) throw new Error(`no rule for ${selector} in the media block`)
  return block.slice(at, block.indexOf('\n  }', at))
}

describe('the Arrange bar stays small (T-0038)', () => {
  it('the Hidden chips scroll inside an area of capped height', () => {
    const chips = rule('.hidden-blocks')
    expect(prop(chips, 'max-height')).toBeDefined()
    // two and a half rows: the third row peeks out, the only sign that more chips are hidden
    expect(prop(chips, 'max-height')).toContain('2.5 * var(--chip-row)')
    expect(prop(chips, 'overflow-y')).toBe('auto')
  })

  it('a chip scrolled into view by Tab keeps its focus outline (T-0044, F7)', () => {
    const chips = rule('.hidden-blocks')
    expect(prop(chips, 'scroll-padding-block')).toBe('var(--space-1)')
  })

  it('on a touch screen a chip row is as tall as a .btn.small chip there, so the cap still shows 2½ rows', () => {
    // every `@media (pointer: coarse)` block, and the rule inside them that sets each selector
    const coarse = css.split('\n@media (pointer: coarse) {').slice(1).map((b) => b.slice(0, b.indexOf('\n}')))
    const inCoarse = (selector: string) => {
      for (const block of coarse) {
        const at = block.search(new RegExp(`\\n  (?:[^{}]*,\\n  )?${selector.replace(/\./g, '\\.')}(?:,|\\s*\\{)`))
        if (at >= 0) return block.slice(at, block.indexOf('\n  }', at))
      }
      throw new Error(`no ${selector} in a pointer: coarse block`)
    }
    const row = prop(inCoarse('.hidden-blocks'), '--chip-row')
    expect(row).toBeDefined()
    expect(row).toBe(prop(inCoarse('.btn.small'), 'min-height'))
  })

  it('on a short screen the arranging bar does not stick, and the scroll padding is the header’s own', () => {
    const short = media('(max-height: 500px)')
    expect(prop(nested(short, '.dashboard-bar.arranging'), 'position')).toBe('static')
    const padding = prop(nested(short, '.dashboard:has(.dashboard-bar.arranging)'), 'scroll-padding-top')!
    expect(padding).toBeDefined()
    expect(padding).not.toContain('--arrange-h')
    // the same sum as the plain .dashboard: a focused element only has to clear the header
    expect(padding).toBe(prop(rule('.dashboard'), 'scroll-padding-top'))
  })
})

describe('the morning/evening strip on the dashboard (Hanna, 3 Dec)', () => {
  it('uses the cards’ text colour, not the wallpaper’s dark plum (dark on dark on a phone)', () => {
    const at = css.indexOf('\n.day-strip,')
    expect(at).toBeGreaterThan(-1)
    const body = css.slice(at, css.indexOf('\n}', at))
    expect(body).toContain('.dash-card,')
    expect(prop(body, 'color')).toBe('var(--text)')
  })
})

describe('the new pages at phone size (T-0196)', () => {
  it('a long shop name in the village wraps instead of being cut off', () => {
    const name = rule('.vp-name')
    expect(prop(name, 'white-space')).toBeUndefined()
    expect(prop(name, 'text-overflow')).toBeUndefined()
  })
  it('the line under the Choice tree title uses the wallpaper’s dark ink', () => {
    expect(prop(rule('.tree-sum.muted'), 'color')).toBe('var(--header-muted)')
  })
  it('the garden’s album link stands in its card and is tall enough to tap', () => {
    const link = rule('.garden-tools :is(.btn, .album-link)')
    expect(prop(link, 'min-height')).toBe('var(--tap)')
  })
  it('a star in the dream sky is a finger wide to tap', () => {
    expect(prop(rule('.dream-star'), 'width')).toBe('2.5rem')
    expect(prop(rule('.dream-star'), 'height')).toBe('2.5rem')
  })
  it('the empty attic’s rafters meet like a roof instead of crossing like a broken picture', () => {
    const bg = rule('.pk-attic')
    expect(bg).not.toContain('160deg')
    expect(bg).toContain('to top left')
    expect(bg).toContain('to top right')
  })
})

describe('taps on the Night page’s hill (T-0276 review)', () => {
  it('lets no picture’s empty edge or shadow take the tap of the sheep behind it', () => {
    expect(prop(rule('.night-sheep-picture,\n.night-sheep-shadow'), 'pointer-events')).toBe('none')
  })
  it('shows no frame after a tap, and keeps the ring for the keyboard', () => {
    expect(prop(rule(".night-scene [role='button']:focus:not(:focus-visible)"), 'outline')).toBe('none')
    expect(prop(rule(".night-scene [role='button']:focus-visible"), 'outline')).toContain('var(--accent)')
  })
})

describe('Packing on a computer (T-0296 review)', () => {
  it('stands the table in the middle of its column, not at the left', () => {
    expect(prop(rule('.pk-svg'), 'max-width')).toBe('44rem')
    expect(prop(rule('.pk-svg'), 'justify-self')).toBe('center')
  })
})

describe('the five tabs of My books (T-0294)', () => {
  it('show only their names up to 540 px, where a finger’s bigger tabs with emoji would stick out of the pill', () => {
    expect(css).toMatch(/@media \(max-width: 540px\) \{\n  \.hub-tabs-books \.hub-emoji \{\n    display: none;/)
    expect(css).toMatch(/@media \(max-width: 350px\) \{\n  \.hub-tabs-books \.tab \{\n    padding-inline: 0\.35rem;/)
  })
})

describe('the colours of styles.css (T-0313)', () => {
  it('every variable used without a second choice is set somewhere', () => {
    // set by the page itself: the Sweet shop's painted pieces (SweetShopPage.tsx)
    const fromThePage = /^--shop-/
    const setInCss = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    const inSource = (function read(dir: string): string {
      return readdirSync(dir, { withFileTypes: true })
        .map((f) => (f.isDirectory() ? read(join(dir, f.name)) : /\.tsx?$/.test(f.name) && !f.name.includes('.test.') ? readFileSync(join(dir, f.name), 'utf8') : ''))
        .join('\n')
    })(join(process.cwd(), 'src'))
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))]
    expect(used.filter((name) => !setInCss.has(name) && !fromThePage.test(name) && !new RegExp(`['"\`]${name}['"\`]`).test(inSource))).toEqual([])
  })
})

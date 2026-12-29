#!/usr/bin/env node
// Measures whether every piece of text on every page can actually be read
// (T-0115, D-0087), the way measure-shelf.mjs measures what the shelf costs:
// from the browser, so it is fair to every look and needs no app code.
//
//   pnpm run dev                                    (another terminal)
//   URL=http://localhost:3000 pnpm run measure:contrast
//
// Options: --looks=lavender,candle,midnight,midcandle,night  --views=phone,desktop
//          --pages=shelf,dashboard,… (every normal page unless you say otherwise; add -empty for the page
//          with no books on the shelf, -search for a search without a match, or another of STATES below),
//          --pages=states for all of those, or --pages=worlds for the worlds, the games and Darts
//          (ACCENT_OF in src/lib/look.ts), Darts with each of its tabs and a bracket (darts-season, darts-bracket)
//          --pages=signin,signup  needs a dev server started with a POCKETBASE_URL of a throwaway
//          server, or of nothing at all (http://127.0.0.1:9): never the real one
//          --shots=<folder>  (a picture of each)
//          --json=out.json  --all   (--all prints every element, not only the faint ones)
//
// Every page first proves that it stands in the look asked for (its night, candlelight and wallpaper,
// and a page that is dark or light as it should be). When it doesn't, its numbers are left out, it is
// named at the end and the script ends with an error: a night that is really a day measures nothing.
// Letters inside a drawing (svg) and switched-off buttons are counted apart, not as too faint.
//
// It seeds a demo shelf in the browser's own storage and never signs in, so it
// never touches a real shelf (G-0019). `pnpm run preview` does NOT serve this
// app (it answers 500: the server functions need the Netlify server), so this
// runs against the dev server; the dev server may pick 3001 or 3002 when 3000
// is taken, so the address comes from URL.
//
// For every visible piece of text it works out two colours:
//   - the colour it is really drawn in: its own `color`, blended over what is
//     behind it, with every `opacity` on the way up applied (exactly: a group
//     with opacity o over a backdrop is the group's pixels lerped to the
//     backdrop by o);
//   - the colour really behind it: every ancestor's background composited, a
//     gradient taken at its worst stop, down to the page. Behind the shelf
//     there is no page colour at all but the 3D room, so the darkest wood,
//     rgb(43, 29, 18), stands in for it.
// Then it reports the WCAG contrast and flags anything under 4.5:1 — 3:1 for
// text of 24px or more, for bold text of 19px or more, and for icons.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { demoBooks } from './measure-shelf.mjs'

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = 'true'] = a.replace(/^--/, '').split('=')
    return [k, v]
  }),
)
const URL = process.env.URL ?? args.url ?? 'http://localhost:3000'
const LOOKS = (args.looks ?? 'lavender,candle,midnight,midcandle,night').split(',')
const VIEWS = (args.views ?? 'phone,desktop').split(',')
const NORMAL = 'shelf,dashboard,series,authors,stats,albums,calendar,challenges,azplan,lookback,settings'
/** the worlds, the games and Darts, read from the table of their accents so the two never drift apart */
const worlds = () => {
  const look = readFileSync(new globalThis.URL('../src/lib/look.ts', import.meta.url), 'utf8')
  const views = [...look.split('ACCENT_OF = {')[1].split('}')[0].matchAll(/^\s*(\w+): '/gm)].map((m) => m[1])
  return [...views, ...['season', 'players', 'cards', 'more', 'bracket'].map((tab) => `darts-${tab}`)]
}
const WITH_STATES = [...NORMAL.split(',').map((p) => `${p}-empty`), 'series-search', 'authors-search', 'authors-one', 'calendar-week', 'calendar-year', 'dashboard-extras', 'dashboard-arrange'].join(',')
const PAGES = args.pages === 'worlds' ? worlds() : (args.pages === 'states' ? WITH_STATES : (args.pages ?? NORMAL)).split(',')
const SHOW_ALL = args.all === 'true'

const VIEWPORTS = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
}

/**
 * The looks (D-0149): the two wallpapers by day and after sunset, and night mode (D-0085). `preview`
 * holds the light still, whatever the hour is; not for night mode, which `cream` would switch off and
 * which has its candlelight all day. `dark`: whether the page itself is.
 */
const ROOMS = {
  lavender: { wallpaper: 'lavender', night: 'off', preview: 'cream', dark: false },
  candle: { wallpaper: 'lavender', night: 'off', preview: 'candle', dark: false },
  midnight: { wallpaper: 'midnight', night: 'off', preview: 'cream', dark: true },
  midcandle: { wallpaper: 'midnight', night: 'off', preview: 'candle', dark: true },
  night: { wallpaper: 'lavender', night: 'on', preview: 'off', dark: true },
}
// only as a script of its own: check-popups.mjs borrows `measure` and names its own looks
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const l of LOOKS) if (!ROOMS[l]) throw new Error(`No look "${l}"; there are ${Object.keys(ROOMS).join(', ')}`)

/** "series-empty" → the Series page, without books */
const parts = (name) => {
  const [view, state = ''] = name.split('-')
  return { view, state }
}
/** what to do on the page before it is measured */
const STATES = {
  search: (page) => page.locator('.dashboard input[type=search]').first().fill('zzzz'),
  week: (page) => page.getByRole('button', { name: 'Week', exact: true }).click(),
  year: (page) => page.getByRole('button', { name: 'Year', exact: true }).click(),
  one: (page) => page.locator('.authors-row-btn').first().click(),
  extras: (page) => page.getByRole('button', { name: /Fun & extras/ }).first().click(),
  season: (page) => page.locator('#darts-tab-season').click(),
  players: (page) => page.locator('#darts-tab-players').click(),
  cards: (page) => page.locator('#darts-tab-cards').click(),
  more: (page) => page.locator('#darts-tab-more').click(),
  // the example bracket, in its own address
  bracket: (page) => page.locator('.bracket-tv').first().waitFor(),
  arrange: (page) => page.getByRole('button', { name: /Arrange/ }).first().click(),
}
const ADDRESS = (name, look) => {
  const { view, state } = parts(name)
  return `${URL}/?${['shelf', 'signin', 'signup'].includes(view) ? '' : `view=${view}&`}${state === 'bracket' ? 'bracket=demo&' : ''}preview=${ROOMS[look].preview}`
}

/** What is wrong with the page's look, or null; with the colour it really has. */
async function lookOf(page, look) {
  const want = ROOMS[look]
  const is = await page.evaluate(() => ({ ...document.documentElement.dataset, colour: getComputedStyle(document.body).backgroundColor }))
  const [r, g, b] = is.colour.match(/[\d.]+/g).map(Number)
  const dark = (r + g + b) / 3 < 110
  const candle = want.preview === 'cream' ? 'off' : 'on'
  const wrong = [
    is.night !== want.night && `night mode is ${is.night}`,
    is.wallpaper !== want.wallpaper && `the wallpaper is ${is.wallpaper}`,
    is.candle !== candle && `candlelight is ${is.candle}`,
    dark !== want.dark && `the page is ${dark ? 'dark' : 'light'}`,
  ].filter(Boolean)
  return { colour: is.colour, wrong: wrong.length ? wrong.join(', ') : null }
}

/** a day so many days from today, yyyy-mm-dd */
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
/** series that make the Series page say everything it can: left hanging, just out, coming out soon */
const seriesBooks = () => {
  const b = (id, series, index, more) => ({ id, title: `${series} ${index}`, authors: ['Series Writer'], series, seriesIndex: index, color: '#5b3a6e', pages: 320, status: 'want', addedAt: 1_700_000_000_000, ...more })
  const read = (n) => ({ status: 'read', readCount: 1, finished: [day(n)] })
  return [
    b('s1', 'Moon Saga', 1, read(-400)),
    b('s2', 'Moon Saga', 2, {}),
    b('s3', 'Tide Tales', 1, read(-30)),
    b('s4', 'Tide Tales', 2, { releaseDate: day(20) }),
    b('s5', 'Ember Road', 1, read(-20)),
    b('s6', 'Ember Road', 2, { releaseDate: day(-1), published: day(-1) }),
    b('s7', 'Small Set', 1, read(-60)),
    b('s8', 'Small Set', 2, read(-50)),
  ]
}

/** measure-shelf's demo books, with finishing dates, ratings and genres so Stats,
 *  Challenges and the Calendar have something to draw. Never a real shelf (G-0019). */
const books = () => [
  ...seriesBooks(),
  ...demoBooks(60).map((b, i) => ({
    ...b,
    genres: [['Fantasy'], ['Romance'], ['Horror'], ['Classic'], ['Thriller']][i % 5],
    rating: (i % 5) + 1,
    ...(b.status === 'read' && {
      finished: [`2026-${String((i % 11) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`],
      readCount: 1,
    }),
  })),
]

// ---------------------------------------------------------------- in the page
// Everything below runs in the browser: it may not use anything from this file.
export function measure(darkestWood, within = 'body *') {
  const BEHIND_THE_SHELF = darkestWood // the 3D room is not a background the page can report

  /** "rgb(1, 2, 3)" / "rgba(1, 2, 3, .5)" / "#abc" → [r, g, b, a], or null. */
  const parse = (v) => {
    if (!v) return null
    const s = v.trim()
    if (s === 'transparent' || s === 'none') return [0, 0, 0, 0]
    let m = s.match(/^rgba?\(([^)]+)\)/)
    if (m) {
      const p = m[1].split(/[,/]/).map((x) => parseFloat(x))
      return [p[0], p[1], p[2], p.length > 3 && !Number.isNaN(p[3]) ? p[3] : 1]
    }
    // what a color-mix() comes out as: color(srgb 0.64 0.59 0.54 / 0.5)
    m = s.match(/^color\(srgb ([^)]+)\)/)
    if (m) {
      const p = m[1].split(/[\s/]+/).map(parseFloat)
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 && !Number.isNaN(p[3]) ? p[3] : 1]
    }
    m = s.match(/^#([0-9a-f]{3,8})$/i)
    if (m) {
      let h = m[1]
      if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
      const n = parseInt(h.slice(0, 6), 16)
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]
    }
    return null
  }
  /** a see-through colour over an opaque one */
  const over = (top, under) => [
    top[0] * top[3] + under[0] * (1 - top[3]),
    top[1] * top[3] + under[1] * (1 - top[3]),
    top[2] * top[3] + under[2] * (1 - top[3]),
    1,
  ]
  /** a group drawn with opacity o over its backdrop */
  const lerp = (c, backdrop, o) => [
    c[0] * o + backdrop[0] * (1 - o),
    c[1] * o + backdrop[1] * (1 - o),
    c[2] * o + backdrop[2] * (1 - o),
    1,
  ]
  const luminance = ([r, g, b]) => {
    const ch = (c) => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
  }
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  const CLEAR = [0, 0, 0, 0]
  /** the top-level pieces of a background-image or a gradient's inside */
  const pieces = (s) => {
    const out = []
    let depth = 0
    let start = 0
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++
      else if (s[i] === ')') depth--
      else if (s[i] === ',' && depth === 0) {
        out.push(s.slice(start, i).trim())
        start = i + 1
      }
    }
    out.push(s.slice(start).trim())
    return out.filter(Boolean)
  }

  /**
   * One background layer, as the colour it puts at the point the text sits at.
   * A gradient down the box is read at that point, which matters: the header's
   * haze is nearly solid at the title and gone at the bottom edge.
   */
  const layerColour = (layer, boxTop, boxHeight, pointY) => {
    const open = layer.indexOf('(')
    const kind = open < 0 ? '' : layer.slice(0, open).replace(/^-\w+-/, '')
    const inside = open < 0 ? '' : layer.slice(open + 1, layer.lastIndexOf(')'))
    if (/^url/.test(layer)) return { colour: CLEAR, guessed: true }
    if (kind === 'radial-gradient' || kind === 'conic-gradient') {
      // a card lit from above has only solid stops: its darkest counts. Stars and dots have clear
      // ones, and are too small to sit under a word
      const stops = pieces(inside).map((p) => parse(p.match(/^((?:rgba?|color)\([^)]*\)|#[0-9a-fA-F]{3,8})/)?.[1] ?? '')).filter(Boolean)
      if (stops.length < 2 || stops.some((s) => s[3] < 0.99)) return { colour: CLEAR }
      return { colour: stops.reduce((worst, s) => (luminance(s) < luminance(worst) ? s : worst)) }
    }
    if (kind !== 'linear-gradient' && kind !== 'repeating-linear-gradient') return { colour: parse(layer) ?? CLEAR }

    const parts = pieces(inside)
    const head = parts[0]
    const hasDirection = /^(to\b|-?[\d.]+(deg|turn|rad|grad)|in\b)/.test(head)
    const direction = hasDirection ? head : 'to bottom'
    const stops = (hasDirection ? parts.slice(1) : parts).map((p) => {
      const colour = parse(p.match(/^((?:rgba?|color)\([^)]*\)|#[0-9a-fA-F]{3,8}|[a-z]+)/)?.[1] ?? '') ?? CLEAR
      const at = [...p.matchAll(/(-?[\d.]+)(%|px)/g)].map((m) => (m[2] === '%' ? Number(m[1]) / 100 : Number(m[1]) / (boxHeight || 1)))
      return { colour, at: at.length ? at[0] : null }
    })
    const down = /^(to bottom|180deg|0\.5turn)$/.test(direction)
    const up = /^(to top|0deg|360deg)$/.test(direction)
    if (kind === 'repeating-linear-gradient' || !(down || up)) {
      // stripes, or a gradient across: the stop that changes the backdrop most
      return { colour: stops.reduce((worst, s) => (s.colour[3] > worst[3] ? s.colour : worst), CLEAR) }
    }
    // fill in the positions the CSS left out, then read the gradient where the text is
    if (stops[0].at === null) stops[0].at = 0
    if (stops[stops.length - 1].at === null) stops[stops.length - 1].at = 1
    for (let i = 1; i < stops.length - 1; i++) {
      if (stops[i].at !== null) continue
      let j = i
      while (stops[j].at === null) j++
      const from = stops[i - 1].at
      for (let k = i; k < j; k++) stops[k].at = from + ((stops[j].at - from) * (k - i + 1)) / (j - i + 1)
    }
    let t = boxHeight ? (pointY - boxTop) / boxHeight : 0
    if (up) t = 1 - t
    t = Math.min(1, Math.max(0, t))
    let a = stops[0]
    let b = stops[stops.length - 1]
    for (let i = 0; i < stops.length - 1; i++) {
      if (t >= stops[i].at && t <= stops[i + 1].at) {
        a = stops[i]
        b = stops[i + 1]
        break
      }
    }
    const span = b.at - a.at
    const k = span <= 0 ? 0 : (t - a.at) / span
    return { colour: [0, 1, 2, 3].map((i) => a.colour[i] + (b.colour[i] - a.colour[i]) * k) }
  }

  /** what one element puts behind the text: its background layers over its background colour. */
  const layersOf = (el, pointY) => {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const colour = parse(s.backgroundColor) ?? CLEAR
    const layers = []
    let guessed = false
    if (s.backgroundImage && s.backgroundImage !== 'none') {
      for (const layer of pieces(s.backgroundImage)) {
        const got = layerColour(layer, r.top, r.height, pointY)
        if (got.guessed) guessed = true
        if (got.colour[3] > 0) layers.push(got.colour)
      }
    }
    // painted back to front: the background colour first, then the layers in reverse
    return { stack: [colour, ...layers.reverse()].filter((c) => c[3] > 0), opacity: Number(s.opacity) || 0, guessed }
  }

  const isVisible = (el) => {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility !== 'visible') return false
    const r = el.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }

  /** the text an element writes itself (not what its children write) */
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join('')
      .replace(/\s+/g, ' ')
      .trim()

  const ICON_ONLY = /^[^\p{L}\p{N}]+$/u // emoji, arrows, ticks: judged as icons (3:1)

  // everything a reader sees: the words an element writes, and the grey hint inside an
  // empty box, which is text too even though it is not in the page's text
  const readable = []
  for (const el of document.querySelectorAll(within)) {
    if (!isVisible(el)) continue
    const text = ownText(el)
    if (text) readable.push({ el, text, pseudo: null })
    const hint = el.getAttribute?.('placeholder')
    if (hint && !el.value) readable.push({ el, text: hint, pseudo: '::placeholder' })
  }

  const results = []
  for (const { el, text, pseudo } of readable) {
    const s = getComputedStyle(el, pseudo ?? undefined)
    // an outlined letter (an empty star) is drawn by its stroke
    const own = parse(s.color) ?? [0, 0, 0, 1]
    const colour = own[3] === 0 && parseFloat(s.webkitTextStrokeWidth) > 0 ? (parse(s.webkitTextStrokeColor) ?? own) : own
    const size = parseFloat(s.fontSize)
    const weight = Number(s.fontWeight) || 400
    const icon = ICON_ONLY.test(text)
    const big = size >= 24 || (size >= 19 && weight >= 700)
    const need = icon || big ? 3 : 4.5

    // the chain from <html> down to the element, each level read where the text sits
    const box = el.getBoundingClientRect()
    const pointY = box.top + box.height / 2
    const chain = []
    for (let n = el; n && n !== document.documentElement.parentElement; n = n.parentElement) chain.unshift(n)
    const levels = chain.map((n) => layersOf(n, pointY))
    if (levels.some((l) => l.opacity === 0)) continue

    // down the chain, carrying the opaque colour behind each group; an opacity on the
    // way fades the text and its own background together, over what is behind that group
    const paint = (i, backdrop) => {
      let local = backdrop
      for (const layer of levels[i].stack) local = over(layer, local)
      let fg
      let bg
      if (i === levels.length - 1) {
        bg = local
        fg = over(colour, local)
      } else {
        const inner = paint(i + 1, local)
        fg = inner.fg
        bg = inner.bg
      }
      const o = levels[i].opacity
      return { fg: lerp(fg, backdrop, o), bg: lerp(bg, backdrop, o) }
    }
    const { fg, bg } = paint(0, BEHIND_THE_SHELF)
    const worst = { ratio: contrast(fg, bg), fg, bg }

    const where = (() => {
      const bits = []
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const cls = (n.className && typeof n.className === 'string' ? n.className.trim().split(/\s+/)[0] : '') || ''
        bits.unshift(n.tagName.toLowerCase() + (cls ? '.' + cls : ''))
        if (bits.length >= 4) break
      }
      return bits.join(' > ')
    })()

    results.push({
      text: (pseudo ? 'hint: ' : '') + text.slice(0, 60),
      where,
      selector: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : ''),
      // a control that is deliberately dimmed to say "you can't do this" is judged apart
      drawing: !!el.closest('svg'), // its colour is the fill, and what is behind it another shape
      disabled: !!el.closest('[aria-disabled="true"], button:disabled, input:disabled, select:disabled, textarea:disabled, fieldset:disabled'),
      size: Math.round(size),
      weight,
      kind: icon ? 'icon' : big ? 'big' : 'text',
      fg: `rgb(${worst.fg.map((n) => Math.round(n)).slice(0, 3).join(', ')})`,
      bg: `rgb(${worst.bg.map((n) => Math.round(n)).slice(0, 3).join(', ')})`,
      ratio: Math.round(worst.ratio * 100) / 100,
      need,
      // a light or dark halo under the letters (T-0096): WCAG cannot count it, but it is
      // there on purpose, so it is reported apart instead of "fixed" again
      ...(s.textShadow && s.textShadow !== 'none' && { halo: true }),
      ...(levels.some((l) => l.guessed) && { guessed: true }), // a picture behind it we could not read
    })
  }
  return results
}
// ------------------------------------------------------------ back on the node

async function sweep(browser, { look, view, page: name }) {
  const { state } = parts(name)
  const signingIn = name === 'signin' || name === 'signup'
  const context = await browser.newContext(VIEWPORTS[view])
  await context.addInitScript(
    ({ books, room }) => {
      localStorage.setItem('hannas-reading-list:v1', JSON.stringify(books))
      localStorage.setItem('hannas-reading-list:room', JSON.stringify(room))
    },
    { books: state === 'empty' ? [] : books(), room: { wood: 'walnut', wallpaper: ROOMS[look].wallpaper, night: ROOMS[look].night } },
  )
  try {
    const page = await context.newPage()
    // before signing in no preview holds the light still, so there the clock does: noon or 23:00
    if (signingIn) await page.clock.setFixedTime(new Date(`2026-12-29T${ROOMS[look].preview === 'candle' ? 23 : 12}:00:00+01:00`))
    await page.goto(ADDRESS(name, look), { waitUntil: 'domcontentloaded' })
    // the dev server builds the app on the first visit, so give it room
    if (signingIn) {
      const there = await page.waitForSelector('.signin-card form', { timeout: 60_000 }).catch(() => null)
      if (!there) return { found: [], colour: '', wrong: 'no sign-in form: start the dev server with a throwaway POCKETBASE_URL' }
      if (name === 'signup') await page.getByRole('button', { name: /Create an account/ }).click()
      await page.waitForTimeout(500)
    } else {
      await page.waitForSelector('canvas', { timeout: 120_000 }).catch(() => {})
      await page.waitForFunction(() => !document.querySelector('.stage-loading'), null, { timeout: 120_000 }).catch(() => {})
      await page.waitForTimeout(6000)
      if (state && state !== 'empty') {
        if (!STATES[state]) throw new Error(`No state "${state}"; there are empty, ${Object.keys(STATES).join(', ')}`)
        await STATES[state](page)
        await page.waitForTimeout(1000)
      }
    }
    const is = await lookOf(page, look)
    if (args.shots) await page.screenshot({ path: `${args.shots}/${look}-${view}-${name}.png` })
    if (is.wrong) return { found: [], ...is }
    const found = await page.evaluate(measure, [43, 29, 18, 1])
    return { found: found.map((r) => ({ look, view, page: name, ...r })), ...is }
  } finally {
    await context.close()
  }
}

/** too faint to read; a drawing's letters and a switched-off button are looked at by eye */
const isFaint = (r) => r.ratio < r.need && !r.drawing && !r.disabled

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const all = []
  const wrongLook = []
  try {
    for (const look of LOOKS)
      for (const view of VIEWS)
        for (const name of PAGES) {
          const { found, colour, wrong } = await sweep(browser, { look, view, page: name })
          const label = `${look.padEnd(9)} ${view.padEnd(8)} ${name.padEnd(16)}`
          if (wrong) {
            wrongLook.push(`${label} ${wrong}`)
            console.log(`${label} NOT MEASURED: ${wrong}`)
            continue
          }
          all.push(...found)
          console.log(`${label} page ${colour.padEnd(18)} ${String(found.length).padStart(4)} pieces of text, ${found.filter(isFaint).length} too faint`)
        }
  } finally {
    await browser.close()
  }
  const faint = all.filter(isFaint)
  const apart = all.filter((r) => r.ratio < r.need && !isFaint(r))
  // one line per thing that is too faint, worst first; the same thing in two looks is two lines
  const seen = new Map()
  for (const r of SHOW_ALL ? all : faint) {
    const key = `${r.look}|${r.page}|${r.selector}|${r.ratio}`
    if (!seen.has(key)) seen.set(key, r)
  }
  const rows = [...seen.values()].sort((a, b) => a.ratio - b.ratio)
  console.log(`\n${faint.length} of ${all.length} measurements are under the bar (and ${apart.length} in drawings and switched-off buttons, not counted):\n`)
  for (const r of rows) {
    console.log(
      `${String(r.ratio).padStart(5)}:1 (needs ${r.need}) ${r.look.padEnd(9)} ${r.page.padEnd(16)} ${r.view.padEnd(8)}` +
        `${r.disabled ? ' [disabled]' : ''}${r.drawing ? ' [drawing]' : ''}${r.halo ? ' [halo]' : ''}${r.guessed ? ' [picture]' : ''} ${r.fg} on ${r.bg}  ${r.where}  "${r.text}"`,
    )
  }
  if (args.json) writeFileSync(args.json, JSON.stringify(all, null, 2))
  if (wrongLook.length) {
    console.error(`\n${wrongLook.length} not measured, because the page was not what was asked for:\n${wrongLook.join('\n')}`)
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()

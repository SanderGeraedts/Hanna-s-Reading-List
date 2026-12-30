#!/usr/bin/env node
// Opens every pop-up of the app and checks that it is the one frame of D-0151 (T-0291): the title
// and the × at the same spot, every button of the head and the foot really under the finger, the
// Tab key inside, the page behind standing still, Back closing it on the same page, and text that
// can be read. The unit tests can't see any of that.
//
//   pnpm run dev                                           (another terminal)
//   URL=http://localhost:3000 node scripts/check-popups.mjs
//
// Every opening first proves that the page stands in the look asked for: Night mode that is really a
// day is a problem, not a pass.
//
// Options: --looks=cream,candle,midnight,night  --views=phone,desktop,small  --only=wish,add
//          --shots=folder (a picture of each)
//
// It seeds a demo shelf in the browser's own storage and never signs in (G-0019).
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { measure } from './measure-contrast.mjs'
import { demoBooks } from './measure-shelf.mjs'

const args = Object.fromEntries(process.argv.slice(2).map((a) => [a.replace(/^--/, '').split('=')[0], a.split('=')[1] ?? 'true']))
const URL = process.env.URL ?? 'http://localhost:3000'
const LOOKS = (args.looks ?? 'cream').split(',')
const VIEWS = (args.views ?? 'phone,desktop').split(',')
const VIEWPORTS = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  small: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 } },
}

const books = () => [
  ...demoBooks(60).map((b, i) => ({
    ...b,
    genres: [['Fantasy'], ['Romance'], ['Horror'], ['Classic'], ['Thriller']][i % 5],
    rating: b.status === 'read' ? (i % 5) + 1 : undefined,
    description: i % 3 ? `Back text of book ${i}.` : undefined,
    ...(b.status === 'read' && { finished: [`2026-${String((i % 11) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`], readCount: 1 }),
    // some of the waiting ones on Someday, so the pile has room and Someday has a tournament
    ...(b.status === 'want' && i > 35 && { someday: { since: '2026-05-01' } }),
    ...(b.status === 'want' && i > 1 && i < 14 && { upNext: i }),
  })),
  { id: 'wish-1', title: 'A Wished Book', authors: ['Someone'], color: '#5b3a6e', status: 'want', wish: true, price: 12.5, addedAt: 1_760_000_000_000 },
]

const tool = (name) => async (page, phone) => {
  if (phone) {
    await page.locator('.view-menu > summary').click()
    // a real press, at its left, middle and right: on To read the folded dream sky lay over this menu
    const row = page.locator('.menu-tools button', { hasText: name })
    const { width, height } = await row.boundingBox()
    for (const x of [8, width - 8]) await row.click({ trial: true, position: { x, y: height / 2 } })
    await row.click()
  } else await page.locator('.toolbar').locator('button', { hasText: name }).first().click()
}
const press = (name, scope = 'body') => async (page) => void (await page.locator(scope).getByRole('button', { name }).first().click())

const inTurn = (...steps) => async (page, phone) => {
  for (const step of steps) {
    await step(page, phone)
    await page.waitForTimeout(600)
  }
}
/** The To read bookcase of the shelf. */
const toRead = async (page) => {
  await page.locator('[data-bookcase=want]').first().click()
  await page.waitForTimeout(1500)
}

const dog = { n: 'Biscuit', p: 60, f: 'c' }
const OWN = 'hannas-reading-list:own-challenges:local'
const DOG = {
  [`${OWN}:extras`]: JSON.stringify({ dog }),
  [OWN]: JSON.stringify([{ id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', dog }]),
}
const noUpNext = (all) => all.map(({ upNext, ...b }) => (upNext ? { ...b, pileFrom: '2026-12-01' } : b))
/** Darts › Cards with the demo's pack opened, so the album has cards. */
const openPack = async (page) => {
  await page.locator('#darts-tab-cards').click()
  await page.getByRole('button', { name: 'Open the pack' }).click()
  await page.getByRole('button', { name: 'Flip them all' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
}
const funBlocks = async (page) => {
  if (!(await page.locator('.podcasts-card').count())) await page.locator('.dash-fun-head').first().click()
}
/** The dream sky starts folded on a phone. */
const unfold = async (page) => {
  const b = page.getByRole('button', { name: 'Show the dream sky' })
  if (await b.count()) await b.click()
}

/** Every pop-up: its page, and how she opens it. `page` is a view, or BOOK for
 *  an open book; `on` sets the date; `panel` for a side panel. */
export const POPUPS = [
  { name: 'add', open: press('+ Add') },
  { name: 'missing', open: tool('Missing details') },
  { name: 'pdf', open: press('PDF') },
  { name: 'journal-year', open: press('Reading journal') },
  { name: 'bookshop', page: 'games', open: press(/Your bookshop|Bookshop/) },
  { name: 'reading-now', open: press('Quick update') },
  { name: 'quick-update', open: inTurn(press('Quick update'), (p) => p.locator('dialog .quick-pick').first().click()) },
  { name: 'up-next-full', page: 'BOOK', open: press(/Add to Up next/), books: (all) => all.map((b) => (b.id === 'demo-30' ? { ...b, status: 'want', finished: undefined, rating: undefined } : b)) },
  { name: 'tabs', open: inTurn(press(/^☰|More/, 'nav'), (p) => p.getByRole('menuitem', { name: /Pick my tabs/ }).click()) },
  { name: 'to-sleep', open: inTurn(toRead, tool('Move to Sleep')) },
  { name: 'tidy', open: inTurn(toRead, unfold, press('Tidy Someday')) },
  { name: 'let-go', open: inTurn(toRead, press(/Let go cloud/)) },
  { name: 'which-tournament', open: inTurn(toRead, tool('Pile tournament')) },
  { name: 'predict', page: 'lookback', on: '2027-01-03', open: press('Make your guesses') },
  { name: 'predict-month', page: 'lookback', on: '2027-01-03', open: inTurn(press('Make your guesses'), (p) => p.locator('dialog input').fill('3'), press('Guess', 'dialog')) },
  { name: 'christmas', page: 'albums&album=celebrations', open: press(/Christmas collection/) },
  { name: 'wish', open: tool('Make a wish') },
  { name: 'wish-granted', open: inTurn(tool('Make a wish'), press(/Grant my wish/, 'dialog')) },
  { name: 'blind-date', books: noUpNext, open: tool('Blind date') },
  { name: 'blind-date-open', books: noUpNext, open: inTurn(tool('Blind date'), press('Unwrap', 'dialog'), (p) => p.getByText('Not now').waitFor()) },
  { name: 'tournament', open: tool('Pile tournament') },
  { name: 'tournament-match', open: inTurn(tool('Pile tournament'), press('Start the tournament', 'dialog')) },
  { name: 'wrap-up', page: 'lookback', open: press(/2026 wrap-up/) },
  { name: 'replay', page: 'shelf&replay-demo=mid', open: async () => {}, noOpener: true },
  { name: 'podcasts', page: 'dashboard', open: inTurn(funBlocks, press(/^(All|Add one)$/, '.podcasts-card'), press('Back to your podcasts', 'dialog')) },
  { name: 'podcast-add', page: 'dashboard', open: inTurn(funBlocks, press(/^(All|Add one)$/, '.podcasts-card'), (p) => p.locator('dialog input').first().fill('books')) },
  { name: 'card', page: 'darts&bracket=demo', open: inTurn(openPack, (p) => p.locator('[id^=tcard-spot-]').first().click()) },
  { name: 'card-swap', page: 'darts&bracket=demo', open: inTurn(openPack, press(/Swap/)) },
  { name: 'rival', page: 'darts', preview: 'world-cup', open: inTurn((p) => p.locator('#darts-tab-more').click(), (p) => p.locator('.darts-rival-btn').first().click()) },
  { name: 'dart-number', page: 'darts', preview: 'world-cup', open: inTurn((p) => p.locator('#darts-tab-more').click(), (p) => p.locator('.dart-seg[role=button] .dart-board-number').first().click()) },
  // beside the page
  { name: 'room', open: press('Your room'), panel: true },
  { name: 'meet-dog', page: 'dashboard', open: press(/Meet your dog/), panel: true },
  { name: 'dog', page: 'dashboard', storage: DOG, open: (p) => p.locator('.dog-line').click(), panel: true },
  { name: 'book', open: inTurn(press('Search'), (p) => p.keyboard.type('Salt'), (p) => p.keyboard.press('Enter')), panel: true, wait: 3500 },
  // the question before something goes, over the book it is about
  { name: 'remove-book', page: 'BOOK', open: press('Remove', '.panel-actions') },
  // over the whole screen
  { name: 'year-story', page: 'lookback', open: press('Play'), full: true },
  { name: 'year-poster', page: 'lookback', open: inTurn(press(/Poster/), (p) => p.locator('.year-poster-img').waitFor()), full: true },
  { name: 'season-story', page: 'lookback', open: (p) => p.locator('[aria-label="Season stories"] button').first().click(), full: true },
  { name: 'journal', open: inTurn(press('Reading journal'), (p) => p.locator('dialog .dialog-foot .primary, dialog .journal-year').first().click(), (p) => p.locator('.journal-lid img').waitFor()), full: true },
  { name: 'postcard', page: 'albums&album=postcards', storage: DOG, open: (p) => p.locator('.album-card').first().click(), full: true },
  { name: 'jar-label', page: 'sweets', open: (p) => p.locator('.sweet-jar').nth(1).click(), views: ['phone', 'small'] },
  { name: 'jar-label-panel', page: 'sweets', open: (p) => p.locator('.sweet-jar').nth(1).click(), views: ['desktop'], panel: true },
  { name: 'blanket', page: 'nook', preview: 'nook-blanket-year', open: press(/Open it big$/) },
  { name: 'blanket-days', page: 'nook', preview: 'nook-blanket-year', open: inTurn(press(/Open it big$/), press('Days', 'dialog')) },
  // by key: over the middle of the basket hangs the square of a book she is reading, with its own button
  { name: 'wool-basket', page: 'nook', preview: 'nook-blanket-january', open: (p) => p.getByRole('button', { name: /^Your wool basket/ }).press('Enter') },
  { name: 'nook-pick', page: 'nook', preview: 'nook', open: press(/Pick a piece/) },
  { name: 'nook-spot', page: 'nook', preview: 'nook', open: (p) => p.getByRole('button', { name: /^Rug/ }).click() },
]

/** `preview` holds the light still, whatever the hour is; not for Night mode, which `cream` would switch off. */
const ROOMS = {
  cream: { wallpaper: 'lavender', night: 'off', candle: 'off', preview: 'cream', dark: false },
  candle: { wallpaper: 'lavender', night: 'off', candle: 'on', preview: 'candle', dark: false },
  midnight: { wallpaper: 'midnight', night: 'off', candle: 'off', preview: 'cream', dark: true },
  night: { wallpaper: 'lavender', night: 'on', candle: 'on', preview: null, dark: true },
}
for (const l of LOOKS) if (!ROOMS[l]) throw new Error(`No look "${l}"; there are ${Object.keys(ROOMS).join(', ')}`)

/** What is wrong with the look the page stands in. */
async function wrongLook(page, look) {
  const want = ROOMS[look]
  const is = await page.evaluate(() => ({ ...document.documentElement.dataset, colour: getComputedStyle(document.body).backgroundColor }))
  const [r, g, b] = is.colour.match(/[\d.]+/g).map(Number)
  const dark = (r + g + b) / 3 < 110
  return [
    ...['night', 'wallpaper', 'candle'].filter((k) => is[k] !== want[k]).map((k) => `${k} is ${is[k]}`),
    ...(dark === want.dark ? [] : [`the page is ${dark ? 'dark' : 'light'}`]),
  ]
}

const only = args.only?.split(',')
const problems = []

async function check(browser, look, view, popup) {
  const context = await browser.newContext(VIEWPORTS[view])
  const want = ROOMS[look]
  const room = { wood: 'walnut', wallpaper: want.wallpaper, night: want.night }
  await context.addInitScript(
    ({ books, room, extra, light }) => {
      if (sessionStorage.getItem('seeded')) return
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('hannas-reading-list:v1', JSON.stringify(books))
      localStorage.setItem('hannas-reading-list:room', JSON.stringify(room))
      // the light, also for a pop-up that needs `?preview=` for something else
      if (light) localStorage.setItem('hrl-dev-candle', light)
      for (const [k, v] of Object.entries(extra ?? {})) localStorage.setItem(k, v)
    },
    { books: popup.books ? popup.books(books()) : books(), room, extra: popup.storage, light: want.preview },
  )
  const page = await context.newPage()
  page.setDefaultTimeout(12_000)
  if (popup.on) await page.clock.setFixedTime(new Date(`${popup.on}T12:00:00`))
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const say = (what) => problems.push(`${popup.name} ${view} ${look}: ${what}`)
  const phone = view !== 'desktop'
  try {
    await page.goto(`${URL}/?${popup.page === 'BOOK' ? 'book=demo-30&' : popup.page ? `view=${popup.page}&` : ''}preview=${popup.preview ?? want.preview ?? 'off'}`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('.topbar, .story-page') && !document.querySelector('.stage-loading'), null, { timeout: 120_000 })
    await page.waitForTimeout(popup.wait ?? 2500)
    const wrong = await wrongLook(page, look)
    if (wrong.length) return say(`not in this look, so not checked: ${wrong.join(', ')}`)
    // a page before this one, so Back has somewhere wrong to go
    const at = () => page.evaluate(() => ({ url: location.href, y: document.querySelector('.dashboard')?.scrollTop ?? 0, popup: history.state?.popup ?? 0 }))
    await popup.open(page, phone)
    const frame = popup.panel ? page.locator('.side-panel, .panel').last() : page.locator('dialog[open]').last()
    await frame.waitFor({ timeout: 15_000 })
    await page.waitForTimeout(500)
    const before = await at()
    if (before.popup < 1) say('no entry of its own in the history')
    if (args.shots) {
      mkdirSync(args.shots, { recursive: true })
      await page.screenshot({ path: `${args.shots}/${popup.name}-${view === 'phone' ? '390' : view === 'small' ? '360' : '1280'}${look === 'cream' ? '' : `-${look}`}.png` })
    }
    // standing still first: on a busy computer it may still be coming up
    const got = await frame.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {})))
      const r = el.getBoundingClientRect()
      const box = (x) => {
        const b = x.getBoundingClientRect()
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
        return { x: Math.round(b.x - r.x), right: Math.round(r.right - b.right), y: Math.round(b.y - r.y), w: Math.round(b.width), h: Math.round(b.height), hit: !!hit && (x.contains(hit) || hit.contains(x)), label: x.getAttribute('aria-label') ?? x.textContent }
      }
      const h = el.querySelector('.dialog-head h2, .panel-top h2')
      const body = el.querySelector('.dialog-body')
      const buttons = [...el.querySelectorAll('.dialog-head button, .dialog-foot button')]
      const wide = body && [...body.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > r.right + 1 && !x.closest('.visually-hidden, svg, [data-wide]')).slice(0, 3).map((x) => x.className || x.tagName)
      return {
        frame: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(innerHeight - r.bottom) },
        title: h && { ...box(h), size: getComputedStyle(h).fontSize },
        buttons: buttons.map(box),
        mains: el.querySelectorAll('.btn.primary').length,
        last: el.querySelector('.dialog-foot')?.lastElementChild?.className,
        sideways: body ? body.scrollWidth - body.clientWidth : 0,
        wide,
        pageSideways: document.documentElement.scrollWidth - innerWidth,
        focusIn: el.contains(document.activeElement),
        name: el.getAttribute('aria-labelledby') ? document.getElementById(el.getAttribute('aria-labelledby'))?.textContent : el.getAttribute('aria-label'),
        nested: body ? [...body.querySelectorAll('*')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 1 && x.tagName !== 'TEXTAREA').map((x) => x.className || x.tagName) : [],
      }
    })
    const f = got.frame
    if (!popup.full && !popup.panel) {
      if (phone && (f.x !== 0 || f.bottom !== 0 || f.w !== VIEWPORTS[view].viewport.width)) say(`not from the bottom over the full width: ${JSON.stringify(f)}`)
      if (!phone && Math.abs(f.x * 2 + f.w - 1280) > 2) say(`not in the middle: ${JSON.stringify(f)}`)
      if (f.y < 0 || f.bottom < 0) say(`off the screen: ${JSON.stringify(f)}`)
      const x = got.buttons.find((b) => b.label === 'Close')
      const pad = phone ? 16 : 24
      if (!x || x.right !== pad || x.y !== pad || x.w !== 44 || x.h !== 44) say(`the × is elsewhere: ${JSON.stringify(x)}`)
      if (!got.title || got.title.size !== '24px' || got.title.y !== pad) say(`the title is elsewhere: ${JSON.stringify(got.title)}`)
      if (got.mains > 1) say(`${got.mains} main buttons`)
      if (got.nested.length) say(`a scrolling list inside: ${got.nested}`)
    }
    for (const b of got.buttons) if (!b.hit) say(`"${b.label}" lies under something`)
    if (got.sideways > 0 || got.wide?.length) say(`sideways ${got.sideways}: ${got.wide}`)
    if (!got.focusIn) say('the focus is not in it')
    const faint = (await page.evaluate(`(${measure})([43, 29, 18, 1], ${JSON.stringify(popup.panel ? '.side-panel *, .panel *' : 'dialog[open] *')})`)).filter((r) => r.ratio < r.need && !r.disabled && !r.guessed && !r.selector.startsWith('text') && !/\.blank/.test(r.selector) && /[\p{L}\p{N}]/u.test(r.text))
    for (const r of faint.slice(0, 6)) say(`faint ${r.ratio}:1 ${r.selector} "${r.text}" ${r.fg} on ${r.bg}`)
    if (!popup.panel) {
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab')
        const out = await page.evaluate(() => {
          const a = document.activeElement
          return a && a !== document.body && !a.closest('dialog[open]') ? a.outerHTML.slice(0, 80) : null
        })
        if (out) {
          say(`Tab left it: ${out}`)
          break
        }
      }
      await page.mouse.move(8, 8)
      await page.mouse.wheel(0, 400)
      await page.mouse.move(f.x + f.w / 2, f.y + f.h / 2)
      await page.mouse.wheel(0, 3000)
      await page.mouse.wheel(0, 3000)
      await page.waitForTimeout(250)
    }
    const mid = await at()
    if (mid.y !== before.y) say(`the page behind scrolled ${before.y} -> ${mid.y}`)
    await page.evaluate(() => history.back())
    await page.waitForTimeout(500)
    const after = await at()
    if (await frame.count()) {
      const still = popup.panel ? await page.locator('.side-panel, .panel').count() : await page.locator('dialog[open]').count()
      if (still) say('Back did not close it')
    }
    if (after.url !== before.url || after.y !== before.y || after.popup !== before.popup - 1) say(`after Back: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`)
    const focus = await page.evaluate(() => (document.activeElement === document.body ? null : `${document.activeElement.tagName} ${document.activeElement.textContent.trim().slice(0, 30)}`))
    if (!focus) say('the focus went nowhere')
    if (errors.length) say(`errors: ${errors.join(' | ').slice(0, 300)}`)
    console.log(`${popup.name.padEnd(16)} ${view.padEnd(8)} ${look.padEnd(9)} "${got.name}" ${f.w}x${f.h} focus back: ${focus}`)
  } catch (e) {
    say(`could not be checked: ${String(e).split('\n').slice(0, 3).join(' ')}`)
    if (args.shots) await page.screenshot({ path: `${args.shots}/failed-${popup.name}-${view}.png` }).catch(() => {})
  } finally {
    await context.close()
  }
}

const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  for (const look of LOOKS) for (const popup of POPUPS) if (!only || only.includes(popup.name)) for (const view of VIEWS) if (!popup.views || popup.views.includes(view)) await check(browser, look, view, popup)
} finally {
  await browser.close()
}
console.log(problems.length ? `\n${problems.length} problems:\n${problems.join('\n')}` : '\nevery pop-up in order')
process.exitCode = problems.length ? 1 : 0

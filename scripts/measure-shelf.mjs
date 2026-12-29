#!/usr/bin/env node
// Measures what the bookshelf costs to draw (T-0034, D-0158), the way T-0003 did:
// counted at the WebGL level, so it is fair to every look and needs no app code.
//
//   pnpm run build && pnpm run preview --port 3140      (no POCKETBASE_URL, no .netlify link: G-0019)
//   pnpm run measure:shelf                               (another terminal)
//
// Options: --url=http://localhost:3140  --books=150,400  --views=phone,desktop
//          --detailed=on,off  --label=branch  --json=out.json  --seconds=3
//          --poses=none,flat,faceout   every 10th book gets that pose (T-0052, D-0044)
//          --formats=mixed             BOOKS A: a quarter of the books are Storytel CD cases, every 7th an
//                                      e-reader, every 5th a hardcover, every 9th a classic (default: none)
//          --extras=on,off             the cosy room extras (T-0053, D-0045)
//          --clock=13                  pins the browser's clock to that hour, for day vs night
//          --nudges=on,off             the shelf nudges: glow, series gaps, Now-reading stack (T-0138, D-0106)
//          --date=2026-12-24           with --clock: pins that day instead of 23 November 2026; the first
//                                      demo book is then read on 1 to 24 December 2026, so on 24 December
//                                      every Advent door is open (T-0146, D-0113)
//          --shot=dir                  saves a screenshot of the shelf per run into that folder
//          --cosy=on,off               the cosy book room (T-0144, D-0111): window, mug, frames and
//                                      fireplace on (with a town and fresh rain, no outside call) or off;
//                                      every 10th book rated 5 with a demo cover, in both runs
//
// For every run it seeds the browser's localStorage with demo books (never a real
// shelf), opens the shelf, waits for it to settle, and counts for --seconds:
// draw calls (drawArrays / drawElements and their instanced forms), picture bytes
// (texImage2D / texStorage2D allocations, texSubImage2D uploads; width × height × 4)
// and geometry bytes (bufferData), on WebGL 1 and 2, the triangles and the real time of a frame
// (each animation frame counted once; times only compare on the same computer). Then it opens the Dashboard
// and counts the draw calls behind it.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = 'true'] = a.replace(/^--/, '').split('=')
    return [k, v]
  }),
)
const URL = args.url ?? 'http://localhost:3140'
const BOOKS = (args.books ?? '150,400').split(',').map(Number)
const VIEWS = (args.views ?? 'phone,desktop').split(',')
const DETAILED = (args.detailed ?? 'on,off').split(',')
const POSES = (args.poses ?? 'none').split(',')
const FORMATS = args.formats ?? 'none'
const EXTRAS = (args.extras ?? 'on').split(',')
const NUDGES = (args.nudges ?? 'on').split(',')
const COSY = args.cosy === undefined ? [null] : args.cosy.split(',')
const CLOCK = args.clock === undefined ? null : Number(args.clock)
const DATE = args.date ?? null
const SHOT = args.shot ?? null
const SECONDS = Number(args.seconds ?? 3)
const LABEL = args.label ?? 'branch'

const VIEWPORTS = {
  // the phone of T-0003: the app caps it at 1.5 pixels per point
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  phone360: { viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
}

/** Demo books, the same every run: a mix of read (medals), reading (bookmarks) and unread. */
export function demoBooks(n) {
  const colours = ['#7b2d26', '#1f4e5f', '#2f5d3a', '#c9a227', '#5b3a6e', '#d9c7a3', '#283044', '#a4462f', '#e8dccb', '#3c6e71']
  const words = ['Night', 'Garden', 'River', 'Winter', 'House', 'Letters', 'Salt', 'Glass', 'Fox', 'Island', 'Summer', 'Shadow']
  const statuses = ['read', 'want', 'want', 'read', 'reading', 'want', 'read', 'paused', 'want', 'dnf']
  return Array.from({ length: n }, (_, i) => ({
    id: `demo-${i}`,
    title: `The ${words[i % words.length]} of ${words[(i * 7 + 3) % words.length]} ${i}`,
    authors: [`Author ${String.fromCharCode(65 + (i % 26))}. Writer${i % 17}`],
    color: colours[(i * 3) % colours.length],
    status: statuses[i % statuses.length],
    pages: 120 + ((i * 53) % 600),
    progress: (i % 10) / 10,
    language: i % 5 === 0 ? 'nl' : 'en',
    addedAt: 1_700_000_000_000 + i * 86_400_000,
    ...(i % 10 === 9 && { readCount: 1 }),
  }))
}

// runs in the page before the app: wraps the WebGL calls and counts them
function counters() {
  const c = {
    draws: 0,
    triangles: 0,
    frames: 0,
    // each animation frame once, however many callbacks ask for it (for the real time a frame takes)
    realFrames: 0,
    texAlloc: 0,
    texUpload: 0,
    geometry: 0,
    buffers: 0,
    textures: 0,
    lost: 0,
    contexts: 0,
  }
  window.__shelfCounters = c
  const raf = window.requestAnimationFrame.bind(window)
  let lastFrame = -1
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      c.frames++
      if (t !== lastFrame) c.realFrames++
      lastFrame = t
      cb(t)
    })
  const size = (s) => (s ? (s.videoWidth || s.naturalWidth || s.displayWidth || s.width || 0) * (s.videoHeight || s.naturalHeight || s.displayHeight || s.height || 0) : 0)
  const GL_TRIANGLES = 4
  // drawArrays(mode, first, count[, instances]), drawElements(mode, count, type, offset[, instances]), drawRangeElements(mode, start, end, count, …)
  const drawn = (name, a) => {
    c.draws++
    if (a[0] !== GL_TRIANGLES) return
    const arrays = name.startsWith('drawArrays')
    const vertices = arrays ? a[2] : name === 'drawRangeElements' ? a[3] : a[1]
    c.triangles += (vertices / 3) * (name.endsWith('Instanced') ? a[arrays ? 3 : 4] : 1)
  }
  const wrap = (proto, name, count) => {
    const orig = proto[name]
    if (!orig) return
    proto[name] = function (...a) {
      count(a)
      return orig.apply(this, a)
    }
  }
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!P) continue
    const p = P.prototype
    for (const d of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(p, d, (a) => drawn(d, a))
    // texImage2D(target, level, internalformat, width, height, border, format, type, pixels) or (…, format, type, source)
    wrap(p, 'texImage2D', (a) => (c.texAlloc += (a.length >= 8 ? a[3] * a[4] : size(a[5])) * 4))
    wrap(p, 'texStorage2D', (a) => (c.texAlloc += a[3] * a[4] * 4))
    // texSubImage2D(target, level, x, y, width, height, format, type, pixels) or (…, x, y, format, type, source)
    wrap(p, 'texSubImage2D', (a) => (c.texUpload += (a.length >= 8 ? a[4] * a[5] : size(a[6])) * 4))
    wrap(p, 'bufferData', (a) => (c.geometry += typeof a[1] === 'number' ? a[1] : (a[1]?.byteLength ?? 0)))
    wrap(p, 'createBuffer', () => c.buffers++)
    wrap(p, 'deleteBuffer', () => c.buffers--)
    wrap(p, 'createTexture', () => c.textures++)
    wrap(p, 'deleteTexture', () => c.textures--)
  }
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = getContext.call(this, type, ...rest)
    if (ctx && /webgl/.test(type) && !this.__counted) {
      this.__counted = true
      c.contexts++
      this.addEventListener('webglcontextlost', () => c.lost++)
    }
    return ctx
  }
}

const snap = (page) => page.evaluate(() => ({ ...window.__shelfCounters }))

async function window3s(page) {
  const a = await snap(page)
  await page.waitForTimeout(SECONDS * 1000)
  const b = await snap(page)
  const draws = b.draws - a.draws
  const frames = b.realFrames - a.realFrames
  return { draws, triangles: b.triangles - a.triangles, frames, perFrame: frames ? draws / frames : 0 }
}

/** BOOKS A: a mix of formats, so a run shows what CD cases, e-readers and hardcovers cost. */
function withFormats(list) {
  if (FORMATS !== 'mixed') return list
  return list.map((b, i) =>
    i % 4 === 0
      ? { ...b, formats: ['storytel'], minutes: 200 + ((i * 37) % 900) }
      : i % 7 === 0
        ? { ...b, formats: ['ebook'] }
        : i % 5 === 0
          ? { ...b, formats: ['hardcover'] }
          : i % 9 === 0
            ? { ...b, year: 1890 }
            : { ...b, formats: ['paperback'] },
  )
}

/** Every 10th book posed, so a run shows what a handful of poses costs (T-0052). */
function withPoses(list, pose) {
  if (pose === 'none') return list
  return list.map((b, i) => (i % 10 === 0 ? { ...b, pose } : b))
}

/** With --date: the first demo book read a little on 1 to 24 December 2026 (every Advent door open by the 24th). */
function withAdvent(list) {
  if (!DATE) return list
  const log = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, 0.01]))
  return list.map((b, i) => (i === 0 ? { ...b, readingLog: log } : b))
}

/** Pins the browser's clock to an hour of 23 November 2026, so day and night can be measured. */
function pinClock({ hour, date }) {
  const [y, m, d] = (date ?? '2026-11-23').split('-').map(Number)
  const fixed = new Date(y, m - 1, d, hour, 0, 0).getTime()
  const offset = fixed - Date.now()
  const Real = Date
  // eslint-disable-next-line no-global-assign
  Date = class extends Real {
    constructor(...a) {
      super(...(a.length ? a : [Real.now() + offset]))
    }
    static now() {
      return Real.now() + offset
    }
  }
}

/** A demo town for the weather window: a made-up name, its weather seeded, so nothing is fetched. */
const DEMO_TOWN = { name: 'Demo Town', country: 'Nowhere', lat: 50, lon: 5 }

async function run(browser, { view, books, detailed, pose, extras, cosy, nudges }) {
  const context = await browser.newContext(VIEWPORTS[view])
  const off = { readingCorner: false, dayNight: false, plant: false, seasonal: false }
  const cosyRoom =
    cosy === 'on'
      ? { weatherWindow: true, weatherTown: DEMO_TOWN, mug: true, frames: true, fireplace: true }
      : cosy === 'off'
        ? { weatherWindow: false, mug: false, frames: false, fireplace: false }
        : {}
  const nudgesOff = { readingGlow: false, seriesGaps: false, readingSpot: false }
  const room0 =
    detailed === 'off' || extras === 'off' || cosy
      ? { detailedBooks: detailed !== 'off' ? true : false, ...(extras === 'off' ? off : {}), ...cosyRoom }
      : detailed === 'on'
        ? { detailedBooks: true }
        : null
  const room = nudges === 'off' ? { ...(room0 ?? {}), ...nudgesOff } : room0
  if (CLOCK !== null) await context.addInitScript(pinClock, { hour: CLOCK, date: DATE })
  await context.addInitScript(
    ({ list, room, rain, rated }) => {
      if (rated) {
        // a demo cover, painted here (never fetched), on every 10th book, rated 5
        const c = document.createElement('canvas')
        c.width = 300
        c.height = 450
        const g = c.getContext('2d')
        g.fillStyle = '#5b3a6e'
        g.fillRect(0, 0, 300, 450)
        g.fillStyle = '#f5ecd9'
        g.fillRect(30, 60, 240, 90)
        const cover = c.toDataURL('image/jpeg', 0.8)
        list = list.map((b, i) => (i % 10 === 4 ? { ...b, status: 'read', rating: 5, coverUrl: cover } : b))
      }
      localStorage.setItem('hannas-reading-list:v1', JSON.stringify(list))
      if (room) localStorage.setItem('hannas-reading-list:room', JSON.stringify(room))
      else localStorage.removeItem('hannas-reading-list:room')
      // fresh rain in the demo town, so the window shows rain without asking Open-Meteo
      if (rain) localStorage.setItem('hannas-reading-list:weather', JSON.stringify({ sky: 'rain', day: false, tempC: 6, at: Date.now(), lat: rain.lat, lon: rain.lon }))
      else localStorage.removeItem('hannas-reading-list:weather')
    },
    { list: withAdvent(withPoses(withFormats(demoBooks(books)), pose)), room, rain: cosy === 'on' ? DEMO_TOWN : null, rated: !!cosy },
  )
  await context.addInitScript(counters)
  const page = await context.newPage()
  await page.goto(URL)
  await page.waitForSelector('canvas', { timeout: 60_000 })
  // let the shelf build, paint its spines and settle
  await page.waitForTimeout(6000)
  const shelf = await window3s(page)
  const totals = await snap(page)
  const note = await page.locator('.shelf-error').count()
  if (SHOT) await page.screenshot({ path: `${SHOT}/${LABEL}-${view}-${books}-${DATE ?? 'nov23'}-${CLOCK ?? 'now'}.png` })
  // a first-visit pop-up can sit over the tab: the shelf numbers above are what count
  await page.getByRole('button', { name: 'Dashboard' }).first().click({ timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(1000)
  const behind = await window3s(page)
  await context.close()
  return {
    label: LABEL,
    view,
    books,
    detailed,
    pose,
    extras,
    nudges,
    ...(cosy && { cosy }),
    ...(CLOCK !== null && { clock: CLOCK }),
    ...(DATE && { date: DATE }),
    drawsPerFrame: Math.round(shelf.perFrame * 10) / 10,
    trianglesPerFrame: Math.round(shelf.triangles / (shelf.frames || 1)),
    msPerFrame: Math.round((SECONDS * 1000) / (shelf.frames || 1)),
    drawsPer3s: Math.round((shelf.draws * 3) / SECONDS),
    frames: shelf.frames,
    pictureMB: +(totals.texAlloc / 1e6).toFixed(2),
    pictureUploadMB: +(totals.texUpload / 1e6).toFixed(2),
    geometryMB: +(totals.geometry / 1e6).toFixed(3),
    liveBuffers: totals.buffers,
    liveTextures: totals.textures,
    contextsLost: totals.lost,
    note: note > 0,
    drawsBehindDashboard: behind.draws,
  }
}

// run only when called as a script, so the demo books can be imported elsewhere
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()

async function main() {
  const browser = await chromium.launch({
    channel: args.channel ?? 'chrome',
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const results = []
  try {
    for (const view of VIEWS)
      for (const books of BOOKS)
        for (const detailed of DETAILED)
          for (const pose of POSES)
            for (const extras of EXTRAS)
              for (const nudges of NUDGES)
              for (const cosy of COSY) {
                const r = await run(browser, { view, books, detailed, pose, extras, cosy, nudges })
                results.push(r)
                console.log(JSON.stringify(r))
              }
  } finally {
    await browser.close()
  }
  console.table(results)
  if (args.json) writeFileSync(args.json, JSON.stringify(results, null, 2))
}

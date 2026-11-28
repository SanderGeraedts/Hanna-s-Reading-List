#!/usr/bin/env node
// T-0140: the shelf at phone size (390x844) with demo books only, the clock pinned
// to an hour, on every wood and wallpaper asked for. Never a real shelf (G-0019):
//
//   pnpm run build && pnpm run preview --port 3140     (no POCKETBASE_URL)
//   node docs/tasks/T-0140-screens/shoot.mjs --label=after --clock=21
//
// Options: --url=http://localhost:3140 --label=after --clock=21 --woods=walnut,ebony
//          --wallpapers=lavender,midnight --out=docs/tasks/T-0140-screens
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = 'true'] = a.replace(/^--/, '').split('=')
    return [k, v]
  }),
)
const URL = args.url ?? 'http://localhost:3140'
const LABEL = args.label ?? 'after'
const CLOCK = Number(args.clock ?? 21)
const WOODS = (args.woods ?? 'walnut,ebony').split(',')
const WALLPAPERS = (args.wallpapers ?? 'lavender,midnight').split(',')
const OUT = args.out ?? join('docs', 'tasks', 'T-0140-screens')

/**
 * Demo books in the dark spines of her screenshot, in this order on every shelf:
 * deep red, brown, dark green and navy, with a few lighter ones between them.
 */
const COLOURS = ['#7a2e2e', '#8a5a2b', '#2f5d46', '#1d2a44', '#d9c7a3', '#6b4c8a', '#3d3d3d', '#a0522d', '#1f5f6b', '#2e4a7a']
const WORDS = ['Night', 'Garden', 'River', 'Winter', 'House', 'Letters', 'Salt', 'Glass', 'Fox', 'Island', 'Summer', 'Shadow']
function books(n) {
  return Array.from({ length: n }, (_, i) => ({
    id: `demo-${i}`,
    title: `The ${WORDS[i % WORDS.length]} of ${WORDS[(i * 7 + 3) % WORDS.length]}`,
    authors: [`Author ${String.fromCharCode(65 + (i % 26))}. Writer${i % 17}`],
    color: COLOURS[i % COLOURS.length],
    status: i % 4 === 0 ? 'read' : 'want',
    pages: 220 + ((i * 53) % 400),
    addedAt: 1_700_000_000_000 + i * 86_400_000,
  }))
}

/** Pins the browser's clock to an hour of 23 November 2026, as measure-shelf does. */
function pinClock(hour) {
  const fixed = new Date(2026, 10, 23, hour, 0, 0).getTime()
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

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--ignore-gpu-blocklist'] })
for (const wood of WOODS)
  for (const wallpaper of WALLPAPERS) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    await context.addInitScript(pinClock, CLOCK)
    await context.addInitScript(
      ({ list, room }) => {
        localStorage.setItem('hannas-reading-list:v1', JSON.stringify(list))
        localStorage.setItem('hannas-reading-list:room', JSON.stringify(room))
      },
      { list: books(60), room: { wood, wallpaper, dayNight: true } },
    )
    const page = await context.newPage()
    await page.goto(URL)
    await page.waitForSelector('canvas', { timeout: 60_000 })
    await page.waitForTimeout(7000)
    const file = join(OUT, `${LABEL}-${String(CLOCK).padStart(2, '0')}00-${wood}-${wallpaper}.png`)
    await page.screenshot({ path: file })
    console.log(file)
    await context.close()
  }
await browser.close()

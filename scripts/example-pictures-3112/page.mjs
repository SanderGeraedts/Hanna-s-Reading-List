// The running app with made-up books, for the example pictures of 31 December 2026 (T-0277, T-0301, T-0280).
// Never a real shelf: a browser of its own, filled here, on the local dev server (port 3430).
import { chromium } from 'playwright'
export const URL_ = process.env.URL ?? 'http://localhost:3430'
const GPU = ['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
export const TODAY = '2026-12-31'
const words = ['Night', 'Garden', 'River', 'Winter', 'House', 'Letters', 'Salt', 'Glass', 'Fox', 'Island', 'Summer', 'Shadow']
const colours = ['#7b2d26', '#1f4e5f', '#2f5d3a', '#c9a227', '#5b3a6e', '#d9c7a3', '#283044', '#a4462f', '#c98f9b', '#3c6e71']
export function books(n = 64) {
  const read = Array.from({ length: n }, (_, i) => {
    const day = Math.round(((i + 1) / (n + 1)) * 330)
    const end = new Date(Date.UTC(2026, 0, 3 + day)).toISOString().slice(0, 10)
    const start = new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10)
    return {
      id: `demo-${i}`, title: `The ${words[i % 12]} of ${words[(i * 7 + 3) % 12]}`, authors: ['Demo Author'], color: colours[(i * 3) % 10], status: 'read', pages: 140 + ((i * 53) % 620),
      genres: [['Fantasy'], ['Romance'], ['Classic']][i % 3], rating: 3 + (i % 3), readCount: 1, started: [start], finished: [end], ratingAsked: end, readingLog: { [start]: 0.5, [end]: 0.5 }, progress: 1,
      ...(i % 6 === 2 && { sleepRead: true }), ...(i % 9 === 4 && { series: 'Tide Tales', seriesIndex: (i - 4) / 9 + 1 }), ...(i > 20 && i < 25 && { readingLog: Object.fromEntries(Array.from({ length: 9 }, (_, k) => [new Date(Date.UTC(2026, 0, 3 + day - k)).toISOString().slice(0, 10), 0.11])) }), addedAt: 1_700_000_000_000 + i * 86_400_000,
    }
  })
  const pile = Array.from({ length: 14 }, (_, i) => ({ id: `want-${i}`, title: `A ${words[(i * 5) % 12]} Tale`, authors: ['Demo Author'], color: colours[(i * 7) % 10], status: 'want', pages: 200 + i * 20, addedAt: 1_690_000_000_000 + i * 86_400_000 }))
  return [...read, ...pile]
}
export async function open({ w = 1280, h = 900, view, query = '', storage = {}, list = books(), time = `${TODAY}T11:00:00`, dpr = 1, night = 'off', preview = 'cream', room = {}, gpu = false }) {
  const browser = await chromium.launch({ headless: true, args: gpu ? GPU : [] }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args: gpu ? GPU : [] }))
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 600, hasTouch: w < 600 })
  await ctx.addInitScript(([b, more, night_, room_]) => {
    localStorage.setItem('hannas-reading-list:v1', JSON.stringify(b))
    localStorage.setItem('hannas-reading-list:room', JSON.stringify({ wallpaper: 'lavender', night: night_, decorVersion: 2, ...room_ }))
    localStorage.setItem('hannas-reading-list:goal:local:2026', '40')
    for (const [k, v] of Object.entries(more)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
  }, [list, storage, night, room])
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date(time) })
  await page.goto(`${URL_}/?view=${view}&preview=${preview}${query}`)
  await page.waitForTimeout(3500)
  // the notes a first visit brings
  for (let i = 0; i < 4; i++) {
    const x = page.locator('[role=dialog] button[aria-label*="lose"], .toast button').first()
    if (!(await x.count())) break
    await x.click({ timeout: 800 }).catch(() => {})
    await page.waitForTimeout(300)
  }
  return { browser, page }
}

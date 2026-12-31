// The Aquarium page with toys in the tank: node aquarium.mjs <folder>. The page, its words and places are the app's own.
import { mkdirSync } from 'node:fs'
import { books, open } from './page.mjs'
import { studio } from './render.mjs'
const out = process.argv[2], only = process.argv[3]
mkdirSync(out, { recursive: true })
export const s = await studio()
const kept = new Map()
export const pic = async (...a) => { const k = JSON.stringify(a); if (!kept.has(k)) kept.set(k, await s.url(...a)); return kept.get(k) }
export async function dress(page, night) {
  const fish = await page.evaluate(() => [...document.querySelectorAll('.aq-fish')].map((b) => {
    const art = b.querySelector('.aq-svg'), key = Object.keys(art).find((k) => k.startsWith('__reactFiber'))
    let f = art[key]; while (f && !f.memoizedProps?.kind) f = f.return
    const { kind, body, fin, accent, resting } = f.memoizedProps
    return { kind, c: { body, fin, accent }, resting }
  }))
  const pics = []
  for (const f of fish) pics.push(await pic('fish', f.kind, f.c, f.resting ? { closed: true } : {}))
  const things = await page.evaluate(() => ({ plants: [...document.querySelectorAll('.aq-plant')].map((p) => +p.dataset.month), night: [...document.querySelectorAll('.aq-nplant')].map((p) => +p.dataset.nightMonth), shells: document.querySelectorAll('.aq-shell').length, stars: document.querySelectorAll('.aq-star').length }))
  const t = { plants: [], night: [], shells: [], stars: [] }
  for (const m of things.plants) t.plants.push(await pic('tankThing', 'plant', m))
  for (const m of things.night) t.night.push(await pic('tankThing', 'night', m))
  for (let i = 0; i < things.shells; i++) t.shells.push(await pic('tankThing', 'shell', i))
  for (let i = 0; i < things.stars; i++) t.stars.push(await pic('tankThing', 'star', i))
  Object.assign(t, { chest: await pic('tankThing', 'chest', 0), castle: await pic('tankThing', 'castle', 0), diver: await pic('tankThing', 'diver', 0), sand: await pic('sand', 14, 160) })
  await page.evaluate(({ pics, t }) => {
    const img = (src, css) => Object.assign(document.createElement('img'), { src, style: css })
    document.querySelectorAll('.aq-fish').forEach((b, i) => { const a = b.querySelector('.aq-svg'); a.style.visibility = 'hidden'; const w = a.parentElement; w.style.position = 'relative'; w.append(img(pics[i], `position:absolute;left:50%;top:50%;width:${innerWidth < 600 ? 128 : 150}%;transform:translate(-50%,-50%);max-width:none` + (b.classList.contains('sleepy') ? ';filter:drop-shadow(0 0 5px rgba(255,255,255,.75))' : ''))) })
    const put = (sel, list, w) => document.querySelectorAll(sel).forEach((e, i) => { e.replaceChildren(img(Array.isArray(list) ? list[i] : list, `display:block;width:${w}px;max-width:none;margin-left:-${w / 2}px;transform:translateX(50%)`)) })
    put('.aq-plant', t.plants, 56); put('.aq-nplant', t.night, 42); put('.aq-shell', t.shells, 44); put('.aq-star', t.stars, 48); put('.aq-chest', t.chest, 104); put('.aq-castle', t.castle, innerWidth < 600 ? 84 : 116); document.querySelector('.aq-castle')?.style.setProperty('right', innerWidth < 600 ? '6%' : '4.5%'); put('.aq-diver', t.diver, 76)
    document.querySelectorAll('.aq-sand').forEach((e) => { e.style.display = 'none'; const i = img(t.sand, 'position:absolute;left:0;right:0;bottom:-16px;width:100%;min-width:900px;pointer-events:none'); e.after(i) })
  }, { pics, t })
  // the build keeps them a little apart as they swim (swimStep); here a still does it once
  await page.evaluate(() => {
    const spots = [...document.querySelectorAll('.aq-fish-spot')].map((e) => { const r = e.querySelector('.aq-fish').getBoundingClientRect(); return { e, x: r.x + r.width / 2, y: r.y + r.height / 2, x0: r.x + r.width / 2, y0: r.y + r.height / 2, r: r.width * 0.62, low: e.classList.contains('aq-glow-spot') } })
    const box = document.querySelector('.aq-tank').getBoundingClientRect()
    for (let n = 0; n < 240; n++) {
      for (const a of spots) for (const b of spots) { if (a === b) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 1.25, d = Math.hypot(dx, dy) || 1, m = a.r + b.r; if (d < m) { const k = ((m - d) / d) * 0.12; a.x -= dx * k; a.y -= dy * k * 0.8; b.x += dx * k; b.y += dy * k * 0.8 } }
      for (const a of spots) { a.x = Math.min(box.right - a.r * 1.3, Math.max(box.left + a.r * 1.3, a.x)); a.y = a.low ? Math.min(box.bottom - 100, Math.max(box.top + box.height * 0.6, a.y)) : Math.min(box.bottom - 130, Math.max(box.top + a.r, a.y)) }
    }
    for (const a of spots) a.e.style.translate = `${a.x - a.x0}px ${a.y - a.y0}px`
  })
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))))
}
if (process.argv[1].endsWith('aquarium.mjs')) try {
  for (const [name, o] of [['aquarium-1280', { h: 1000 }], ['aquarium-390', { w: 390, h: 844, dpr: 2 }]]) {
    if (only && !name.includes(only)) continue
    const { browser, page } = await open({ view: 'aquarium', list: books(44), ...o })
    await page.waitForSelector('.aq-fish', { timeout: 60000 })
    await dress(page)
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${out}/vil-${name}-3112.jpg`, quality: 90, type: 'jpeg' })
    await browser.close()
  }
} finally { await s.close() }

// The walled garden's page with areas: node garden.mjs <folder> [part of a name]. The page around it is the app's own.
import { readFileSync } from 'node:fs'
import { books, open } from './page.mjs'
import { studio } from './render.mjs'
const [, , out, only] = process.argv
const NAMES = { walled: 'Walled garden', orchard: 'Orchard', pond: 'Pond', meadow: 'Meadow' }
// what stands where: x from the middle, z to the front, in units
const HALF = {
  walled: [['f5', -2.7, -2.35], ['pergola', 2.75, -1.95], ['s4', 0, 0.55], ['b1', -3.9, 0.0], ['f5', 2.2, 2.2], ['e2', 3.75, 0.75], ['t4', -2.75, 1.95], ['b1', 3.95, 3.0], ['e2', -1.2, 3.3]],
  orchard: [['t4', -3.35, -1.35], ['treehouse', 0.2, -1.15], ['t4', 3.3, -1.0], ['beehouse', -1.55, 1.75], ['b1', 1.75, 1.3], ['e2', 1.1, 3.0], ['e2', -3.95, 1.0], ['t4', 3.5, 2.75], ['b1', -3.0, 3.2]],
  pond: [['duckpond', -3.4, 3.0], ['pergola', 0.1, -2.7], ['s4', 3.65, 1.9], ['b1', -3.3, -2.6], ['f5', 3.8, -2.0], ['e2', 1.45, 2.95], ['f5', -3.95, 0.35], ['e2', -1.35, 3.1]],
  meadow: [['coop', -3.0, -1.75], ['beehouse', 2.6, -1.6], ['t4', 3.3, 1.3], ['b1', -1.35, 0.35], ['e2', -3.55, 0.75], ['f5', -2.65, 2.55], ['b1', 1.35, 0.1], ['e2', -0.5, 2.1], ['b1', 1.9, 3.1]],
}
const TALL = { // the phone's own, taller picture: the same things, the places stretched
  w: 7.2, h: 7.6, d: 11.4, x: 0.72, z: 1.2 }
const BOARD = ['f3', 'f0', 's1', '', 't2', 'e0', 'f1', 's2', 'f0', 'b0', '', 't0', 's0', 't1', '', 'f2', 'e1', 's0', '', 'f4', 't3', 's3', 'f1', '', 'b1', '', 't0', 'e0', '', 'f3']
const COS = Math.cos((32 * Math.PI) / 180), SIN = Math.sin((32 * Math.PI) / 180), LOW = 1.35
const s = await studio()
const things = new Map(), areas = new Map()
const pic = async (c) => { if (!things.has(c)) things.set(c, await s.url('thing', c)); return things.get(c) }
const back = async (n, tall) => { const k = n + tall; if (!areas.has(k)) areas.set(k, tall ? await s.url('area', n, TALL.w, TALL.h, TALL.d, 150) : await s.url('area', n, 10, 6.5, 8.6, 144)); return areas.get(k) }
/** an area as the page can build it: one picture behind, a picture per thing, the nearest on top */
async function scene(n, { tall = false, list = HALF[n] } = {}) {
  const W = tall ? TALL.w : 10, H = tall ? TALL.h : 6.5, k = tall ? 0.8 : 1
  let html = `<img src="${await back(n, tall)}" style="position:absolute;inset:0;width:100%;height:100%">`
  for (const [c, x0, z0, more = ''] of [...list].sort((a, b) => a[2] - b[2])) {
    const p = await pic(c), x = x0 * (tall ? TALL.x : 1), z = z0 * (tall ? TALL.z : 1)
    const left = 50 + ((x - (p.w * k) / 2) / W) * 100, top = 50 + ((LOW * COS + z * SIN - p.foot * p.h * k) / H) * 100
    html += `<img data-code="${c}" src="${p.url}" style="position:absolute;left:${left}%;top:${top}%;width:${((p.w * k) / W) * 100}%;${more}">`
  }
  return `<div style="position:relative;width:100%;height:100%;overflow:hidden">${html}</div>`
}
const arrow = (d, on) => `<button type="button" class="btn" style="flex:none;width:44px;height:44px;padding:0;border-radius:50%;font-size:22px;line-height:1${on ? ';outline:3px solid #7b56b3;outline-offset:2px' : ''}">${d < 0 ? '‹' : '›'}</button>`
const tabs = (now, closed = [], on, small) => `<div class="chips" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${small ? '' : arrow(-1)}${Object.entries(NAMES).map(([k, n]) => closed.includes(k) ? `<span class="muted small-text" style="align-self:center;padding:0 6px">${n}: still closed</span>` : `<button type="button" class="btn${k === now ? ' primary' : ''}" aria-pressed="${k === now}">${n}</button>`).join('')}${small ? '' : arrow(1, on)}</div>`
const frame = (inner, tall) => `<div style="position:relative;width:100%;aspect-ratio:${tall ? `${TALL.w}/${TALL.h}` : '10/6.5'};border-radius:18px;overflow:hidden">${inner}</div>`
async function shot(name, inner, o = {}, after) {
  if (only && !name.includes(only)) return
  const list = books(80).map((b) => { if (!b.finished) return b; const m = (d) => new Date(Date.parse(d) + 29 * 86400000).toISOString().slice(0, 10); const f = m(b.finished[0]), a = m(b.started[0]); return { ...b, started: [a], finished: [f], ratingAsked: f, readingLog: { [a]: 0.5, [f]: 0.5 } } })
  const garden = { s: 5, o: 13, g: BOARD.map((c) => c || '--').join(''), p: [] }
  const { browser, page } = await open({ view: 'games', query: '&game=garden', h: 900, dpr: 1.5, list, ...o, storage: { 'hannas-reading-list:own-challenges:local': [{ id: 'extras', kind: 'extras', name: 'Extras', target: 1, rule: 'any', year: 2026, garden }] } })
  await page.waitForSelector('.wg-play', { timeout: 60000 })
  const cells = []
  for (const c of BOARD) cells.push(c ? (await pic(c)).url : null)
  await page.evaluate(({ cells, inner }) => {
    document.querySelectorAll('.wg-cell').forEach((c, i) => { if (cells[i] && c.querySelector('svg')) { c.style.position = 'relative'; c.innerHTML = `<img src="${cells[i]}" style="width:100%;height:100%;object-fit:contain;transform:scale(1.12);display:block">` } })
    document.querySelector('.wg-garden').innerHTML = inner
    document.querySelector('.wg-garden').style.justifyItems = 'stretch'
  }, { cells, inner })
  if (after) await after(page)
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${out}/${name}-3112.jpg`, quality: 88, type: 'jpeg' })
  await browser.close()
  console.log(name)
}
const want = (n) => !only || n.includes(only)
try {
  for (const n of Object.keys(NAMES)) if (want(`gar-${n}-1280`)) await shot(`gar-${n}-1280`, frame(await scene(n)) + tabs(n))
  if (want('gar-switch-1280')) await shot('gar-switch-1280', frame(`<div style="position:absolute;inset:0;width:200%;display:flex;gap:10px;transform:translateX(-27%);background:#fbf3e4"><div style="width:50%;height:100%">${await scene('orchard')}</div><div style="width:50%;height:100%">${await scene('pond')}</div></div>`) + tabs('pond', ['meadow'], true) + '<p class="small-text" style="margin:0">The meadow opens when 7 more things stand in the pond.</p>')
  if (want('gar-grow-1280')) {
    const list = [...HALF.orchard.filter(([c, x]) => !(c === 'beehouse' || (c === 'b1' && x < 0))), ['b1', -1.5, 1.75], ['b1', -1.12, 1.45, 'filter:drop-shadow(0 6px 5px rgba(60,40,50,.35));transform:translateY(-14px) rotate(4deg);']]
    const p = await pic('beehouse')
    const ask = `<div role="dialog" style="position:absolute;left:43%;top:44%;width:322px;z-index:6;background:#fcf3e4;border-radius:18px;padding:16px 18px;box-shadow:0 8px 24px rgba(50,35,60,.32);display:grid;grid-template-columns:104px 1fr;gap:4px 12px;color:#2d2038"><img src="${p.url}" style="width:112px;margin:-10px 0 0 -8px;grid-row:1/3"><strong style="font:800 18px/1.25 'Nunito Round',ui-rounded,sans-serif">Grow these together?</strong><span style="font-size:14px;line-height:1.4">Two hives become one bee house. They can't be parted again.</span><span style="grid-column:1/3;display:flex;gap:8px;margin-top:6px"><button type="button" class="btn primary">Yes, grow them</button><button type="button" class="btn">Keep both</button></span></div>`
    await shot('gar-grow-1280', frame((await scene('orchard', { list })) + ask) + tabs('orchard', ['meadow']))
  }
  if (want('gar-pond-390')) await shot('gar-pond-390', frame(await scene('pond', { tall: true }), true) + tabs('pond', [], false, true), { w: 390, h: 844, dpr: 2 }, (page) => page.evaluate(() => { document.querySelector('.wg-garden').scrollIntoView({ block: 'end' }); scrollBy(0, 90) }))
} finally { await s.close() }

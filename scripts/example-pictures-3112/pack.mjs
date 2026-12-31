// Packing's board with toys: node pack.mjs <folder> [part of a name]. The page and the box are the app's own.
import { books, open } from './page.mjs'
import { studio } from './render.mjs'
const [, , out, only] = process.argv
const COVERS = ['#d98f86', '#86a8c4', '#97b58a', '#e0b45f', '#a68cc0', '#6f9d9a', '#cf7f95', '#c08a62']
const list = books(96).map((b, i) => { if (!b.finished) return { ...b, color: COVERS[i % 8] }; const m = (d) => new Date(Date.parse(d) + 24 * 86400000).toISOString().slice(0, 10), f = m(b.finished[0]), a = m(b.started[0]); return { ...b, color: COVERS[(i * 3) % 8], started: [a], finished: [f], ratingAsked: f, readingLog: { [a]: 0.5, [f]: 0.5 } } })
const s = await studio(), pics = new Map()
const pic = async (...a) => { const k = a.join(); if (!pics.has(k)) pics.set(k, await s.url('part', ...a)); return pics.get(k) }
async function shot(name, tricky, month, o = {}, leave = 6) {
  if (only && !name.includes(only)) return
  const first = await open({ view: 'games', query: '&game=pack', list })
  const { books: mine, ...box } = await first.page.evaluate(async ([list, month, tricky, leave]) => {
    const p = await import('/src/lib/packing.ts'), need = tricky ? ['bookmark', 'mug', 'teacup', 'globe', 'book'] : ['bookmark', 'mug', 'candle', 'book']
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    // made-up page counts until the month's box holds one of each toy
    let box, best = -99, books
    for (let t = 0; t < 20000 && best < need.length; t++) {
      const n = 5 + Math.floor(r() * 5), tried = p.booksOfMonth(list, month).slice(0, n).map((b, i) => ({ ...b, id: 'd' + t + '-' + i, pages: 150 + Math.floor(r() * 420) }))
      const q = p.makeBox(tried, month, { tricky }), score = need.filter((k) => q.pieces.some((x) => x.kind === k)).length - (q.h > 8 || q.w > 11 ? 3 : 0) - (q.blocked?.length > 16 ? 0.5 : 0)
      if (score > best) { best = score; box = q; books = tried }
    }
    // packed from the bottom; the last ones, one of each kind first, still lie on the table
    const bottom = (q) => box.solution[q.id].y + q.h, order = [...box.pieces].sort((a, b) => bottom(b) - bottom(a)).reverse()
    const kinds = new Set(), table = new Set(); for (const q of order) if (table.size < leave && !kinds.has(q.kind)) { kinds.add(q.kind); table.add(q.id) } for (const q of order) if (table.size < leave) table.add(q.id)
    const placed = {}; for (const q of box.pieces) if (!table.has(q.id)) placed[q.id] = box.solution[q.id]
    return { ...box, placed, best, books, key: p.progressKey(month, tricky) }
  }, [list, month, tricky, leave])
  await first.browser.close()
  const { browser, page } = await open({ view: 'games', query: '&game=pack', h: 1100, dpr: 1.5, ...o, list: [...list.filter((b) => !b.finished?.[0]?.startsWith(month)), ...mine], storage: { 'hannas-reading-list:pack-progress': { [box.key]: box.placed } } })
  await page.waitForSelector('.pk-month', { timeout: 60000 })
  await page.locator('.pk-month', { hasText: { '2026-11': 'November', '2026-10': 'October' }[month] }).getByRole('button').click()
  await page.waitForSelector('.pk-svg')
  const shown = []
  for (const p of box.pieces) { const r = box.placed[p.id] ? false : !!box.startTurned[p.id], w = r ? p.h : p.w, h = r ? p.w : p.h; shown.push({ w, h, fragile: p.fragile, upright: p.upright, url: await pic(p.kind, w, h, p.colour, p.accent ?? null) }) }
  const extra = { lamp: box.lamp && (await pic('lamp', 2, 2)), divider: await pic('divider', 1, 1) }
  await page.evaluate(({ shown, extra, lampAt }) => {
    const C = 24, NS = 'http://www.w3.org/2000/svg', el = (n, a, to) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); to?.append(e); return e }
    const svg = document.querySelector('.pk-svg'), defs = svg.querySelector('defs')
    defs.insertAdjacentHTML('beforeend', '<linearGradient id="card" x2="0" y2="1"><stop stop-color="#e6bd8d"/><stop offset="1" stop-color="#cf9f6e"/></linearGradient><linearGradient id="inside" x2="0" y2="1"><stop stop-color="#e3c194"/><stop offset=".16" stop-color="#f3dcb8"/><stop offset="1" stop-color="#f7e5c8"/></linearGradient><filter id="lift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" flood-color="#50301e" flood-opacity=".32"/></filter>')
    const crate = svg.querySelector(':scope > rect'); crate.setAttribute('fill', 'url(#card)'); crate.setAttribute('rx', 9); crate.style.filter = 'url(#lift)'
    const inner = svg.querySelector('.pk-box > rect'); inner.setAttribute('fill', 'url(#inside)'); inner.setAttribute('rx', 3)
    svg.querySelectorAll('.pk-blocked').forEach((r) => { el('image', { href: extra.divider, x: r.getAttribute('x'), y: r.getAttribute('y'), width: C, height: C }, r.parentNode); r.remove() })
    const L = svg.querySelector('.pk-lamp'); if (L) { const r = L.querySelector('rect'), x = +r.getAttribute('x'), y = +r.getAttribute('y'); L.replaceChildren(); el('image', { href: extra.lamp, x, y, width: 2 * C, height: 2 * C }, L) }
    svg.querySelectorAll('.pk-piece').forEach((g, i) => { const p = shown[i]; [...g.children].slice(1).forEach((c) => c.remove()); el('image', { href: p.url, width: p.w * C, height: p.h * C, preserveAspectRatio: 'none', filter: 'url(#lift)' }, g)
      // the signs stay crisp, on a small paper tag
      if (p.fragile) { const t = el('g', { transform: `translate(${p.w * C - 13} 0)` }, g); el('rect', { width: 13, height: 13, rx: 3.5, fill: '#fffaf0', stroke: '#c0446a', 'stroke-width': 0.7 }, t); el('path', { d: 'M4 2.5 h5 q0 3.6 -2.5 4.4 v3.2 M4 2.5 q0 3.6 2.5 4.4 M4.6 10.4 h3.8', fill: 'none', stroke: '#c0446a', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, t) }
      if (p.upright) el('path', { d: `M${p.w * C / 2} ${p.h * C - 2.5} v-6.5 m-2.7 2.7 l2.7 -2.7 l2.7 2.7`, fill: 'none', stroke: '#fffaf0', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g) })
  }, { shown, extra, lampAt: box.lamp })
  await page.waitForTimeout(700)
  if ((o.w ?? 1280) < 600) { await page.locator('.pk-piece').nth(0).evaluate(() => { const r = document.querySelector('.pk-svg').getBoundingClientRect(); let e = document.querySelector('.pk-svg'); while (e && !(e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; (e ?? document.scrollingElement).scrollTop += r.bottom - innerHeight - 260 }) }
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/${name}-3112.jpg`, quality: 88, type: 'jpeg' })
  await browser.close(); console.log(name, box.w, box.h, box.best, box.pieces.map((p) => p.kind).join(' '))
}
try { await shot('pack-tricky-1280', true, '2026-11'); await shot('pack-cosy-390', false, '2026-10', { w: 390, h: 844, dpr: 2 })
  if (!only || 'pack-things'.includes(only)) {
    // every thing on its own, at the size of the board
    const all = [['book', 4, 1, '#cf7f95'], ['book', 4, 2, '#86a8c4'], ['mug', 2, 2, '#f4b6cf'], ['candle', 1, 2, '#fbe3a1'], ['book', 1, 4, '#97b58a'], ['book', 2, 4, '#e0b45f'], ['book', 4, 3, '#a68cc0'], ['bookmark', 4, 1, '#c8b1ee'], ['bookmark', 1, 4, '#c8b1ee'], ['candle', 2, 1, '#fbe3a1'], ['teacup', 2, 2, '#bfe3d6'], ['globe', 1, 2, '#cfe7f2'], ['lamp', 2, 2, '#ffffff']]
    let html = ''; for (const [k, w, h, c] of all) html += `<img src="${await pic(k, w, h, c, null)}" style="width:${w * 54}px;height:${h * 54}px;filter:drop-shadow(0 3px 3px rgba(80,48,30,.32))">`
    const { browser, page } = await open({ view: 'games', query: '&game=pack', list })
    await page.setViewportSize({ width: 960, height: 660 }); await page.setContent(`<body style="margin:0;padding:28px;background:#f6eee2;display:flex;flex-wrap:wrap;gap:26px;align-items:center">${html}</body>`); await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/pack-things.png` }); await browser.close()
  } } finally { await s.close() }

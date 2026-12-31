// The bookshop with toy customers: node shop.mjs <folder>
import { books, open } from './page.mjs'
import { studio } from './render.mjs'
const out = process.argv[2]
const list = books(80).map((b) => { if (!b.finished) return b; const m = (d) => new Date(Date.parse(d) + 29 * 86400000).toISOString().slice(0, 10); const f = m(b.finished[0]), s = m(b.started[0]); return { ...b, started: [s], finished: [f], ratingAsked: f, readingLog: { [s]: 0.5, [f]: 0.5 } } })
const s = await studio()
const COAT = ['#7f95b5', '#a591bb', '#93ac8c', '#bd987a']
const animals = [['fox', 1, { coat: COAT[0], step: 1 }, 0.9], ['rabbit', 0, { coat: COAT[1], hold: '#b85a3a' }, -0.35], ['bear', 0, { coat: COAT[2], wave: 1 }, 0.35], ['cat', 1, { coat: COAT[3], hold: '#3f6b8a', step: 0.7 }, 0.8]]
const people = [[0, { step: 1 }, 0.9], [1, { hold: '#b85a3a' }, -0.35], [2, {}, 0.35], [3, { hold: '#3f6b8a', step: 0.7 }, 0.8]]
try {
  const cat = await s.url('cat', 240)
  for (const [name, o, kind] of [['vil-shop-animals-1280', { h: 900, dpr: 1.5 }, 'a'], ['vil-shop-people-1280', { h: 900, dpr: 1.5 }, 'p']]) {
    const pics = []
    for (const c of kind === 'a' ? animals : people) pics.push(kind === 'a' ? await s.url('villager', c[0], c[1], { stand: true, ...c[2] }, c[3], 330) : await s.url('doll', c[0], c[1], c[2], 330))
    const { browser, page } = await open({ view: 'games', list, ...o })
    await page.getByText('Bookshop', { exact: true }).click(); await page.waitForSelector('.shop-svg', { timeout: 60000 }); await page.waitForTimeout(1500)
    console.log(await page.evaluate(({ pics, cat }) => {
      const svg = document.querySelector('[role=dialog] .shop-svg') ?? [...document.querySelectorAll('.shop-svg')].at(-1)
      const said = [svg.querySelectorAll('.shop-customer').length, !!svg.querySelector('.shop-visit-dog'), svg.closest('[role=dialog]')?.innerText.slice(0, 200)]
      svg.querySelectorAll('.shop-customer').forEach((e) => (e.style.display = 'none'))
      const img = (src, x, y, w, h) => { const i = document.createElementNS('http://www.w3.org/2000/svg', 'image'); i.setAttribute('href', src); for (const [k, v] of Object.entries({ x, y, width: w, height: h })) i.setAttribute(k, v); svg.append(i) }
      const nap = svg.querySelector('.shop-nap'); if (nap) { const b = nap.querySelector('g').getBBox(); nap.style.display = 'none'; img(cat, b.x + b.width / 2 - 6.6, b.y + b.height - 7.6, 13.2, 8.8) }
      // where they walk in, look, pay and leave; feet on the floor, the front ones a little larger
      ;[[112, 65, 21], [66, 72, 23], [88, 69, 22], [131, 75, 24]].forEach(([x, foot, h], i) => { const w = (h * 1.3) / 1.4; img(pics[i], x - w / 2, foot - h * 0.915, w, h) })
      return said
    }, { pics, cat }))
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/${name}-3112.jpg`, quality: 90, type: 'jpeg' })
    await browser.close()
  }
} finally { await s.close() }

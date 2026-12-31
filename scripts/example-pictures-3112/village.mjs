// The villagers: who is who (the drawing beside its toy), and the Village page with them at their doors. node village.mjs <folder>
import { chromium } from 'playwright'
import { open } from './page.mjs'
import { studio } from './render.mjs'
const out = process.argv[2]
const s = await studio()
const jpg = (page, name) => page.screenshot({ path: `${out}/${name}-3112.jpg`, quality: 90, type: 'jpeg' })
try {
  // who is who
  const who = [['owl', 'Olive and Ottilie'], ['hedgehog', 'Hazel and Hettie'], ['mouse', 'Milo and Monty'], ['seal', 'Seb and Sasha'], ['rabbit', 'Rosie and Rosalind'], ['badger', 'Basil and Wilfred'], ['bear', 'Bruno'], ['cat', 'Clementine'], ['fox', 'Felix'], ['squirrel', 'Sukie']]
  const cards = []
  for (const [i, [a, n]] of who.entries()) cards.push(`<figure><span class=old>${await s.url('drawn', a, 0)}</span><img src="${await s.url('villager', a, 0, { wave: i % 3 === 0 ? 1 : 0 }, 0.3, 330)}"><figcaption>${n}<small>the ${a}</small></figcaption><p><img src="${await s.url('villager', a, 1, {}, 0.3, 130)}"><img src="${await s.url('villager', a, 2, {}, 0.3, 130)}"></p></figure>`)
  const b = await chromium.launch({ headless: true }).catch(() => chromium.launch({ channel: 'chrome', headless: true }))
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5 })
  await p.setContent(`<style>body{margin:0;background:#e5dcf0;font:16px 'Segoe UI',sans-serif;color:#2b1b3d}main{margin:24px;padding:18px 26px;background:#fcf3e4;border-radius:22px;height:852px;box-sizing:border-box}h1{font-size:26px;margin:0}main>p{margin:4px 0 8px;font-size:15px}div{display:grid;grid-template-columns:repeat(5,1fr);gap:0 6px}figure{margin:0;text-align:center;position:relative}figure>img{width:222px;margin:-4px 0 0}figcaption{font-weight:600}small{display:block;font-weight:400}figure p{margin:0}figure p img{width:88px;margin:-6px -2px 0}.old{position:absolute;left:0;top:14px;opacity:.95}.old svg{width:52px;height:52px}</style><main><h1>Your villagers as round toys</h1><p>The small drawing beside each one is how each looks now. Under it stand the two cousins, in their own colours.</p><div>${cards.join('')}</div></main>`)
  await p.waitForTimeout(600)
  await jpg(p, 'vil-who')
  await b.close()

  // the Village page
  for (const [name, o] of [['vil-village-1280', { h: 1000 }]]) {
    const { browser, page } = await open({ view: 'village', query: '&village=all', ...o })
    await page.waitForSelector('.vp-scene', { timeout: 60000 }); await page.waitForTimeout(1200)
    const at = { 'The post office': 'badger', 'The bakery, finished 24': 'hedgehog', 'The lighthouse': 'seal', 'The windmill': 'mouse', 'The bookshop, finished 23': 'owl', 'The toy shop': 'fox', 'The florist': 'hedgehog', 'The tea room': 'cat', 'The bookshop, finished 25': 'owl', 'The bakery, finished 28': 'bear' }
    const pics = {}
    for (const [i, [k, a]] of Object.entries(at).entries()) pics[k] = await s.url('villager', a, k === 'The florist' || k.endsWith('25') ? 1 : 0, { stand: true, wave: k === 'The tea room' ? 1 : 0 }, i % 2 ? 0.35 : -0.3, 200)
    await page.locator('.vp-row button[aria-label^="The tea room"]').click(); await page.waitForTimeout(500)
    await page.evaluate((pics) => {
      document.querySelectorAll('.vp-row .villager').forEach((v) => (v.style.visibility = 'hidden'))
      for (const [k, src] of Object.entries(pics)) {
        const b = document.querySelector(`.vp-row button[aria-label^="${k}"]`)
        const art = b.querySelector('.vp-art') ?? b
        const r = art.getBoundingClientRect(), li = b.closest('li')
        const l = li.getBoundingClientRect(); li.style.position = 'relative'
        const face = li.querySelector('.vp-face'); if (face) face.innerHTML = `<img src="${src}" style="width:78px;margin:-8px -12px -14px">`
        if (face) continue // it stepped into its hello bubble
        const i = document.createElement('img'); i.src = src
        i.style = `position:absolute;width:56px;left:${r.left - l.left + r.width * 0.5 - 2}px;top:${r.bottom - l.top - 50}px;pointer-events:none;z-index:2`
        li.append(i)
      }
      document.querySelector('.vp-row').scrollIntoView({ block: 'start' })
      scrollBy(0, -20)
    }, pics)
    await page.waitForTimeout(500)
    await jpg(page, name)
    await browser.close()
  }
} finally { await s.close() }

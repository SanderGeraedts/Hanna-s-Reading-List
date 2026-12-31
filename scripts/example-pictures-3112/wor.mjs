// The worlds answering a book she just finished (T-0295): node wor.mjs <folder> [part of a name]. The pages are the app's own, the toys those of T-0277.
import { books, open } from './page.mjs'
import { dress, s } from './aquarium.mjs'
const [, , out, only] = process.argv
const want = (n) => !only || n.includes(only)
const last = (o) => ({ id: 'just', authors: ['Demo Author'], status: 'read', pages: 320, readCount: 1, started: ['2026-12-27'], finished: ['2026-12-31'], ratingAsked: '2026-12-31', rating: 4, readingLog: { '2026-12-27': 0.5, '2026-12-31': 0.5 }, progress: 1, addedAt: 1_790_000_000_000, ...o })
const BUBBLE = 'position:absolute;z-index:9;background:#fcf3e4;color:#2b1b3d;border-radius:16px;padding:10px 14px;font:600 14px/1.35 "Segoe UI",sans-serif;box-shadow:0 3px 12px rgba(50,35,60,.28);max-width:230px;text-align:left'
const uri = (b) => `data:image/jpeg;base64,${b.toString('base64')}`
/** the same piece of the page before and after, side by side */
async function pair(name, book, colour, says, a, b, ratio) {
  const { browser, page } = await open({ view: 'dashboard', dpr: 1.5 })
  await page.setContent(`<style>body{margin:0;background:#e5dcf0;font:16px 'Segoe UI',sans-serif;color:#2b1b3d}main{width:1240px;box-sizing:border-box;padding:18px 24px 22px;background:#fcf3e4}header{display:flex;align-items:center;gap:14px;margin-bottom:12px}i{width:30px;height:42px;border-radius:3px 6px 6px 3px;background:${colour};box-shadow:inset 5px 0 0 rgba(0,0,0,.13),0 2px 4px rgba(60,40,50,.3)}h1{font-size:21px;margin:0}p{margin:2px 0 0}section{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;aspect-ratio:${ratio};object-fit:cover;border-radius:16px;display:block}figcaption{margin-top:6px;font-weight:600;text-align:center}</style><main><header><i></i><div><h1>You finish “${book}”</h1><p>${says}</p></div></header><section><figure><img src="${a}"><figcaption>Before</figcaption></figure><figure><img src="${b}"><figcaption>After</figcaption></figure></section></main>`)
  await page.waitForTimeout(400); await page.locator('main').screenshot({ path: `${out}/${name}-3112.jpg`, quality: 88, type: 'jpeg' }); await browser.close(); console.log(name)
}
const clip = async (page, box) => uri(await page.screenshot({ clip: box, quality: 90, type: 'jpeg' }))
const DOT = 'position:absolute;top:-4px;right:-1px;width:11px;height:11px;border-radius:50%;background:#f0b93f;border:1.5px solid #4a3a5e;box-sizing:border-box'
/** the dot on Worlds, and on the world's own tab; the words for a screen reader stand in the notes */
const dots = (page, tab) => page.evaluate(([css, tab]) => {
  for (const b of [...document.querySelectorAll('nav button, nav a, [role=tab]')].filter((e) => e.offsetParent && (/^\W*Worlds\W*$/.test(e.innerText.trim()) || (tab && e.innerText.includes(tab))))) { const i = b.querySelector('.bracket-tab-icon, [aria-hidden], .hub-emoji') ?? b.firstElementChild ?? b; i.style.position = 'relative'; i.style.display = 'inline-block'; const d = document.createElement('span'); d.style = css; i.append(d) }
}, [DOT, tab])
try {
  if (want('wor-dot')) for (const [n, o] of [['wor-dot-1280', { h: 700, dpr: 1.5 }], ['wor-dot-390', { w: 390, h: 844, dpr: 2 }], ['wor-dot-worlds', { view: 'night', h: 700, dpr: 1.5 }]]) {
    const { browser, page } = await open({ view: 'dashboard', ...o }); await page.waitForFunction((v) => document.body.innerText.includes(v ? 'Night' : 'Reading today'), o.view, { timeout: 60000 }); await page.waitForTimeout(o.view ? 7000 : 2500); await dots(page, o.view && 'Valley'); await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/${n}-3112.jpg`, quality: 88, type: 'jpeg' }); await browser.close(); console.log(n)
  }
  if (want('wor-village')) {
    const at = { 'The bakery, finished 24': ['hedgehog', 0], 'The lighthouse': ['seal', 0], 'The windmill': ['mouse', 0], 'The bookshop, finished 23': ['owl', 0], 'The toy shop': ['fox', 0], 'The post office': ['badger', 0], 'The florist': ['hedgehog', 1], 'The tea room': ['cat', 0], 'The bookshop, finished 25': ['owl', 1], 'The bakery, finished 28': ['bear', 0] }
    const pics = {}; for (const [i, [k, [a, r]]] of Object.entries(at).entries()) pics[k] = await s.url('villager', a, r, { stand: true }, i % 2 ? 0.35 : -0.3, 200)
    const reads = await s.url('villager', 'fox', 0, { hold: '#5f8f8b', stand: true, tilt: 0.12 }, -0.18, 300), others = await s.url('villager', 'rabbit', 1, {}, 0.55, 260)
    for (const [n, o] of [['pair', { h: 1000, dpr: 2 }], ['390', { w: 390, h: 844, dpr: 2 }]]) {
      const { browser, page } = await open({ view: 'village', query: '&village=all', ...o })
      await page.waitForSelector('.vp-scene', { timeout: 60000 }); await page.waitForTimeout(1500)
      await page.evaluate((pics) => {
        document.querySelectorAll('.vp-row .villager').forEach((v) => (v.style.visibility = 'hidden'))
        for (const [k, src] of Object.entries(pics)) { const b = document.querySelector(`.vp-row button[aria-label^="${k}"]`); if (!b) continue; const r = (b.querySelector('.vp-art') ?? b).getBoundingClientRect(), li = b.closest('li'), l = li.getBoundingClientRect(); li.style.position = 'relative'; const i = document.createElement('img'); i.src = src; i.dataset.who = k; i.style = `position:absolute;width:56px;left:${r.left - l.left + r.width * 0.5 - 2}px;top:${r.bottom - l.top - 50}px;pointer-events:none;z-index:2`; li.append(i) }
        const row = document.querySelector('.vp-row button[aria-label^="The toy shop"]').closest('li'); row.scrollIntoView({ block: 'center' })
      }, pics)
      await page.waitForTimeout(500)
      const box = await page.evaluate(() => { const r = document.querySelector('.vp-row button[aria-label^="The toy shop"]').closest('li').getBoundingClientRect(); return { x: r.x + r.width / 2 - 215, y: r.y + r.height / 2 - 170, width: 430, height: 300 } })
      const a = n === 'pair' ? await clip(page, box) : null
      await page.evaluate(({ reads, others, BUBBLE }) => {
        const i = document.querySelector('[data-who="The toy shop"]'), li = i.parentElement, x = parseFloat(i.style.left), y = parseFloat(i.style.top)
        i.src = reads; i.style.width = '84px'; i.style.left = x - 8 + 'px'; i.style.top = y - 26 + 'px'
        const o = document.createElement('img'); o.src = others; o.style = `position:absolute;width:62px;left:${x + 50}px;top:${y - 2}px;z-index:3;pointer-events:none`; li.append(o)
        const p = document.createElement('div'); p.style = BUBBLE + `;left:${x - 96}px;top:${y - 116}px;width:200px`; p.textContent = 'Felix is reading The Fox in the Snow to Rosie. The fox is his favourite.'; li.append(p); li.style.zIndex = 9
      }, { reads, others, BUBBLE })
      await page.waitForTimeout(500)
      if (n === 'pair') await pair('wor-village', 'The Fox in the Snow', '#5f8f8b', 'A book about a fox. In the Village, the fox has borrowed it and reads it aloud.', a, await clip(page, box), '43/30')
      else { await page.screenshot({ path: `${out}/wor-village-390-3112.jpg`, quality: 88, type: 'jpeg' }); console.log('wor-village-390') }
      await browser.close()
    }
  }
  if (want('wor-aquarium')) {
    const { browser, page } = await open({ view: 'aquarium', list: books(36), h: 1000, dpr: 1.5 })
    await page.waitForSelector('.aq-fish', { timeout: 60000 }); await dress(page); await page.waitForTimeout(600); await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()))
    const book = await s.url('openBook', '#4f86a8', 0.2, 300)
    const box = await page.evaluate(() => { const t = document.querySelector('.aq-tank').getBoundingClientRect(); return { x: t.x + t.width * 0.24, y: t.bottom - 440, width: 640, height: 440 } })
    const a = await clip(page, box)
    await page.evaluate(({ book, box, BUBBLE }) => {
      const t = document.querySelector('.aq-tank'), T = t.getBoundingClientRect(), cx = box.x + 330, by = T.bottom - 8
      const b = document.createElement('img'); b.src = book; b.style = `position:absolute;z-index:6;width:150px;left:${cx - T.x - 75}px;top:${by - T.y - 104}px`; t.append(b)
      // the ones nearest the book come to it: copies in place, so their swimming does not carry them off before the picture is taken
      const all = [...document.querySelectorAll('.aq-fish-spot')].map((e) => { const f = e.querySelector('.aq-fish'), r = f.getBoundingClientRect(); return { e, img: f.querySelector('img'), w: r.width, x: r.x + r.width / 2, y: r.y + r.height / 2 } }).filter((p) => p.img)
      const near = all.sort((p, q) => Math.hypot(p.x - cx, p.y - by) - Math.hypot(q.x - cx, q.y - by)), come = near.filter((p, i) => near.findIndex((q) => q.img.src === p.img.src) === i && p.w > 55).slice(0, 5)
      const to = [[-140, -70], [150, -78], [-92, -160], [98, -165], [4, -128]]
      come.forEach((p, i) => { const c = p.img.cloneNode(), w = 128; c.removeAttribute('class'); c.style = `position:absolute;z-index:6;width:${w}px;left:${cx - T.x + to[i][0] - w / 2}px;top:${by - T.y + to[i][1] - w * 0.4}px;transform:scaleX(${to[i][0] < 0 ? 1 : -1}) rotate(14deg)`; t.append(c); p.e.style.visibility = 'hidden' })
      for (const p of all) if (Math.abs(p.x - cx) < 250 && p.y > by - 340) p.e.style.visibility = 'hidden'
      const p = document.createElement('div'); p.style = BUBBLE + `;left:${cx - T.x - 112}px;top:${by - T.y - 330}px;width:200px`; p.textContent = 'The Salt Island lies open on the sand. Everyone wants to see the pictures.'; t.append(p)
    
    }, { book, box, BUBBLE })
    await page.waitForTimeout(150)
    await pair('wor-aquarium', 'The Salt Island', '#4f86a8', 'A book about the sea. In the Aquarium it lies open on the sand, and the fish come to look.', a, await clip(page, box), '64/44'); await browser.close()
  }
  if (want('wor-nook')) {
    const { browser, page } = await open({ view: 'nook', list: books(60), h: 1000, dpr: 1.5 }); await page.waitForTimeout(9000)
    const cat = await s.url('cat', 420), book = await s.url('openBook', '#c26f86', -0.3, 300), box = { x: 240, y: 520, width: 640, height: 440 }
    const a = await clip(page, box)
    await page.evaluate(({ cat, book, BUBBLE }) => { const put = (src, css) => { const i = document.createElement('img'); i.src = src; i.style = 'position:absolute;z-index:6;' + css; document.body.append(i) }; put(cat, `left:512px;top:${scrollY + 668}px;width:190px`); put(book, `left:446px;top:${scrollY + 716}px;width:96px;transform:scaleY(.62)`); const p = document.createElement('div'); p.style = BUBBLE + `;left:640px;top:${scrollY + 556}px;width:200px`; p.textContent = 'The cat fell asleep on page 12 of The Tea Garden. It is warm there.'; document.body.append(p) }, { cat, book, BUBBLE })
    await page.waitForTimeout(500)
    await pair('wor-nook', 'The Tea Garden', '#c26f86', 'A cosy book. In the Reading nook the cat has found it, and a warm spot beside it.', a, await clip(page, box), '64/44'); await browser.close()
  }
  if (want('wor-night')) {
    const { browser, page } = await open({ view: 'night', list: books(80), h: 1000, dpr: 1.5, gpu: true }); await page.waitForSelector('.night-stage-wrap', { timeout: 60000 }); await page.waitForTimeout(9000)
    await page.screenshot({ path: `${out}/t-night.png` }); await browser.close()
  }
} finally { await s.close() }

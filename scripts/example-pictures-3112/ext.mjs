// The 3D room with a few extras a season (T-0287): node ext.mjs <folder> [part of a name]. The running app; only its switches are set, and a few parts of its scene moved.
import { books, open } from './page.mjs'
const [, , out, only] = process.argv
const want = (n) => !only || n.includes(only)
const DAY = 86400000, SOFT = ['#c77f73', '#6f93ad', '#86a278', '#d3a552', '#9279ab', '#5f8f8b', '#c26f86', '#b37c55', '#e3d3b4', '#4d5f7d']
/** her made-up books, the last one finished just before this day */
export function upTo(time, n = 110) {
  const by = Math.round((Date.parse(time) - Date.parse('2026-12-04')) / DAY), m = (d) => new Date(Date.parse(d) + by * DAY).toISOString().slice(0, 10)
  return books(n).map((b, i) => (b.finished ? { ...b, color: SOFT[(i * 7) % 10], rating: i % 9 ? 3 + (i % 2) : 5, started: [m(b.started[0])], finished: [m(b.finished[0])], ratingAsked: m(b.finished[0]), readingLog: Object.fromEntries(Object.entries(b.readingLog).map(([d, v]) => [m(d), v])) } : b)).concat({ id: 'now', title: 'The Salt Garden', authors: ['Demo Author'], color: '#6f93ad', status: 'reading', pages: 340, progress: 0.4, started: [time.slice(0, 10)], addedAt: 1_790_000_000_000 })
}
const NONE = { seasonal: false, plant: false, mug: false, frames: false, fireplace: false, cosyFloor: false, eveningGlow: false, ladder: false }
export const WINTER = { ...NONE, seasonal: true, fireplace: true, cosyFloor: true, eveningGlow: true, mug: true }
export const SUMMER = { ...NONE, cosyFloor: true, seasonal: true, plant: true, frames: true, mug: true }
async function room(name, room, time, o = {}, after) {
  if (!want(name)) return
  const { browser, page } = await open({ view: 'shelf', gpu: true, time, list: upTo(time), room, dpr: 1.5, ...o })
  await page.waitForFunction(() => window.__shelfGl, null, { timeout: 60000 }); await page.waitForTimeout(4000)
  if (after) await after(page)
  await page.screenshot({ path: `${out}/${name}-3112.jpg`, quality: 88, type: 'jpeg' })
  await browser.close(); console.log(name)
}
await room('ext-winter-1280', WINTER, '2027-01-20T18:30:00')
await room('ext-summer-1280', SUMMER, '2027-07-14T15:00:00')
await room('ext-winter-390', WINTER, '2027-01-20T18:30:00', { w: 390, h: 844, dpr: 2 })
await room('ext-summer-390', SUMMER, '2027-07-14T15:00:00', { w: 390, h: 844, dpr: 2 })
// ---- pinning one in the 🎨 panel
const COMES = { 'Lemon tree': 'spring and summer', 'Seasonal decorations': 'now', 'Weather window': 'always', 'Reading corner': 'always', Mug: 'now', 'Gallery wall': 'spring and summer', Fireplace: 'now', 'Rug, blanket & tea': 'always', 'Fairy lights & candles': 'now', 'Library ladder & reading pile': 'spring' }
const pinned = (o) => async (page) => {
  await page.locator('button', { hasText: '🎨' }).or(page.locator('button[aria-label*="room" i]')).first().click(); await page.waitForSelector('.room-sheet .room-extra'); await page.waitForTimeout(600)
  await page.evaluate((COMES) => {
    const g = document.querySelector('.room-sheet .room-extra').parentElement
    g.querySelector('span').textContent = 'A few at a time, others with each season. Pin what should always stay.'
    const pin = (on) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4z" fill="${on ? '#7b56b3' : 'none'}" stroke="${on ? '#5b3a8c' : '#6d5c7c'}" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 15v6" stroke="${on ? '#5b3a8c' : '#6d5c7c'}" stroke-width="1.7" stroke-linecap="round"/></svg>`
    for (const row of g.querySelectorAll('.room-extra')) {
      const l = row.querySelector('.room-toggle'), name = l.innerText.trim(), when = COMES[name]; row.querySelectorAll(':scope > :not(.room-toggle)').forEach((e) => (e.style.display = 'none'))
      if (name === 'Day & night') continue
      l.querySelector('input').checked = true
      const on = name === 'Lemon tree', line = document.createElement('div'); line.style = 'display:grid;grid-template-columns:1fr auto;align-items:center'; row.prepend(line); line.append(l)
      const say = on ? 'pinned: always here' : when === 'always' ? 'always here' : when === 'now' ? 'here this winter' : `comes back in ${when}`
      l.querySelector('span').innerHTML = `${name}<small style="display:block;color:var(--muted,#6d5c7c);font-size:13px">${say}</small>`
      if (when !== 'always') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn icon'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Pin ${name}`); b.innerHTML = pin(on); b.style = `width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:50%${on ? ';background:#e3d5f5;border-color:#7b56b3' : ''}`; line.append(b) }
    }
    g.scrollIntoView({ block: 'start' })
  }, COMES)
  await page.waitForTimeout(700)
}
await room('ext-pin-1280', { ...WINTER, plant: true }, '2027-01-20T18:30:00', {}, pinned())
await room('ext-pin-390', { ...WINTER, plant: true }, '2027-01-20T18:30:00', { w: 390, h: 844, dpr: 2 }, pinned())
// ---- what a tap does: the real room, its parts moved by hand, drawn five times from close by
const taps = {
  lamp: { time: '2027-01-20T18:30:00', at: [-0.72, 0.98, 0.35], dist: 1.5, title: 'The lamp', says: ['You tap it', 'The shade sways', 'It goes out', 'The room stays warm', 'Tap again: on'] },
  fire: { time: '2027-01-20T18:30:00', at: [0.84, 0.17, 0.3], dist: 0.95, hideTree: true, title: 'The fire', says: ['You tap it', 'It flares up', 'Sparks fly', 'It settles', 'As it was'] },
  curtain: { time: '2027-07-14T15:00:00', at: [-1.08, 2.06, 0.25], dist: 1.75, up: 0.02, title: 'The curtain', says: ['You tap it', 'It swings out', 'And back', 'A last little sway', 'As it was'] },
  dog: { time: '2027-01-20T15:00:00', at: [-0.98, 0.22, 0.6], dist: 1.42, up: 0.5, title: 'Your dog', says: ['You tap her', 'Her ears go up', 'She looks at you', 'She wags', 'And back to the books'] },
  koala: { time: '2027-07-14T15:00:00', at: [0.38, 2.42, 0.1], dist: 0.95, title: 'The koala', says: ['You tap it', 'It tips its head', 'It hops', 'The other way', 'As it was'] },
}
const strips = {}
for (const [name, t] of Object.entries(taps)) {
  if (!want('ext-taps') && !want(name)) continue
  const { browser, page } = await open({ view: 'shelf', gpu: true, time: t.time, list: upTo(t.time), room: { ...WINTER, ...(t.time.includes('-07-') ? SUMMER : {}) }, storage: { 'hannas-reading-list:own-challenges:local': [{ id: 'extras', kind: 'extras', name: 'Extras', target: 1, rule: 'any', year: 2027, dog: { n: 'Dog', p: 40 } }] } })
  await page.waitForFunction(() => window.__shelfGl, null, { timeout: 60000 }); await page.waitForTimeout(4000)
  strips[name] = await page.evaluate(async ([name, t]) => {
    const gl = window.__shelfGl, draw = gl.render; let S, C
    await new Promise((ok) => { gl.render = function (s, c) { if (s.type === 'Scene' && c.isPerspectiveCamera) { S = s; C = c; gl.render = draw; ok() } return draw.call(this, s, c) }; setTimeout(ok, 8000) })
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cam = C.clone(); cam.fov = 24; cam.position.set(t.at[0] * 0.72, t.at[1] + (t.up ?? 0.12), t.at[2] + t.dist); cam.lookAt(...t.at); cam.updateProjectionMatrix()
    const shot = () => { cam.updateMatrixWorld(); draw.call(gl, S, cam); return gl.domElement.toDataURL('image/webp', 0.92) }
    const near = (o, x, y, z, r = 0.02) => { const e = o.matrixWorld.elements; return Math.hypot(e[12] - x, e[13] - y, e[14] - z) < r }
    const all = []; S.updateMatrixWorld(true); S.traverse((o) => all.push(o))
    if (t.hideTree) all.filter((o) => o.isMesh && near(o, 0.4, 0, 0.45)).forEach((o) => (o.visible = false))
    const out = []
    if (name === 'lamp') {
      const shade = all.find((o) => o.isMesh && near(o, -0.75, 0, 0.35) && o.geometry.boundingBox?.min.y > 0.9 || (o.isMesh && near(o, -0.75, 0, 0.35) && o.geometry.attributes.position.count === 654)), light = all.find((o) => o.isPointLight && near(o, -0.75, 0.91, 0.59, 0.1)), others = all.filter((o) => o.isPointLight && o !== light), glow = S.getObjectByName('room-glow'), wall = S.getObjectByName('room-wall')
      const dimIt = (mesh, r, share) => { const p = mesh?.geometry.attributes.position, c = mesh?.geometry.attributes.color; if (!c) return () => {}; const was = c.array.slice(); let lo = [9, 9, 9]; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) + 0.75, p.getY(i) - 1.1); if (d < r) c.setXYZ(i, c.getX(i) * share, c.getY(i) * share, c.getZ(i) * share) } c.needsUpdate = true; return () => { c.array.set(was); c.needsUpdate = true } }
      const m = shade.material, e0 = m.emissiveIntensity, l0 = light.intensity, o0 = others.map((o) => o.intensity), rod = shade.rotation.z
      for (const [on, sw] of [[1, 0], [1, 0.035], [0, -0.03], [0, 0], [1, 0]]) { m.emissiveIntensity = e0 * (on ? 1 : 0.04); light.intensity = l0 * on; others.forEach((o, i) => (o.intensity = o0[i] * (on ? 1 : 0.8))); const back = on ? [] : [dimIt(glow, 0.75, 0.05), dimIt(wall, 0.9, 0.9)]; shade.rotation.z = rod + sw; out.push(shot()); back.forEach((f) => f()) }
    } else if (name === 'fire') {
      const f = all.find((o) => o.isMesh && o.geometry.attributes.position.count === 960 && near(o, 0.83, 0, 0.17, 0.05)), l = all.find((o) => o.isPointLight && near(o, 0.83, 0.16, 0.49, 0.1)), l0 = l.intensity
      const sparks = []; for (let i = 0; i < 11; i++) { const s = f.clone(); s.geometry = new (all.find((o) => o.geometry?.type === 'SphereGeometry')?.geometry.constructor ?? f.geometry.constructor)(0.0034, 8, 6); s.material = f.material.clone(); s.material.vertexColors = false; s.material.map = null; s.material.color.set(i % 3 ? '#ffc25a' : '#fff0b0'); s.scale.setScalar(1 - (i % 3) * 0.25); s.visible = false; f.parent.add(s); sparks.push(s) }
      const y0 = f.scale.y, x0 = f.scale.x, p0 = f.position.y
      for (const [sy, sx, li, sp] of [[1, 1, 1, 0], [1.32, 1.08, 1.9, 0], [1.22, 1.05, 1.7, 1], [0.92, 1, 1.2, 0], [1, 1, 1, 0]]) { f.scale.y = y0 * sy; f.scale.x = x0 * sx; f.position.y = p0 - 0.05 * (sy - 1); l.intensity = l0 * li; sparks.forEach((s, i) => { s.visible = !!sp; s.position.set(f.position.x + ((i * 0.37) % 1 - 0.5) * 0.14, f.position.y + 0.1 + ((i * 0.61) % 1) * 0.15, f.position.z + 0.06) }); out.push(shot()) }
    } else if (name === 'curtain') {
      const w = all.find((o) => o.isMesh && o.geometry.attributes.position.count === 1472 && near(o, -1.08, 2.04, 0.24, 0.05)) ?? all.filter((o) => o.isMesh && near(o, -1.08, 2.04, 0.24, 0.05)).sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count)[0]
      const p = w.geometry.attributes.position, c = w.geometry.attributes.color, was = p.array.slice()
      const lilac = (i) => c && c.getZ(i) > c.getY(i) * 1.12 && c.getZ(i) > c.getX(i)
      for (const k of [0, 1, -0.55, 0.28, 0]) { for (let i = 0; i < p.count; i++) if (lilac(i) || (Math.abs(was[i * 3]) > 0.12 && was[i * 3 + 2] > 0.015 && was[i * 3 + 1] < -0.16 && was[i * 3 + 1] > -0.32)) { const x = was[i * 3], y = was[i * 3 + 1], z = was[i * 3 + 2], h = Math.max(0, (0.19 - y) / 0.4); p.setXYZ(i, x + k * 0.034 * h ** 1.4 + Math.sin(y * 26 + k * 2) * 0.004 * Math.abs(k) * h, y + Math.abs(k) * 0.01 * h, z + Math.abs(k) * 0.02 * h) } p.needsUpdate = true; out.push(shot()) }
      p.array.set(was); p.needsUpdate = true
    } else if (name === 'dog') {
      for (let n = 0; n < 200; n++) { gl.domElement.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 500 + n, clientY: 420 })); await wait(50) } // she walks in and lies down
      for (const f of [null, { pose: 'sit', earsUp: 1, lookYaw: -0.35, t: 0 }, { pose: 'sit', earsUp: 0.8, lookYaw: 0.1, lookPitch: -0.12, headTilt: 0.7, t: 0 }, { pose: 'sit', earsUp: 0.5, lookYaw: 0.1, lookPitch: -0.15, headTilt: -0.4, mouth: 'open', wag: 1, wagT: 0.35, t: 0.3 }, null]) { window.__dog.pose(f); for (let n = 0; n < 26; n++) { gl.domElement.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 600 + n, clientY: 420 })); await wait(50) } out.push(await new Promise((ok) => { gl.render = function (s, c) { const r = draw.call(this, s, c); if (s === S && c === C) { gl.render = draw; ok(shot()) } return r }; const poke = setInterval(() => { if (gl.render === draw) clearInterval(poke); else gl.domElement.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 640, clientY: 430 })) }, 60) })) }
    } else {
      const parts = all.filter((o) => o.isMesh && !o.isSkinnedMesh && Math.abs(o.matrixWorld.elements[12] - 0.36) < 0.11 && Math.abs(o.matrixWorld.elements[13] - 2.42) < 0.16 && o.geometry.attributes.position.count !== 144 && !/Book|book/.test(o.name) && o.geometry.type === 'SphereGeometry' || false)
      let g = parts[0]; while (g?.parent && !parts.every((q) => { let u = q; while (u && u !== g) u = u.parent; return u })) g = g.parent
      const head = parts.filter((o) => o.matrixWorld.elements[13] > 2.425), was = parts.map((o) => [o.position.clone(), o.rotation.z])
      const px = head.reduce((n, o) => n + o.position.x, 0) / (head.length || 1), py = Math.min(...head.map((o) => o.position.y)) - 0.02
      for (const [a, up] of [[0, 0], [0.2, 0], [0.05, 0.022], [-0.17, 0], [0, 0]]) { parts.forEach((o, i) => { o.position.copy(was[i][0]); o.rotation.z = was[i][1]; if (head.includes(o)) { const x = o.position.x - px, y = o.position.y - py; o.position.x = px + x * Math.cos(a) - y * Math.sin(a); o.position.y = py + x * Math.sin(a) + y * Math.cos(a); o.rotation.z += a } o.position.y += up }); S.updateMatrixWorld(true); out.push(shot()) }
      out.info = [parts.length, head.length]
      console.log('koala', parts.length, head.length)
    }
    return out
  }, [name, t])
  await browser.close(); console.log(name, strips[name].length)
}
for (const [sheet, names] of [['ext-taps-1', ['lamp', 'fire', 'curtain']], ['ext-taps-2', ['dog', 'koala']]]) {
  if (!names.every((n) => strips[n])) { for (const n of names) if (strips[n]) await sheetOf(`t-tap-${n}`, [n]); continue }
  await sheetOf(sheet, names)
}
async function sheetOf(file, names) {
  const { browser, page } = await open({ view: 'dashboard', w: 1280, h: 900, dpr: 1.5 })
  const rows = names.map((n) => `<h2>${taps[n].title}</h2><div>${strips[n].map((u, i) => `<figure><span><img src="${u}">${i === 0 ? '<i></i>' : ''}</span><figcaption>${taps[n].says[i]}</figcaption></figure>`).join('')}</div>`).join('')
  await page.setContent(`<style>body{margin:0;background:#e5dcf0;font:15px 'Segoe UI',sans-serif;color:#2b1b3d}main{margin:20px;padding:14px 22px 20px;background:#fcf3e4;border-radius:22px}h2{font-size:21px;margin:8px 0 6px}div{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}figure{margin:0;text-align:center}figure span{display:block;position:relative;border-radius:14px;overflow:hidden;height:205px}figure img{position:absolute;height:100%;left:50%;transform:translateX(-50%)}i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.28);box-shadow:0 0 0 2px rgba(70,40,90,.45)}figcaption{margin-top:5px}</style><main>${rows}</main>`)
  await page.waitForTimeout(500)
  await page.locator('main').screenshot({ path: `${out}/${file}-3112.jpg`, quality: 88, type: 'jpeg' }); await browser.close(); console.log(file)
}

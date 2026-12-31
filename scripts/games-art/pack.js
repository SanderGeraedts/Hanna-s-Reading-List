// The things to pack as toys (T-0280), as in the approved pictures of 31 December 2026. Each fills its cells; the middle of its place is 0, 0; one cell is 1.
import { G, T, add, ball, block, caps, felt, glow, lathe, mix, paint, satin, sky, tube } from './kit.js'
const box = (g, c, p, s, r, sq = 0.22) => add(g, block(sq), typeof c === 'string' ? felt(c) : c, p, s, r)
const CREAM = '#fbf1de', GOLD = '#e3bd6c', WOOD = '#bd8a62'
/** a cover's felt whatever its colour: the same pale sheen for all, so a picture's light grows evenly with the colour */
const cloth = (c) => new T.MeshPhysicalMaterial({ color: c, roughness: 1, sheen: 1, sheenRoughness: 0.55, sheenColor: new T.Color('#fff0dc').multiplyScalar(0.6) })
/** a book lying on its cover, its spine to her: cover, trim (ribs, the label's edge and lines) and band are the three colours */
export function book(w, h, cover, trim, band) {
  const g = G(), L = Math.max(w, h), t = Math.min(w, h), q = G([0, 0, 0], [0, 0, w >= h ? 0 : Math.PI / 2]); g.add(q)
  const [c, dark, gold] = [cover, trim, band].map(cloth), x = L / 2 - 0.07, y = t / 2 - 0.06
  box(q, paint(CREAM), [0, 0, -0.3], [x - 0.06, y - 0.03, 0.6])
  for (const s of [-1, 1]) box(q, c, [0, s * (y - 0.035), -0.2], [x, 0.05, 0.62], undefined, 0.2)
  box(q, c, [0, 0, 0.12], [x, y, 0.32], undefined, 0.24)
  for (const s of [-1, 1]) { box(q, dark, [s * (x - 0.42), 0, 0.17], [0.04, y + 0.012, 0.3], undefined, 0.25); box(q, gold, [s * (x - 0.58), 0, 0.17], [0.06, y + 0.004, 0.285], undefined, 0.25) }
  const lw = t >= 2 ? 0.62 : 0.6, lh = y * (t >= 2 ? 0.5 : 0.52)
  if (t >= 2) for (const s of [-1, 1]) ball(q, gold, [s * 0.9, 0, 0.45], [0.09, 0.09, 0.05])
  // the title's place: a paper label with stitched lines, and a thin edge so it shows on a pale cover too
  box(q, dark, [0, 0, 0.4], [lw + 0.022, lh + 0.022, 0.06]); box(q, paint(CREAM), [0, 0, 0.42], [lw, lh, 0.06])
  for (const s of t >= 2 ? [-0.14, 0.14] : [0]) tube(q, dark, [[-0.36, s, 0.485], [0.36, s, 0.485]], 0.025, { seg: 6, sides: 8 })
  return g
}
function mug(g, colour) {
  add(g, lathe([[0, -0.78], [0.5, -0.78], [0.62, -0.68], [0.66, -0.2], [0.66, 0.36], [0.62, 0.42], [0.57, 0.36], [0.56, 0.2], [0, 0.2]]), satin(colour), [-0.14, 0, 0])
  tube(g, satin(colour), [[0.44, 0.2, 0], [0.76, 0.18, 0], [0.83, -0.14, 0], [0.74, -0.45, 0], [0.43, -0.48, 0]], 0.09)
  add(g, new T.CylinderGeometry(0.56, 0.56, 0.05, 40), satin('#b98058'), [-0.14, 0.3, 0])
  for (const [x, z, c] of [[-0.34, 0.12, '#fff6e8'], [0.0, 0.18, '#fbd9de'], [-0.14, -0.08, '#fff6e8'], [0.17, -0.05, '#fff6e8']]) box(g, c, [x, 0.42, z], [0.14, 0.12, 0.13], [0, x * 3, 0.1], 0.5)
  const s = new T.Shape(); s.moveTo(0, -0.2); s.bezierCurveTo(-0.34, 0.03, -0.2, 0.26, 0, 0.1); s.bezierCurveTo(0.2, 0.26, 0.34, 0.03, 0, -0.2)
  add(g, new T.ExtrudeGeometry(s, { depth: 0.04, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 8, curveSegments: 24 }), felt('#fff4e6'), [-0.14, -0.2, 0.62])
  for (const x of [-0.4, 0.05]) tube(g, paint('#ffffff'), [[x, 0.62, -0.1], [x + 0.07, 0.72, -0.1], [x, 0.82, -0.1], [x + 0.05, 0.9, -0.1]], 0.028, { seg: 16 })
}
function teacup(g, colour) {
  add(g, lathe([[0, -0.76], [0.45, -0.76], [0.86, -0.62], [0.88, -0.57], [0.45, -0.68], [0, -0.68]]), satin(CREAM))
  tube(g, satin(colour), Array.from({ length: 24 }, (_, i) => [Math.cos(i / 24 * 6.283) * 0.86, -0.585, Math.sin(i / 24 * 6.283) * 0.86]), 0.035, { closed: true, seg: 80 })
  add(g, lathe([[0, -0.64], [0.28, -0.64], [0.3, -0.54], [0.5, -0.36], [0.62, 0.0], [0.67, 0.26], [0.63, 0.29], [0.58, 0.2], [0, 0.12]]), satin(colour), [-0.08, 0, 0])
  tube(g, satin(CREAM), Array.from({ length: 24 }, (_, i) => [-0.08 + Math.cos(i / 24 * 6.283) * 0.65, 0.27, Math.sin(i / 24 * 6.283) * 0.65]), 0.035, { closed: true, seg: 80 })
  tube(g, satin(CREAM), [[0.48, 0.14, 0], [0.76, 0.2, 0], [0.82, -0.02, 0], [0.7, -0.2, 0], [0.42, -0.24, 0]], 0.06)
  add(g, new T.CylinderGeometry(0.58, 0.58, 0.04, 40), satin('#c98f5e'), [-0.08, 0.2, 0])
  for (let i = 0; i < 5; i++) ball(g, '#f3aebb', [-0.08 + Math.cos(i * 1.257 + 0.3) * 0.1, -0.12 + Math.sin(i * 1.257 + 0.3) * 0.1, 0.6], [0.07, 0.07, 0.035]); ball(g, '#f7d47c', [-0.08, -0.12, 0.63], [0.05, 0.05, 0.035])
}
function globe(g, colour) {
  box(g, WOOD, [0, -0.72, 0], [0.4, 0.2, 0.36]); tube(g, GOLD, [[-0.3, -0.7, 0.35], [0, -0.7, 0.37], [0.3, -0.7, 0.35]], 0.02)
  const glass = new T.MeshPhysicalMaterial({ color: '#e4f3f8', roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false })
  ball(g, paint(mix(colour, '#ffffff', 0.15)), [0, -0.05, -0.25], [0.43, 0.43, 0.05]).castShadow = false
  ball(g, paint('#ffffff'), [0, -0.33, 0], [0.33, 0.13, 0.3])
  for (const [y, r] of [[-0.12, 0.2], [0.02, 0.155], [0.14, 0.105]]) add(g, new T.ConeGeometry(r, 0.2, 30), felt('#7fa987'), [0, y, 0.02]); ball(g, GOLD, [0, 0.27, 0.02], 0.04)
  for (const [x, y] of [[-0.25, 0.12], [0.22, 0.2], [-0.12, 0.27], [0.27, -0.04], [-0.29, -0.1], [0.13, 0.05]]) ball(g, glow('#ffffff', 0.4), [x, y, 0.26], 0.025)
  ball(g, glass, [0, -0.05, 0], 0.44).castShadow = false; ball(g, glow('#ffffff', 0.6), [-0.2, 0.15, 0.37], [0.045, 0.08, 0.02], [0, 0, -0.6])
}
function candle(g, w, h, colour) {
  const q = G([0, 0, 0], [0, 0, h >= w ? 0 : -Math.PI / 2]); g.add(q); const c = mix(colour, '#fff3dc', 0.2)
  add(q, lathe([[0, -0.88], [0.4, -0.88], [0.43, -0.8], [0.4, -0.72], [0, -0.72]]), satin('#dba27f'))
  add(q, lathe([[0, -0.75], [0.3, -0.75], [0.31, 0.3], [0.28, 0.4], [0.2, 0.36], [0, 0.35]]), felt(c))
  for (const [a, l] of [[0.2, 0.32], [1.1, 0.2], [2.1, 0.4], [2.8, 0.22]]) caps(q, c, [Math.cos(a) * 0.29, 0.34 - l / 2, Math.sin(a) * 0.29], 0.06, l)
  box(q, '#e9a0ac', [0, -0.42, 0], [0.325, 0.08, 0.325], undefined, 0.9).geometry = new T.CylinderGeometry(1, 1, 2, 40)
  tube(q, '#6b4a3a', [[0, 0.34, 0], [0.02, 0.5, 0]], 0.022); ball(q, glow('#ffb45e', 0.85), [0.02, 0.63, 0], [0.095, 0.17, 0.09]); ball(q, glow('#fff0b8', 1), [0.02, 0.59, 0.05], [0.05, 0.09, 0.06])
}
function bookmark(g, w, h, colour) {
  const L = Math.max(w, h), q = G([0, 0, 0], [0, 0, w >= h ? 0 : Math.PI / 2]); g.add(q)
  // crochet: rows of small stitches in two colours, a tassel at one end
  const e = L / 2 - 0.85, light = mix(colour, '#ffffff', 0.45)
  for (let i = 0; i < 17; i++) for (let j = -1; j <= 1; j++) { const x = -L / 2 + 0.18 + (i / 16) * (L - 1.05); for (const s of [-1, 1]) ball(q, j === 0 && i % 4 === 2 ? '#f7d47c' : i % 4 > 1 ? light : colour, [x + 0.01, j * 0.19 + s * 0.045, 0], [0.12, 0.062, 0.1], [0, 0, s * 0.5]) }
  ball(q, colour, [e + 0.18, 0, 0.03], [0.12, 0.13, 0.12]); tube(q, '#f7d47c', [[e + 0.28, -0.09, 0.05], [e + 0.29, 0, 0.13], [e + 0.28, 0.09, 0.05]], 0.03)
  for (let i = 0; i < 7; i++) { const s = (i - 3) / 3; tube(q, i % 2 ? light : colour, [[e + 0.28, s * 0.07, 0.03], [e + 0.5, s * 0.15, 0.05], [e + 0.74, s * 0.2, 0.02]], 0.04, { seg: 12 }) }
}
function lamp(g) {
  add(g, lathe([[0, -0.85], [0.42, -0.85], [0.46, -0.77], [0.2, -0.68], [0.16, -0.5], [0.24, -0.32], [0.2, -0.14], [0.08, -0.05], [0, -0.05]]), satin('#e9a79b'))
  add(g, lathe([[0.76, -0.14], [0.78, -0.1], [0.68, 0.2], [0.44, 0.72], [0.4, 0.74]]), new T.MeshPhysicalMaterial({ color: '#f9dda0', roughness: 1, side: T.DoubleSide, emissive: '#ffcf80', emissiveIntensity: 0.22 }))
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; ball(g, '#f3a9b4', [Math.cos(a) * 0.76, -0.17, Math.sin(a) * 0.76], 0.075) }
}
/** a straw sun hat with a ribbon and a flower, leaning back so its brim shows */
function hat(g, colour) {
  const q = G([0, -0.12, 0], [0.8, 0, 0.1]); g.add(q)
  const pale = mix(colour, '#fff3d6', 0.35), deep = mix(colour, '#c99a4a', 0.22)
  const ring = (r, y, i, thick) => tube(q, i % 2 ? pale : deep, Array.from({ length: 32 }, (_, k) => { const a = (k / 32) * 6.283; return [Math.cos(a) * r, y + Math.sin(a * 3) * 0.03 * Math.max(0, r - 0.5), Math.sin(a) * r] }), thick, { closed: true, seg: 96, sides: 10 })
  for (let i = 0; i < 6; i++) ring(0.46 + i * 0.082, -0.02 - i * 0.012, i, 0.056)
  for (let i = 0; i < 6; i++) ring([0.455, 0.45, 0.435, 0.4, 0.33, 0.21][i], 0.09 + i * 0.085 - (i > 3 ? (i - 3) * 0.02 : 0), i + 1, 0.056)
  ball(q, pale, [0, 0.45, 0], [0.24, 0.07, 0.24])
  add(q, new T.CylinderGeometry(0.505, 0.515, 0.15, 56), satin('#d98fa0'), [0, 0.1, 0])
  const f = G([0.27, 0.12, 0.47], [-0.35, 0.5, 0]); q.add(f)
  for (let i = 0; i < 6; i++) ball(f, '#fbe3e4', [Math.cos(i * 1.047) * 0.1, Math.sin(i * 1.047) * 0.1, 0], [0.075, 0.065, 0.035], [0, 0, i * 1.047]); ball(f, '#f0c66c', [0, 0, 0.03], [0.06, 0.06, 0.04])
}
/** round sunglasses, open, their long side along the longer one */
function sunglasses(g, w, h, colour) {
  const q = G([0, 0, 0], [0, 0, w >= h ? 0 : Math.PI / 2]); g.add(q); const frame = satin(mix(colour, '#ffffff', 0.05)), lens = new T.MeshPhysicalMaterial({ color: '#56607c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMap: sky, envMapIntensity: 0.55 })
  for (const s of [-1, 1]) {
    ball(q, lens, [s * 0.88, 0, 0], [0.7, 0.36, 0.1])
    tube(q, frame, Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283; return [s * 0.88 + Math.cos(a) * 0.7, Math.sin(a) * 0.36, 0.04] }), 0.075, { closed: true, seg: 90 })
    // the arm, folding back, with a little gold hinge
    tube(q, frame, [[s * 1.56, 0.1, 0.02], [s * 1.72, 0.12, 0], [s * 1.84, 0.12, -0.14], [s * 1.86, 0.12, -0.5]], 0.08, { seg: 30 }); ball(q, satin(GOLD), [s * 1.7, 0.13, 0.08], 0.05)
  }
  tube(q, frame, [[-0.2, 0.05, 0.05], [0, 0.12, 0.09], [0.2, 0.05, 0.05]], 0.06)
}
/** two soft streaks of light on the glasses: from above left, however they lie */
function streaks(g, w, h) { for (const s of [-1, 1]) for (const [d, l] of [[0, 0.13], [0.13, 0.07]]) { const [x, y] = w >= h ? [s * 0.88 - 0.24 + d, 0.08] : [-0.1 + d, s * 0.88 + 0.22]; tube(g, glow('#ffffff', 0.35), [[x - l * 0.5, y - l, 0.12], [x + l * 0.5, y + l, 0.12]], 0.022, { seg: 6 }) } }
/** a passport: a soft booklet with a golden globe on its cover */
function passport(g, w, h, colour) {
  const q = G([0, 0, 0], [0, 0, h >= w ? 0 : Math.PI / 2]); g.add(q); const gold = satin(GOLD)
  box(q, colour, [0.0, -0.02, -0.12], [0.43, 0.88, 0.05], undefined, 0.16); box(q, paint(CREAM), [0.015, -0.01, -0.03], [0.4, 0.86, 0.09], undefined, 0.14); box(q, colour, [-0.01, 0.01, 0.08], [0.43, 0.88, 0.05], undefined, 0.16)
  const z = 0.135, ring = (rx, ry, x = 0, y = 0.12) => tube(q, gold, Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * 6.283) * rx, y + Math.sin((i / 24) * 6.283) * ry, z]), 0.017, { closed: true, seg: 60, sides: 8 })
  ring(0.23, 0.23); ring(0.1, 0.23); tube(q, gold, [[-0.23, 0.12, z], [0.23, 0.12, z]], 0.015, { seg: 6 }); for (const s of [-1, 1]) tube(q, gold, [[-0.19, 0.12 + s * 0.12, z], [0.19, 0.12 + s * 0.12, z]], 0.013, { seg: 6 })
  tube(q, gold, [[-0.2, 0.6, z], [0.2, 0.6, z]], 0.03, { seg: 6 }); tube(q, gold, [[-0.13, -0.42, z], [0.13, -0.42, z]], 0.022, { seg: 6 }); tube(q, gold, [[-0.08, -0.56, z], [0.08, -0.56, z]], 0.022, { seg: 6 })
}
/** the crate's dividers: a cushion a cell big, of cardboard or in the suitcase's green */
const divider = (g, colour) => { box(g, paint(colour), [0, 0, -0.1], [0.5, 0.5, 0.3], undefined, 0.2) }
export function part(kind, w, h, colour) {
  const g = G()
  ;({ bookmark: () => bookmark(g, w, h, colour), candle: () => candle(g, w, h, colour), mug: () => mug(g, colour), teacup: () => teacup(g, colour), globe: () => globe(g, colour), hat: () => hat(g, colour), sunglasses: () => { sunglasses(g, w, h, colour); streaks(g, w, h) }, passport: () => passport(g, w, h, colour), lamp: () => lamp(g), divider: () => divider(g, colour) })[kind]()
  return g
}

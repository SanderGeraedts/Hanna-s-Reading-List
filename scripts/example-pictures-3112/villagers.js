// The villagers as round toys (T-0277): one soft body, ten animals. Names and colours come from the drawings they replace.
import { G, V, add, ball, block, caps, eyes, felt, lumpy, mix, satin, shape, smile, tube, T } from './kit.js'
export const COLOURS = {
  owl: [['#c9a27e', '#f3e3c8', '#9c7656'], ['#b8a9d6', '#efe8fa', '#8e7fb4'], ['#9fc3b4', '#e6f3ed', '#6f9a88']],
  hedgehog: [['#f0d9bd', '#fbefdf', '#9c7a5b'], ['#f3d6d6', '#fdf0f0', '#a8757a'], ['#e8e0c4', '#f8f4e6', '#8a7f5a']],
  mouse: [['#cfc9d6', '#f2eff5', '#9a92a6'], ['#e3cdb4', '#f8eee2', '#a98c6c'], ['#c3d3e3', '#eef4fa', '#8299b0']],
  seal: [['#aebfce', '#e3ebf2', '#7a8fa3'], ['#c8bfb4', '#f1ece6', '#958a7d'], ['#b9c9bd', '#e9f1eb', '#859a8a']],
  rabbit: [['#f4ebe1', '#fffaf4', '#c4ad97'], ['#e7d3bd', '#faf1e6', '#b39577'], ['#dcd6ec', '#f6f3fc', '#a49cc4']],
  badger: [['#9e98a3', '#e9e6ec', '#5f5966'], ['#a8a08f', '#efebe2', '#6b6455'], ['#97a3a8', '#e6ecee', '#5a666b']],
  bear: [['#c49a74', '#f2dfc8', '#8f6a4c'], ['#d9b99a', '#f8ecdd', '#a3825f'], ['#b9a3c9', '#efe7f6', '#8a76a0']],
  cat: [['#e9c9a8', '#fbf1e6', '#b08a66'], ['#c9c4d0', '#f3f1f6', '#8f899a'], ['#f0d0c4', '#fcf1ec', '#b98a7c']],
  fox: [['#eaa376', '#fbefe4', '#b86f47'], ['#e7b58c', '#fcf3ea', '#ad7a50'], ['#d9a0a0', '#fbeeee', '#a66a6a']],
  squirrel: [['#d2946c', '#f6e4d2', '#9c6544'], ['#c7a487', '#f4e9de', '#937259'], ['#b7a8a0', '#f0ebe8', '#857670']],
}
const PINK = '#f0afbf'
const NOSE = '#4a3b42'
// a rounded cone ear, pressed flat like felt; its foot at 0, its tip at 1
const turned = (pts, n) => new T.LatheGeometry(new T.SplineCurve(pts.map((q) => new T.Vector2(...q))).getPoints(n).reverse(), n)
const EAR = turned([[0.001, 1], [0.13, 0.965], [0.27, 0.8], [0.46, 0.45], [0.58, 0.1], [0.5, -0.12], [0.001, -0.2]], 40)
const spike = turned([[0.001, 1.5], [0.2, 1.42], [0.55, 0.6], [0.95, -0.5], [0.8, -1.2]], 14)
/** where a head's surface is, at (x, y) from its middle */
const onHead = (R, x, y) => R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2))
/**
 * One villager, about 1 high, on the floor, facing +z. `wave` one paw up; `stand` on its feet (a customer, someone walking);
 * `coat` a knitted coat; `hold` a book; `step` −1..1, how far a leg is forward.
 */
export function villager(animal, round = 0, { wave = 0, stand = false, coat, hold, step = 0, closed = false, tilt = 0, scarf } = {}) {
  const [main, light, dark] = COLOURS[animal][round]
  const root = G()
  const lift = stand ? 0.06 : 0
  const seal = animal === 'seal'
  const g = G([0, lift, 0])
  root.add(g)
  // body: a soft pear with a paler tummy
  ball(g, coat ?? main, [0, 0.3, 0], [0.262, 0.29, 0.232])
  if (!coat) ball(g, light, [0, 0.275, 0.115], [0.172, 0.2, 0.135])
  // feet
  if (seal) for (const s of [-1, 1]) ball(g, dark, [s * 0.18, 0.035, 0.14], [0.13, 0.04, 0.09], [0, -s * 0.7, 0])
  else for (const s of [-1, 1]) {
    if (stand) {
      const f = s * step
      caps(g, animal === 'owl' ? '#e3a65a' : dark, [s * 0.105, 0.03 + Math.max(0, f) * 0.05, f * 0.1], 0.062, 0.08)
      ball(g, animal === 'owl' ? '#e3a65a' : dark, [s * 0.108, -0.015 + Math.max(0, f) * 0.05, 0.05 + f * 0.13], [0.088, 0.052, 0.12])
    } else ball(g, animal === 'owl' ? '#e3a65a' : ['fox', 'badger', 'squirrel', 'bear', 'mouse', 'hedgehog'].includes(animal) ? dark : main, [s * 0.145, 0.058, 0.17], animal === 'owl' ? [0.075, 0.045, 0.1] : [0.095, 0.062, 0.13], [0, s * 0.18, 0])
  }
  // tail
  if (animal === 'fox') { tube(g, main, [[0.08, 0.1, -0.18], [0.26, 0.08, -0.16], [0.36, 0.2, -0.08], [0.34, 0.36, -0.06]], (t) => 0.045 + 0.07 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.1))); ball(g, light, [0.338, 0.385, -0.06], [0.076, 0.1, 0.076], [0, 0, 0.12]) }
  if (animal === 'squirrel') tube(g, dark, [[0.06, 0.1, -0.2], [0.24, 0.1, -0.23], [0.33, 0.32, -0.2], [0.3, 0.56, -0.17], [0.42, 0.68, -0.15], [0.46, 0.58, -0.15]], (t) => 0.055 + 0.075 * Math.sin(Math.PI * (0.12 + 0.76 * t)))
  if (animal === 'cat') { tube(g, main, [[0.08, 0.1, -0.18], [0.27, 0.06, -0.12], [0.36, 0.17, -0.02], [0.34, 0.33, 0], [0.4, 0.42, 0]], 0.04); ball(g, dark, [0.4, 0.425, 0], 0.046) }
  if (animal === 'mouse') tube(g, PINK, [[0.08, 0.06, -0.18], [0.3, 0.05, -0.14], [0.38, 0.16, -0.04], [0.34, 0.28, 0], [0.43, 0.36, 0.02]], (t) => 0.026 - t * 0.012)
  if (animal === 'rabbit') ball(g, light, [0, 0.14, -0.24], 0.085)
  if (animal === 'badger') ball(g, light, [0.2, 0.1, -0.2], [0.07, 0.06, 0.12], [0, 0.7, 0])
  if (animal === 'hedgehog') spikes(g, dark, [0, 0.3, -0.03], [0.275, 0.3, 0.245], 0.062, 62, (n) => n.z < 0.12 && n.y > -0.75)
  // arms: one may wave, one or both may hold a book
  for (const s of [-1, 1]) {
    const sleeve = coat ? mix(coat, '#ffffff', 0.05) : animal === 'owl' ? dark : main
    const paw = animal === 'badger' || animal === 'fox' ? dark : main
    if (animal === 'owl' && !coat) {
      if (s < 0 && wave) { ball(g, dark, [-0.32, 0.47, 0.03], [0.075, 0.18, 0.1], [0, 0, 0.9 + wave * 0.25]); continue }
      ball(g, dark, [s * 0.25, 0.3, 0.02], [0.07, 0.19, 0.13], [0, 0, s * 0.2]); continue
    }
    if (s < 0 && wave) { caps(g, sleeve, [-0.285, 0.47, 0.06], 0.056, 0.13, [0, 0, 0.85]); ball(g, paw, [-0.36, 0.55, 0.07], 0.068); if (animal !== 'seal') ball(g, light, [-0.365, 0.553, 0.118], [0.034, 0.034, 0.024]); continue }
    if (hold) { caps(g, sleeve, [s * 0.19, 0.36, 0.17], 0.054, 0.12, [-1.15, 0, -s * 0.55]); ball(g, paw, [s * 0.115, 0.32, 0.27], 0.056); continue }
    if (seal) { ball(g, main, [s * 0.27, 0.27, 0.08], [0.05, 0.15, 0.085], [-0.3, 0, s * 0.5]); continue }
    caps(g, sleeve, [s * 0.225, 0.345, 0.1], 0.054, 0.12, [-0.55, 0, s * 0.38]); ball(g, paw, [s * 0.232, 0.255, 0.155], 0.062)
  }
  if (hold) book(g, hold, [0, 0.33, 0.3], [-0.35, 0, 0])
  if (coat) { for (const y of [0.4, 0.29, 0.18]) ball(g, satin('#f6ecd8'), [0, y, 0.232 - Math.abs(y - 0.3) * 0.16], [0.017, 0.017, 0.01]) }
  // head: about as big as the body
  const h = G([0, 0.7, 0.02], [0, 0, tilt])
  g.add(h)
  const R = animal === 'owl' ? [0.292, 0.252, 0.236] : seal ? [0.272, 0.248, 0.24] : [0.282, 0.24, 0.236]
  const face = animal === 'hedgehog' ? light : main
  ball(h, face, [0, 0, 0], R)
  const at = (x, y, up = 0) => [x, y, onHead(R, x, y) + up]
  for (const s of [-1, 1]) {
    if (animal === 'cat' || animal === 'fox' || animal === 'squirrel') {
      const big = animal === 'fox' ? 1.12 : animal === 'squirrel' ? 0.82 : 1
      const e = G([s * 0.158, 0.15, -0.01], [0.05, 0, -s * 0.3], big)
      h.add(e)
      add(e, EAR, felt(main), [0, 0, 0], [0.185, 0.215, 0.085])
      add(e, EAR, felt(animal === 'cat' ? PINK : animal === 'fox' ? dark : light), [0, 0.02, 0.034], [0.118, 0.145, 0.05])
      if (animal === 'squirrel') ball(e, dark, [0, 0.21, 0], [0.024, 0.055, 0.02])
    }
    if (animal === 'mouse') { ball(h, main, [s * 0.215, 0.185, -0.03], [0.128, 0.128, 0.052], [0, -s * 0.18, 0]); ball(h, PINK, [s * 0.214, 0.182, 0.008], [0.083, 0.083, 0.028], [0, -s * 0.18, 0]) }
    if (animal === 'bear') { ball(h, main, [s * 0.195, 0.185, -0.02], [0.088, 0.088, 0.06]); ball(h, light, [s * 0.194, 0.182, 0.024], [0.052, 0.052, 0.026]) }
    if (animal === 'badger') { ball(h, dark, [s * 0.19, 0.18, -0.02], [0.07, 0.07, 0.05]); ball(h, light, [s * 0.19, 0.178, 0.016], [0.038, 0.038, 0.022]) }
    if (animal === 'hedgehog') { ball(h, face, [s * 0.225, 0.12, 0.06], [0.06, 0.06, 0.036], [0, s * 0.5, 0]); ball(h, PINK, [s * 0.232, 0.118, 0.088], [0.035, 0.035, 0.018], [0, s * 0.5, 0]) }
    if (animal === 'rabbit') { const e = G([s * 0.105, 0.2, -0.02], [-0.06, 0, -s * 0.16]); h.add(e); ball(e, main, [0, 0.16, 0], [0.072, 0.2, 0.05]); ball(e, PINK, [0, 0.155, 0.03], [0.038, 0.145, 0.028]) }
    if (animal === 'owl') { add(h, EAR, felt(dark), [s * 0.165, 0.15, 0.03], [0.16, 0.15, 0.11], [0, 0, -s * 0.42]) }
  }
  if (animal === 'hedgehog') spikes(h, dark, [0, 0.02, -0.03], [0.286, 0.25, 0.236], 0.06, 70, (n) => n.z < 0.32 - Math.max(0, 0.5 - n.y) * 0.75 && n.y > -0.55)
  // markings and the muzzle
  if (animal === 'badger') { for (const s of [-1, 1]) tubeOn(h, R, dark, [[s * 0.1, 0.19], [s * 0.125, 0.08], [s * 0.125, -0.03], [s * 0.095, -0.1]], 0.055); }
  if (animal === 'badger') ball(h, light, [0, 0.03, 0.045], [0.075, 0.225, 0.205])
  if (animal === 'fox') for (const s of [-1, 1]) ball(h, light, at(s * 0.13, -0.085, -0.075), [0.12, 0.088, 0.1], [0, s * 0.5, 0])
  if (animal === 'owl') for (const s of [-1, 1]) ball(h, light, at(s * 0.105, 0.012, -0.034), [0.115, 0.118, 0.05], [0, s * 0.42, 0])
  if (animal === 'squirrel') for (const s of [-1, 1]) ball(h, light, at(s * 0.1, -0.09, -0.05), [0.088, 0.066, 0.07], [0, s * 0.4, 0])
  if (animal === 'cat') for (const [x, r] of [[0, 0], [-0.06, -0.3], [0.06, 0.3]]) tubeOn(h, R, dark, [[x, 0.215], [x * 1.15, x ? 0.165 : 0.15]], 0.016)
  const snout = { mouse: 0.09, bear: 0.105, fox: 0.085, badger: 0.09, hedgehog: 0.088, cat: 0, rabbit: 0, seal: 0, squirrel: 0.06, owl: 0 }[animal]
  const zf = at(0, -0.065)[2]
  let nz = zf + 0.015
  if (snout) { const long = animal === 'hedgehog' || animal === 'fox' || animal === 'badger' ? 1.15 : 0.8; ball(h, animal === 'mouse' ? main : light, [0, -0.065, zf - 0.02], [snout * 1.12, snout * 0.82, snout * long]); nz = zf - 0.02 + snout * long }
  else if (animal !== 'owl') { for (const s of [-1, 1]) ball(h, light, at(s * 0.045, -0.078, -0.03), [0.062, 0.05, 0.05], [0, s * 0.3, 0]); nz = zf + 0.02 }
  if (animal === 'owl') { add(h, EAR, satin('#eeae58'), [0, -0.012, zf + 0.012], [0.06, 0.08, 0.06], [Math.PI - 0.25, 0, 0]) }
  else {
    ball(h, satin(['mouse', 'rabbit', 'cat'].includes(animal) ? '#e08aa2' : NOSE), [0, -0.034 + (snout ? 0.012 : 0), nz], snout ? [0.036, 0.027, 0.024] : [0.028, 0.02, 0.018])
    smile(h, snout ? -0.075 : -0.068, nz - (snout ? 0.004 : 0.0), 0.07)
    if (['mouse', 'seal', 'rabbit', 'cat'].includes(animal)) for (const s of [-1, 1]) for (const k of [0, 1]) tube(h, dark, [at(s * 0.115, -0.07 - k * 0.028, 0.014), at(s * 0.17, -0.066 - k * 0.042, 0.022), at(s * 0.222, -0.05 - k * 0.055, 0.05)], 0.0042, { seg: 10, sides: 5, caps: false })
  }
  const ey = animal === 'owl' ? 0.02 : 0.03
  const ex = animal === 'owl' ? 0.1 : 0.122
  eyes(h, ex, ey, at(ex, ey)[2] - (animal === 'owl' ? -0.006 : animal === 'badger' ? -0.012 : 0.012), animal === 'owl' ? 0.05 : 0.044, closed)
  if (animal !== 'badger' && animal !== 'owl') for (const s of [-1, 1]) ball(h, mix(face, '#f09aae', 0.5), at(s * 0.185, -0.055, -0.012), [0.036, 0.026, 0.014], [0, s * 0.75, 0])
  if (scarf) { add(g, new T.TorusGeometry(0.185, 0.05, 18, 48), felt(scarf), [0, 0.51, 0.02], [1, 0.95, 1.05], [Math.PI / 2 - 0.08, 0, 0]); ball(g, scarf, [0.1, 0.42, 0.22], [0.05, 0.12, 0.03], [-0.15, 0, 0.15]) }
  return root
}
/** a stripe lying on the head */
function tubeOn(h, R, c, pts, r) {
  const mid = pts.map(([x, y]) => { const z = onHead(R, x, y); const n = V(x / R[0] ** 2, y / R[1] ** 2, z / R[2] ** 2).normalize().multiplyScalar(-r * 0.62); return [x + n.x, y + n.y, z + n.z] })
  tube(h, c, mid, (t) => r * (0.55 + 0.45 * Math.sin(Math.PI * t)), { seg: 30 })
}
/** soft fat felt tufts, swept back, like the hedgehog of the creatures */
function spikes(g, c, at, R, r, n, where) {
  ball(g, c, [at[0], at[1], at[2] - 0.02], [R[0] * 0.98, R[1] * 0.98, R[2] * 0.98])
  const up = V(0, 1, 0)
  for (let i = 0; i < n * 2; i++) {
    const y = 1 - ((i + 0.5) / (n * 2)) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y)
    const d = V(Math.cos(a) * q, y, Math.sin(a) * q)
    if (!where(d)) continue
    const dir = d.clone().add(V(0, 0.1, -0.6)).normalize()
    const p = V(at[0] + d.x * R[0], at[1] + d.y * R[1], at[2] + d.z * R[2])
    const m = add(g, spike, felt(i % 3 ? c : mix(c, '#ffffff', 0.16)), p.addScaledVector(dir, 0.028).toArray(), [r, r * 0.95, r])
    m.quaternion.setFromUnitVectors(up, dir)
  }
}
export function book(g, c, p, r = [0, 0, 0], s = 1) {
  const b = G(p, r, s)
  g.add(b)
  add(b, block(0.2), satin(c), [0, 0, 0], [0.095, 0.125, 0.026])
  add(b, block(0.2), felt('#f7eedc'), [0.008, 0, 0], [0.09, 0.115, 0.018])
  add(b, block(0.3), satin('#f3d9a0'), [0, 0.03, 0.025], [0.05, 0.012, 0.004])
  return b
}
/** a round little person in a knitted coat: the other choice for the bookshop's customers */
/** a book lying open, its cover's colour round the pages */
export function openBook(c) {
  const g = G()
  add(g, block(0.2), satin(c), [0, 0.02, 0], [0.4, 0.02, 0.27])
  for (const s of [-1, 1]) { const page = shape((v) => [v.x * 0.185, Math.max(-0.02, v.y * 0.045) + 0.05 * Math.cos((v.x * s + 1) * 0.9), Math.sign(v.z) * Math.abs(v.z) ** 0.3 * 0.24], 20); add(g, page, felt('#fbf3e2'), [s * 0.19, 0.045, 0]); for (let i = 0; i < 5; i++) tube(g, '#c9b79c', [[s * 0.08, 0.142 - i * 0.0, -0.14 + i * 0.07], [s * 0.18, 0.13, -0.14 + i * 0.07], [s * 0.29, 0.105, -0.14 + i * 0.07]], 0.006, { seg: 8, sides: 5 }) }
  tube(g, '#d96a75', [[0, 0.12, -0.2], [0.01, 0.13, 0.1], [0.03, 0.06, 0.32]], 0.013)
  return g
}
export function doll(i, { step = 0, hold, wave = 0 } = {}) {
  const coat = ['#6f86a8', '#9582ab', '#86a07f', '#b08a6c'][i % 4], skin = ['#eac4a2', '#c89871', '#f0cfb2', '#a87a58'][i % 4], hair = ['#6b4a36', '#3d2f2c', '#c98f52', '#2f2725'][i % 4], hat = ['#e5b7bd', '#f0d495', '#c8b7e0', '#a9cdbd'][i % 4]
  const root = G(), g = G([0, 0.06, 0])
  root.add(g)
  for (const s of [-1, 1]) { const f = s * step; caps(g, '#5a4a48', [s * 0.095, 0.03 + Math.max(0, f) * 0.05, f * 0.1], 0.06, 0.08); ball(g, '#5a4038', [s * 0.1, -0.015 + Math.max(0, f) * 0.05, 0.045 + f * 0.13], [0.08, 0.05, 0.115]) }
  add(g, shape((v) => { const y = v.y; const k = 1.08 - 0.3 * (y * 0.5 + 0.5); return [v.x * k, y, v.z * k] }), felt(coat), [0, 0.3, 0], [0.25, 0.27, 0.22])
  for (const s of [-1, 1]) {
    if (hold) { caps(g, coat, [s * 0.185, 0.36, 0.16], 0.054, 0.12, [-1.15, 0, -s * 0.5]); ball(g, skin, [s * 0.115, 0.32, 0.26], 0.048) }
    else { caps(g, coat, [s * 0.225, 0.34, 0.06 - s * step * 0.05], 0.054, 0.13, [s * step * 0.5 - 0.2, 0, s * 0.35]); ball(g, skin, [s * 0.255, 0.235, 0.08 - s * step * 0.09], 0.05) }
  }
  if (hold) book(g, hold, [0, 0.33, 0.29], [-0.35, 0, 0])
  else for (const y of [0.4, 0.29, 0.18]) ball(g, satin('#f6ecd8'), [0, y, 0.215 + (0.4 - y) * 0.1], [0.018, 0.018, 0.012])
  add(g, new T.TorusGeometry(0.15, 0.05, 18, 48), felt(hat), [0, 0.52, 0.01], [1.05, 1, 1.05], [Math.PI / 2, 0, 0])
  const h = G([0, 0.73, 0.01])
  g.add(h)
  ball(h, skin, [0, 0, 0], [0.245, 0.23, 0.225])
  ball(h, hair, [0, 0, -0.07], [0.256, 0.225, 0.2])
  ball(h, hair, [0.07, 0.12, 0.09], [0.15, 0.075, 0.13], [0.3, 0, -0.25])
  ball(h, hair, [-0.1, 0.12, 0.09], [0.12, 0.07, 0.12], [0.3, 0, 0.3])
  if (i % 2) for (const s of [-1, 1]) ball(h, hair, [s * 0.23, -0.1, 0], [0.07, 0.12, 0.08])
  add(h, new T.SphereGeometry(1, 40, 20, 0, 7, 0, 1.45), felt(hat), [0, 0.055, -0.012], [0.275, 0.235, 0.262], [-0.12, 0, 0])
  add(h, new T.TorusGeometry(0.262, 0.034, 14, 50), felt(mix(hat, '#ffffff', 0.25)), [0, 0.085, 0.0], [1.02, 1, 1], [Math.PI / 2 - 0.12, 0, 0])
  ball(h, mix(hat, '#ffffff', 0.4), [0, 0.32, -0.045], 0.075)
  eyes(h, 0.088, -0.02, 0.2, 0.034)
  smile(h, -0.082, 0.213, 0.06, '#8a4a42')
  ball(h, mix(skin, '#e08a80', 0.4), [0, -0.055, 0.222], [0.02, 0.016, 0.014])
  for (const s of [-1, 1]) ball(h, mix(skin, '#ee8a8a', 0.5), [s * 0.14, -0.075, 0.172], [0.034, 0.024, 0.014], [0, s * 0.7, 0])
  return root
}
/** the shop's cat, asleep in a round */
export function napCat() {
  const g = G(), c = '#76604f'
  tube(g, c, [[0.3, 0.13, 0.05], [0.12, 0.17, -0.2], [-0.2, 0.17, -0.17], [-0.34, 0.14, 0.05], [-0.2, 0.12, 0.24]], (t) => 0.13 + 0.07 * Math.sin(Math.PI * t), { seg: 60, sides: 26 })
  ball(g, c, [-0.02, 0.15, 0.02], [0.27, 0.16, 0.2]); tube(g, c, [[-0.3, 0.07, 0.14], [-0.1, 0.05, 0.3], [0.14, 0.05, 0.3]], 0.05); ball(g, '#d8c3ac', [0.15, 0.05, 0.3], 0.052)
  const h = G([0.27, 0.2, 0.16], [0.1, 0.25, -0.25]); g.add(h); ball(h, c, [0, 0, 0], [0.2, 0.17, 0.165])
  for (const s of [-1, 1]) { add(h, EAR, felt(c), [s * 0.115, 0.11, 0], [0.12, 0.13, 0.06], [0, 0, -s * 0.3]); add(h, EAR, felt(PINK), [s * 0.115, 0.12, 0.022], [0.075, 0.085, 0.035], [0, 0, -s * 0.3]); ball(h, '#d8c3ac', [s * 0.036, -0.05, 0.135], [0.046, 0.036, 0.04]) }
  eyes(h, 0.082, 0.005, 0.138, 0.034, true); ball(h, satin('#e08aa2'), [0, -0.025, 0.178], [0.02, 0.014, 0.014])
  return g
}

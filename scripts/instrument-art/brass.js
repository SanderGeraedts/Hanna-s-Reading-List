// The trumpet and the tuba (T-0282, D-0171). Units are cm.
import { T, V, along, arc, ball, brass, ferrule, horned, line, mouthpiece, nickel, put, rod, slide, std, sweep, tube, turned } from './kit.js'

/** A piston valve standing along `dir`: casing from its foot at `at`, caps, stem and a finger button with its pearl. */
function piston(g, at, dir, { r, len, up = 1.5 }, gold, white) {
  const o = along(g, at, dir)
  turned(o, gold, [[0.01, 0], [r, 0, 0.05], [r, len], [0.01, len]])
  // the foot cap with its little nipple, the ridged cap on top
  turned(o, white, [[0.01, -0.75], [0.22 * r, -0.7, 0.05], [0.3 * r, -0.4], [r * 0.8, -0.32, 0.1], [r * 1.1, 0, 0.08], [r * 1.1, 0.7, 0.06], [r, 0.75]])
  turned(o, white, [[r, len - 0.75], [r * 1.12, len - 0.7, 0.06], [r * 1.12, len, 0.08], [r * 0.95, len + 0.3, 0.12], [r * 0.4, len + 0.42, 0.06], [0.01, len + 0.42]])
  for (const h of [0.2, 0.42]) put(o, new T.TorusGeometry(r * 1.115, 0.035, 8, 50), white, [0, len - h, 0], { r: [Math.PI / 2, 0, 0] })
  turned(o, white, [[0.24 * r, len + 0.4], [0.24 * r, len + 0.4 + up], [0.8 * r, len + 0.5 + up, 0.06], [0.84 * r, len + 0.85 + up, 0.08], [0.01, len + 0.85 + up]])
  turned(o, std('#f6f1ea', { roughness: 0.18, clearcoat: 1 }), [[0.7 * r, len + 0.84 + up], [0.66 * r, len + 0.95 + up, 0.05], [0.01, len + 0.98 + up]])
  return o
}
const rim = (g, c, r, thick, mat) => {
  const o = put(g, new T.TorusGeometry(r, thick, 16, 120), mat, c.getPointAt(1).toArray())
  o.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(1))
}

/** A trumpet in B flat, 48 cm and its mouthpiece: the second valve stands at x = 0, the bell to our right. So we see
 * the player's right side: the lead pipe and the tuning slide in front, the bell and its tail behind the valves. */
export function trumpet() {
  const g = new T.Group()
  const gold = brass()
  const white = nickel()
  const r = 0.6
  const [hi, lo] = [3.4, -3.4]
  const [front, back] = [1.75, -1.75]
  for (const x of [-2.6, 0, 2.6]) piston(g, [x, -6.6, 0], [0, 1, 0], { r: 1.12, len: 11.4, up: 1.5 }, gold, white)
  for (const x of [-1.3, 1.3]) for (const y of [2, -1, -4.4]) rod(g, [x - 0.5, y, 0], [x + 0.5, y, 0], 0.5, gold)
  // the bell, on the far side: out of the first valve, round the bow on our left, along the valves and wide open
  const c = line([[-2.6, lo, -0.7], [-6, lo, -0.9], [-10, lo, -1], ...arc(-13, 0, 3.4, 270, 90, -1.05, 12, back), [-8, hi, back], [0, hi, back], [8, hi, back], [15, hi, back], [21, hi, back], [26.5, hi, back]])
  const wide = (u) => {
    const x = Math.max(0, (u - 0.45) / 0.55)
    return r + 0.75 * x + 1.15 * x ** 4 + 3.7 * x ** 17
  }
  tube(g, c, wide, gold, { n: 420, M: 96 })
  rim(g, c, wide(1), 0.12, gold)
  for (const u of [0.1, 0.355]) ferrule(g, c, u, wide(u) + 0.02, gold, 1.1)
  // the lead pipe before it, from the mouthpiece to the tuning slide on our right, back along the bottom and round into the third valve
  const l = line([[-20.5, hi, front], [-12, hi, front], [0, hi, front], [11, hi, front], [14.4, hi, front], [16.6, hi - 0.5, front], [17.5, hi - 2.0, front], [17.6, 0, front], [17.5, lo + 2.0, front], [16.6, lo + 0.5, front], [14.4, lo, front], [10, lo, front], [6, lo, front], [4, lo, front], [3, lo, 1.4], [2.6, lo, 0.6]])
  tube(g, l, r, gold, { n: 320 })
  for (const y of [hi, lo]) {
    tube(g, line([[9.4, y, front], [13.4, y, front]]), r + 0.07, white, { n: 6 })
    const leg = line([[8.6, y, front], [9.8, y, front]])
    ferrule(g, leg, 0.5, r + 0.08, white, 0.9)
  }
  rod(g, [15.6, lo + 0.4, front], [15.6, hi - 0.4, front], 0.2, white)
  // the water key on the slide's bow
  rod(g, [17.9, -1.6, front], [18.5, -1.7, front], 0.26, white)
  sweep(g, [[18.55, -1.8, front, 0.24, 0.08], [18.75, -0.4, front, 0.14, 0.08], [18.6, 1.4, front, 0.22, 0.08]], gold, { side: V(0, 0, 1), n: 20 })
  // the receiver, and the mouthpiece in it
  const rec = along(g, [-17.4, hi, front], [-1, 0, 0])
  turned(rec, white, [[0.62, 0], [0.74, 0.1, 0.06], [0.72, 2.8], [0.84, 3, 0.08], [0.84, 3.7, 0.08], [0.5, 3.75]])
  mouthpiece(g, [-20.6, hi, front], [-1, 0, 0], 7.2, 1.36, white)
  // the third valve's long slide with its ring, behind the lead pipe's lower leg; the first valve's with its saddle, before the
  // bell's tail; the second's short one towards us
  slide(g, { at: [3.2, -2.1, -0.5], w: 1.1, len: 10.4, r: 0.56, turn: Math.PI / 2 }, gold, white)
  slide(g, { at: [-3.2, -2.5, 0.5], w: 1.1, len: 7.0, r: 0.56, turn: -Math.PI / 2 }, gold, white)
  slide(g, { at: [0, -1.4, 0.8], w: 0.9, len: 3.4, r: 0.54, tip: -Math.PI / 2 + 0.25, knob: false }, gold, white)
  put(g, new T.TorusGeometry(1.15, 0.17, 12, 50), white, [8.4, 0.6, -0.5])
  put(g, new T.TorusGeometry(1.05, 0.2, 12, 40, Math.PI), white, [-6.2, 0.05, 0.5], { r: [0, 0, Math.PI] })
  // the hook for the little finger, open towards the bell, and the braces between the tubes
  put(g, new T.TorusGeometry(0.95, 0.17, 12, 40, Math.PI * 1.25), gold, [6, hi + 1.5, front], { r: [0, 0, Math.PI * 0.3] })
  for (const x of [-9.5, 7.4]) tube(g, line([[x, hi, front - 0.4], [x + 0.3, hi + 0.35, 0], [x, hi, back + 0.4]]), 0.2, gold, { n: 20 })
  rod(g, [-10.6, lo + 0.5, -1], [-10.6, hi - 0.5, -1.6], 0.2, gold)
  return g
}

/** A tuba in B flat with four pistons in front, 96 cm, its bell 44 cm wide; it stands on its bottom bow. */
export function tuba() {
  const g = new T.Group()
  const gold = brass({ roughness: 0.2 })
  const white = nickel()
  // the great tube from the valves up to the bell: inner bow, over the top behind the bell, down and round the bottom, up and out
  const { c, rad } = horned(g, [
    [-3.6, 36, 5.2, 1.5], [-4.4, 27, 5.4, 1.7], [-3.4, 19, 5.4, 1.95], [1.2, 14.6, 5, 2.15], [7.2, 15.2, 4, 2.35], [12.6, 21, 2, 2.5], [15.2, 31, 0, 2.7],
    [15.4, 46, -2.4, 2.95], [13.6, 59, -4.2, 3.2], [7, 67.4, -5.6, 3.4], [-1.6, 68.6, -4.4, 3.6], [-9.2, 63.6, -2, 3.85], [-12.6, 53, -0.4, 4.1], [-13, 38, 0, 4.4],
    [-12.4, 22, 0, 4.75], [-8.6, 10, 0, 5.1], [-1, 5.6, 0, 5.4], [6.2, 10.4, 0, 5.7], [8.6, 22, 0, 6.0], [8.2, 40, 0, 6.4], [7.2, 54, 0, 7.0], [6.4, 65, 0, 7.8], [5.8, 74, 0, 8.9], [5.4, 81, 0, 10.4], [5.2, 86, 0, 12.3], [5, 90, 0, 14.8], [4.9, 93, 0, 18], [4.8, 95, 0, 22],
  ], gold, { n: 460, M: 110 })
  rim(g, c, rad(1), 0.42, gold)
  // garlands round the bows where the parts meet, and the guard under the bottom bow
  for (const u of [0.09, 0.3, 0.43, 0.555, 0.665, 0.785]) ferrule(g, c, u, rad(u) + 0.02, white, 1.8)
  sweep(g, [[-8.4, 5.4, 0, 1.2, 0.2], [-5, 1.6, 0, 1.6, 0.2], [-1, 0.2, 0, 1.7, 0.2], [2.8, 1.8, 0, 1.6, 0.2], [6.2, 5.2, 0, 1.2, 0.2]], white, { side: V(0, 0, 1), n: 50 })
  // four pistons side by side across the front, their buttons to the player's right hand (our left)
  const ys = [55.6, 51.4, 47.2, 43]
  const z = 8.6
  ys.forEach((y, i) => {
    piston(g, [8.4, y, z], [-1, 0, 0], { r: 1.75, len: 14.4, up: 2.2 }, gold, white)
    if (i) for (const x of [5.4, -1.6]) rod(g, [x, y + 0.8, z], [x, ys[i - 1] - 0.8, z], 0.95, gold)

  })
  const s = (at, w, len, turn, tip = 0) => slide(g, { at, w, len, r: 1.0, turn, tip }, gold, white)
  s([1.4, 56.8, z + 0.4], 1.75, 12.5, Math.PI)
  s([8.8, 51.4, z - 0.2], 1.5, 5.6, Math.PI / 2 - 0.1)
  s([4.4, 42, z + 0.6], 1.8, 13.5, 0.12)
  s([-0.6, 42, z + 0.6], 1.8, 20, -0.04)
  // from the last valve into the great tube
  tube(g, line([[-3.4, 43, z], [-5.2, 41.6, z - 0.8], [-4.4, 38.4, 6.4], [-3.6, 35.4, 5.2]]), 1.4, gold, { n: 40 })
  // the mouthpipe round the bell to the first valve
  const m = line([[-20.4, 75.4, -5], [-16, 74.2, -1], [-10, 72.4, 4.4], [-3, 70.4, 8.4], [4, 66.6, 9.6], [7, 61.6, 9.2], [6, 57, z]])
  tube(g, m, (u) => 0.62 + 0.36 * u, gold, { n: 160 })
  ferrule(g, m, 0.02, 0.72, white, 2.6)
  ferrule(g, m, 0.72, 0.92, white, 1.2)
  mouthpiece(g, m.getPointAt(0).toArray(), m.getTangentAt(0).negate().toArray(), 9, 2.05, white)
  // braces
  for (const [p, q] of [[[-9.4, 50, 2.4], [-5.8, 50, 7.6]], [[10.2, 30, 3], [13.6, 30, 1.4]], [[-6, 70.6, 5.4], [-4, 69.6, -1]], [[-8.6, 26, 2], [-5.4, 26, 4.6]]]) {
    rod(g, p, q, 0.34, white)
    for (const e of [p, q]) ball(g, e, 0.62, white, [1, 1, 0.6])
  }
  return g
}

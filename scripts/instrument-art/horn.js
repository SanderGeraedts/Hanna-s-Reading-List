// A double French horn (T-0282). Units are cm; the coil lies in the picture's plane with its middle at 0, 0, the bell to our right.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, V, arc, brass as lacquer, ferrule as band, line, mouthpiece, nickel as white, put, slide as hairpin, tube as pipe, turned } from './kit.js'

export function horn() {
  const g = new T.Group()
  const brass = lacquer()
  const nickel = white()
  const tube = (c, rad, n = 160, mat = brass, M = 40) => pipe(g, c, rad, mat, { n, M })
  const ferrule = (c, u, r, len) => band(g, c, u, r, nickel, len)
  const round = (R, from, to, z = 0, n = 14, z2 = z, R2 = R) => arc(0, 0, R, from, to, z, n, z2, R2)
  // the bell branch: over the top, down our left, along the bottom, then out to the right and wide open
  const R = 14.2
  const bell = line([[2.8, 1.9, -0.6], [6.0, 4.4, -1.2], [8.3, 7.4, -1.5], [8.4, 10.0, -1.6], ...round(R, 66, 262, -1.6, 20), [2.6, -14.3, -1.4], [7, -13.6, -1.2], [11.4, -12.4, -1], [15.6, -10.8, -0.8], [19.4, -9.0, -0.7]])
  const bellR = (u) => {
    const s = Math.min(1, u)
    const thin = 0.72 + 1.5 * s ** 2.2
    const x = Math.max(0, (s - 0.72) / 0.28)
    return thin + 1.9 * x + 11.4 * x ** 5.2 * (0.55 + 0.45 * x)
  }
  tube(bell, bellR, 320, brass, 96)
  {
    const end = bell.getPointAt(1)
    const o = put(g, new T.TorusGeometry(bellR(1), 0.24, 16, 120), brass, end.toArray())
    o.quaternion.setFromUnitVectors(V(0, 0, 1), bell.getTangentAt(1))
  }
  ferrule(bell, 0.6, bellR(0.6), 1.6)
  ferrule(bell, 0.2, bellR(0.2))
  // the F side: from the change valve once and a half round and into the first valve, its tuning slide on our left
  const thin = 0.62
  const f = line([[7, 1.4, 0], [8.2, -1.6, 0.2], [8.9, -5.2, 0.6], [7.6, -9.2, 0.9], ...round(12.7, -62, -330, 1.0, 30, 0.2, 12.2), [10.4, 1.6, 0], [9.6, -3.4, -0.3], ...round(10.6, -38, -196, -0.5, 18, -0.4, 10.4), [-8.4, 2.4, -0.3], [-5.6, 1.6, 0]])
  tube(f, thin, 420)
  for (const u of [0.045, 0.62, 0.8, 0.965]) ferrule(f, u, thin)
  // the B flat side: from the change valve up and over the top, behind the others
  const b = line([[7, 1.4, -0.4], [8.6, 4.2, -0.6], [8.8, 7.2, -0.7], ...round(11.3, 46, 158, -0.7, 14, -0.6, 10.8), [-9.6, 1.8, -0.6], [-7.6, 0.6, -0.4], [-5.6, 1.6, -0.2]])
  tube(b, thin, 240)
  for (const u of [0.12, 0.5, 0.9]) ferrule(b, u, thin)
  // nickel legs where a tuning slide is drawn out, with its pull knob
  for (const [c, u0, u1] of [[f, 0.29, 0.345], [f, 0.4, 0.455], [b, 0.24, 0.32], [b, 0.62, 0.7]]) {
    const pts = Array.from({ length: 9 }, (_, i) => c.getPointAt(u0 + ((u1 - u0) * i) / 8).toArray())
    tube(line(pts), thin + 0.07, 40, nickel)
    ferrule(c, u0, thin + 0.05, 0.8)
    ferrule(c, u1, thin + 0.05, 0.8)
  }
  // the lead pipe, from the mouthpiece over the top and into the valves
  const lead = line([[-21.6, 16.4, 3.2], [-15, 15.9, 2.8], [-9, 15.1, 2.4], [-3, 14.0, 2.3], [3.4, 12.4, 2.3], [8.4, 8.8, 2.3], [9.4, 4.6, 2.2], [7.2, 2.0, 2.1]])
  tube(lead, (u) => 0.42 + 0.22 * u, 160)
  ferrule(lead, 0.03, 0.5, 1.8)
  ferrule(lead, 0.97, 0.63)
  mouthpiece(g, lead.getPointAt(0).toArray(), lead.getTangentAt(0).negate().toArray(), 6.3, 1.22, nickel)
  // three rotary valves in a row and the change valve, each a drum with a cap, an arm and its screw
  const at = [[-5.6, 1.6], [-1.4, 1.75], [2.8, 1.9], [7.0, 1.4]]
  for (const [i, [x, y]] of at.entries()) {
    const o = new T.Group()
    turned(o, brass, [[0.01, -2.4], [1.75, -2.4, 0.2], [1.75, 2.2, 0.15], [1.4, 2.25], [0.01, 2.25]])
    turned(o, nickel, [[1.86, 1.75], [1.92, 2.1, 0.1], [1.8, 2.5, 0.18], [1.2, 2.62], [1.1, 2.8, 0.1], [0.01, 2.9]])
    put(o, new T.CylinderGeometry(0.34, 0.34, 0.5, 20), nickel, [0, 3.0, 0])
    put(o, new RoundedBoxGeometry(2.3, 0.3, 0.55, 4, 0.13), nickel, [0.75, 3.15, 0], { r: [0, 0.5 + i * 0.1, 0] })
    o.rotation.x = Math.PI / 2
    o.position.set(x, y, 0.9)
    g.add(o)
  }
  for (let i = 0; i < 3; i++) {
    const [p, q] = [at[i], at[i + 1]]
    for (const z of [0, 1.9]) tube(line([[p[0], p[1], z], [q[0], q[1], z]]), () => 0.66, 8)
  }
  // slides: the long F side in front, the short B flat side behind, each a hairpin with nickel legs
  const slide = (x, y, w, len, z, turn = 0, up = false) => hairpin(g, { at: [x, y, z], w, len, turn: turn + (up ? Math.PI : 0) }, brass, nickel)
  slide(-5.9, 0.4, 0.95, 8.6, 1.7, -0.3)
  slide(-1.5, 0.4, 0.95, 7.0, 1.7, -0.06)
  slide(3.2, 0.5, 0.95, 9.4, 1.7, 0.2)
  slide(-4.2, 2.8, 0.9, 5.6, 0.2, 0.2, true)
  slide(0.4, 3, 0.9, 5.0, 0.2, 0, true)
  slide(4.6, 3, 0.9, 6.2, 0.2, -0.16, true)
  // finger levers at the left, their rods to the valves
  const rodY = (y0, y1, x, z, r) => put(g, new T.CylinderGeometry(r, r, Math.abs(y1 - y0), 16), nickel, [x, (y0 + y1) / 2, z])
  rodY(2.2, 9.6, -11.9, 4.0, 0.24)
  for (const y of [2.2, 9.6]) { put(g, new T.SphereGeometry(0.42, 18, 14), nickel, [-11.9, y, 4.0]); tube(line([[-11.9, y, 4.0], [-12.1, y, 2.2], [-12.3, y * 0.98, 0.4]]), () => 0.22, 10, nickel) }
  for (let i = 0; i < 3; i++) {
    const y = 8.4 - i * 2.35
    put(g, new T.SphereGeometry(1, 40, 28), nickel, [-14.2, y, 4.25], { r: [0, 0.16, 0.05], s: [2.3, 0.82, 0.2] })
    const v = at[i]
    tube(line([[-11.7, y - 0.2, 4.1], [-9.6, y - 1.2, 4.2], [v[0] - 1.0, v[1] + 1.0, 4.1], [v[0] + 0.2, v[1] + 0.6, 4.0]]), () => 0.15, 40, nickel)
  }
  put(g, new T.SphereGeometry(1, 36, 24), nickel, [-10.4, 0.2, 3.9], { r: [0, 0, -0.5], s: [0.85, 1.8, 0.2] })
  tube(line([[-10.2, 0.8, 3.8], [-7, 5.6, 3.9], [2, 5.2, 4], [6.8, 2.2, 4]]), () => 0.15, 40, nickel)
  // the hook for the little finger, and braces between the coils
  put(g, new T.TorusGeometry(1.15, 0.26, 14, 40, Math.PI * 1.35), brass, [-14.6, 0.2, 2.2], { r: [0, 0, 0.6] })
  for (const [r0, r1, a, z] of [[10.5, 14.1, 205, 0.2], [10.6, 14.1, 252, 0.2], [11.2, 14.1, 118, 0]]) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
    tube(line([[c * r0, s * r0, z], [c * r1, s * r1, z]]), () => 0.24, 6, nickel)
  }
  return g
}

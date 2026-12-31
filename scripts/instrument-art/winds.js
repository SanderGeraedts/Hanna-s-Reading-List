// The flute and the bassoon, part by part (T-0282, D-0171). Units are cm; y runs up the tube, the keys are in front (+z).
import { T, along, ferrule, lacquered, line, put, rod, smooth, std, sweep, tube, turned } from './kit.js'
import { blades, grain, keywork, silver } from './woodwinds.js'

/** A concert flute with a C foot, 67 cm: foot joint below, then the body with its keys, then the head joint with the lip plate. */
export function flute() {
  const g = new T.Group()
  const metal = std('#eceef2', { metalness: 1, roughness: 0.16, envMapIntensity: 1.1 })
  const R = 0.96
  turned(g, metal, [[0.8, 0], [R, 0, 0.05], [R, 12.6], [R, 45], [R * 0.98, 47], [0.9, 66], [0.01, 66]])
  turned(g, std('#23252b', { roughness: 0.8, side: T.DoubleSide }), [[0.82, 0.02], [0.8, 6]], { cast: false })
  // the rings at the foot, both joins and the crown
  const k = keywork(g, () => R, metal, metal)
  for (const [y, h, r] of [[0, 0.3, 1.06], [12.7, 0.25, 1.12], [13.05, 1.5, 1.06], [14.65, 0.25, 1.12], [43.6, 0.3, 1.14], [44, 2.6, 1.07], [46.7, 0.3, 1.14]]) k.band(y, h, r)
  turned(g, metal, [[0.9, 65.6], [1.06, 65.62, 0.05], [1.06, 65.95, 0.05], [0.98, 66.05], [0.98, 67.2], [1.06, 67.3, 0.05], [0.9, 67.75, 0.2], [0.01, 67.85]])
  // the lip plate on its little chimney, with the hole she blows across
  {
    const o = new T.Group()
    turned(o, metal, [[0.72, -0.4], [0.68, 0.3], [0.01, 0.3]])
    put(o, new T.SphereGeometry(1, 48, 32), metal, [0, 0.16, 0], { s: [1.5, 0.3, 1.95] })
    put(o, new T.CylinderGeometry(0.5, 0.5, 0.03, 36), std('#0c0c10', { roughness: 1 }), [0, 0.46, 0], { s: [1, 1, 1.2] })
    k.facing(o, 60.6, 0, 0)
  }
  // the long rods, and every key in its row: C sharp, C, B, B flat, A, the two G keys a little aside, F sharp, F, E, D
  const side = 1.0
  k.rod(15.4, 28.6, side, { posts: [21.4] })
  k.rod(29.4, 42.8, side, { posts: [36] })
  k.rod(1.3, 11.8, side, { posts: [7.4] })
  const cup = (y, r, a = 0) => {
    k.cup(y, a, r, [y + 0.1, side])
    // the cup's rounded cap
    const o = new T.Group()
    turned(o, metal, [[r * 0.42, 0.18], [r * 0.4, 0.27, 0.04], [0.01, 0.3]])
    k.facing(o, y, a, 0.3)
  }
  for (const [y, r] of [[41.6, 0.42], [39.6, 0.72], [37.2, 0.78], [35, 0.8], [32.7, 0.8], [25.5, 0.82], [23.2, 0.82], [20.8, 0.84], [18.3, 0.84]]) cup(y, r)
  cup(30.3, 0.82, -0.22)
  cup(27.95, 0.82, -0.22)
  // trill keys: two small cups up by the head, their levers between the finger keys
  k.cup(42.6, -0.75, 0.34, null)
  k.cup(38.4, -0.95, 0.34, null)
  k.bar([[42.6, -0.75, 0.52, 0.1], [40, -1.15, 0.5, 0.1], [26.4, -1.15, 0.5, 0.1], [24.6, -0.8, 0.55, 0.16], [24.1, -0.62, 0.6, 0.3]])
  k.bar([[38.4, -0.95, 0.52, 0.1], [36, -1.4, 0.5, 0.1], [23.6, -1.4, 0.5, 0.1], [22.4, -0.85, 0.55, 0.16], [21.95, -0.66, 0.6, 0.3]])
  // the G sharp lever for the little finger
  k.bar([[29.5, 1.1, 0.45, 0.13], [30.4, 1.5, 0.6, 0.28], [31.6, 1.55, 0.62, 0.34]])
  // the foot: E flat, C sharp and C, with the little finger's plates and their two rollers
  cup(10.4, 0.84); cup(6.6, 0.86); cup(3.0, 0.86)
  k.bar([[10.6, 0.95, 0.6, 0.14], [11.4, 1.25, 0.75, 0.42], [12.6, 1.3, 0.7, 0.5], [13.3, 1.25, 0.6, 0.4]])
  k.bar([[7, 0.95, 0.6, 0.14], [8.4, 1.25, 0.75, 0.38], [9.6, 1.28, 0.7, 0.44]])
  for (const y of [10.2, 10.55]) k.bar([[y, 1.02, 0.86, 0.14], [y, 1.25, 0.88, 0.14], [y, 1.48, 0.86, 0.14]], 0.14)
  return g
}

/**
 * A German bassoon, 134 cm: the oval boot with its U-shaped bore, the wing joint (our left) with the finger holes and the
 * bocal, the long joint (our right) and the bell with its pale ring.
 */
export function bassoon() {
  const g = new T.Group()
  const wood = std('#ffffff', { map: grain('#5d2013', '30,6,3', '150,66,38'), roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.16, envMapIntensity: 0.6, side: T.DoubleSide })
  const metal = silver()
  const [xW, xL] = [-2.35, 2.3]
  // the boot: an oval block, a metal cap below and a band above, its two sockets on top
  const boot = (y0, y1, a0, a1, m, sq = 0.62) => sweep(g, [[0, y0, 0, a0[0], a0[1]], [0, (y0 + y1) / 2, 0, (a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2], [0, y1, 0, a1[0], a1[1]]], m, { sq, n: 30, M: 64 })
  boot(1.6, 42, [4.25, 2.7], [4.5, 2.55], wood)
  boot(0, 3.2, [4.2, 2.65], [4.36, 2.8], metal)
  boot(3.2, 3.7, [4.5, 2.95], [4.5, 2.95], metal)
  boot(40.6, 42.3, [4.62, 2.68], [4.62, 2.68], metal)
  boot(39.9, 40.4, [4.6, 2.66], [4.6, 2.66], metal)
  const joint = (x, pts, m = wood) => { const o = new T.Group(); o.position.x = x; g.add(o); turned(o, m, pts); return o }
  // the long joint and the bell
  const long = joint(xL, [[1.3, 42], [1.72, 42.4, 0.1], [1.72, 44], [1.68, 98], [2.02, 98.4, 0.15], [2.02, 101.6, 0.15], [1.5, 101.8]])
  const bell = joint(xL, [[1.5, 101.6], [1.78, 102, 0.1], ...smooth([[1.76, 103], [1.8, 110], [2.0, 118], [2.36, 124], [2.42, 127], [2.16, 131], [2.2, 131.6]], 50), [2.2, 131.9]])
  turned(bell, std('#f4ead4', { roughness: 0.35, clearcoat: 0.5 }), [[1.9, 131.7], [2.42, 131.75, 0.1], [2.42, 133.6, 0.25], [1.8, 133.7], [1.7, 132.4]])
  turned(bell, std('#120807', { roughness: 0.9, side: T.DoubleSide }), [[1.8, 133.4], [1.5, 126]], { cast: false })
  // the wing joint: a round tube with the thick wing that the slanting finger holes go through
  const wing = joint(xW, [[1.2, 42], [1.5, 42.4, 0.1], [1.5, 44], [1.42, 66], [1.36, 90], [1.62, 90.4, 0.12], [1.62, 92.4, 0.12], [0.6, 92.6]])
  sweep(wing, [[-0.25, 60.5, 0.4, 0.5, 0.4], [-0.45, 63, 0.7, 1.45, 1.25], [-0.5, 68, 0.95, 1.6, 1.45], [-0.5, 77, 0.95, 1.55, 1.42], [-0.4, 83.6, 0.75, 1.4, 1.25], [-0.25, 86, 0.4, 0.5, 0.4]], wood, { sq: 0.75, M: 40, n: 60 })
  const kW = keywork(wing, (y) => (y > 61 && y < 86 ? 2.42 : 1.42), metal, wood)
  const kL = keywork(long, () => 1.7, metal, wood)
  const kB = keywork(bell, (y) => (y > 118 ? 2.3 : 1.82), metal, wood)
  // the boot's front is nearly flat: its keys lie on a much larger round
  const front = new T.Group()
  front.position.z = -9.24
  g.add(front)
  const kF = keywork(front, () => 12, metal, wood)
  for (const y of [101.9, 98.2]) kB.band(y, 0.45, 2.12)
  kW.band(92.2, 0.5, 1.7)
  kW.band(43, 0.5, 1.62)
  kL.band(43, 0.5, 1.84)
  // the three open holes of the left hand, small keys between them and the rods beside
  for (const y of [82, 74.6, 67.2]) kW.ring(y, -0.2, 0.72, null)
  kW.rod(62, 88.4, 0.72, { posts: [70, 79], h: 0.4, r: 0.16 })
  kW.cup(88.2, 0.1, 0.62, [88, 0.72]); kW.cup(78.2, 0.12, 0.55, [78, 0.72]); kW.cup(70.8, 0.1, 0.55, [70.6, 0.72])
  kW.cup(58.2, -0.15, 0.85, [58.4, -1])
  kW.rod(46, 60, -1, { posts: [53], r: 0.15 })
  kW.cup(50.6, 0.05, 0.95, [50.8, -1])
  kW.bar([[64.6, -0.95, 0.5, 0.4], [62.8, -1.0, 0.55, 0.5], [61, -1, 0.5, 0.2], [59, -1, 0.42, 0.18]], 0.1)
  kW.bar([[66, -1.45, 0.5, 0.36], [63.6, -1.5, 0.55, 0.45], [61, -1.35, 0.5, 0.18], [57, -1, 0.42, 0.18]], 0.1)
  // the right hand on the boot: two open holes, the plate below them, the big F and G pads and the little finger's plates
  const at = (y, x) => [y, Math.asin(x / 12)]
  kF.ring(...at(34.4, -1.8), 0.74, null)
  kF.ring(...at(27.6, -1.8), 0.78, null)
  kF.cup(...at(21.6, -1.6), 0.95, at(21.8, 2.9), { hole: true })
  kF.cup(...at(30.8, 0.9), 0.62, at(31, 2.9)); kF.cup(...at(24.8, 1), 0.7, at(25, 2.9))
  kF.rod(5.4, 37.6, at(0, 2.9)[1], { posts: [15.4, 27], r: 0.16, h: 0.45 })
  kF.cup(...at(16.2, 0.1), 1.55, at(16.4, 2.9)); kF.cup(...at(9.4, 0.2), 1.7, at(9.6, 2.9))
  kF.bar([[19.2, -0.17, 0.5, 0.45], [17.8, -0.19, 0.6, 0.62], [15.8, -0.2, 0.55, 0.5], [13, -0.15, 0.5, 0.2], [10.4, -0.04, 0.6, 0.18]], 0.1)
  kF.bar([[14.4, -0.27, 0.45, 0.4], [12.8, -0.28, 0.5, 0.55], [11, -0.27, 0.45, 0.4]], 0.1)
  // the hand rest
  rod(g, [-4.3, 33, 0.8], [-5.6, 33.4, 1.6], 0.2, metal)
  put(g, new T.SphereGeometry(1, 30, 22), lacquered('#2a100a'), [-6.1, 33.4, 2.2], { s: [0.7, 1.9, 1.7], r: [0, 0, 0.2] })
  // the long joint's great pads and the bell's key
  kL.rod(46, 97, 0.95, { posts: [58, 70, 84], r: 0.17, h: 0.45 })
  kL.rod(48, 95, -1, { posts: [61, 78], r: 0.15, h: 0.45 })
  for (const [y, r] of [[52.6, 1.35], [63.6, 1.4], [76.4, 1.4], [90, 1.45]]) kL.cup(y, 0.1, r, [y + 0.3, 0.95], { h: 0.4 })
  for (const y of [57.4, 69.6, 83.2]) kL.cup(y, -0.5, 0.6, [y, -1])
  kL.bar([[96.4, 0.95, 0.5, 0.17], [100, 0.8, 0.95, 0.16], [106, 0.5, 0.6, 0.17], [111, 0.12, 0.65, 0.2]], 0.1)
  kB.cup(112.6, 0.08, 1.3, null, { h: 0.4 })
  for (const y of [105, 108]) kB.post(y, 0.5, 0.45)
  // the bocal, a silver crook out of the wing joint, and the reed on its end
  const c = line([[xW, 91.5], [xW, 96], [-2.7, 100.4], [-4.8, 104.6], [-9, 107.2], [-14, 107], [-19, 104.4], [-23.4, 100.8]])
  tube(g, c, (u) => 0.52 - 0.26 * u, metal, { n: 140 })
  ferrule(g, c, 0.09, 0.55, metal, 1.4)
  ferrule(g, c, 0.52, 0.42, metal, 0.7)
  const reed = along(g, c.getPointAt(1).toArray(), c.getTangentAt(1).toArray())
  const cane = blades()
  cane.scale.set(2.25, 1.75, 1.7)
  cane.position.y = -65.05 * 1.75 + 1.4
  cane.rotation.y = 0.5
  reed.add(cane)
  turned(reed, std('#a4312f', { roughness: 0.8 }), [[0.34, 0.2], [0.44, 0.3, 0.05], [0.56, 0.9], [0.46, 1.6, 0.05], [0.4, 1.7]])
  for (const y of [1.9, 2.5]) put(reed, new T.TorusGeometry(0.6, 0.05, 8, 30), std('#d9b45c', { metalness: 1, roughness: 0.3 }), [0, y, 0], { r: [Math.PI / 2, 0, 0], s: [1.1, 0.8, 1] })
  return g
}


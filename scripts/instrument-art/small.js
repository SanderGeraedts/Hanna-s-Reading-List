// The night stage's soft instruments (T-0282, D-0171), of which only the harp, the flute and the glockenspiel are in the orchestra too.
// They are shown about 50 px high, so they are simpler. Units are cm, standing on y = 0.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, V, arc, ball, brass, lacquered, line, put, rod, std, sweep, tube, turned } from './kit.js'

const steel = () => std('#dfe3ea', { metalness: 1, roughness: 0.2, side: T.DoubleSide })
const wire = () => std('#f1e7cd', { roughness: 0.5 })
const dark = () => std('#241712', { roughness: 0.7 })
const box = (g, w, h, d, r, mat, at, o) => put(g, new RoundedBoxGeometry(w, h, d, 6, r), mat, at, o)
const hole = (g, r, at, o) => put(g, new T.CircleGeometry(r, 40), std('#150c08', { roughness: 1 }), at, { cast: false, ...o })

/** A lyre: a sound box with two curved arms, a yoke and seven strings. */
export function lyre() {
  const g = new T.Group()
  const wood = lacquered('#b06f33')
  sweep(g, [[0, 0, 0, 5, 1.4], [0, 2, 0, 9, 2.3], [0, 7, 0, 10.4, 2.6], [0, 12, 0, 9, 2.2], [0, 14.5, 0, 6.6, 1.5]], wood, { sq: 0.85, M: 60, soft: true })
  for (const e of [-1, 1]) {
    sweep(g, [[e * 7.4, 11, 0, 1.6, 1.1], [e * 10.6, 17, 0, 1.4, 1], [e * 11.2, 25, 0, 1.15, 0.9], [e * 8.6, 32, 0, 1, 0.85], [e * 9.6, 37.4, 0, 0.9, 0.8]], wood, { side: V(1, 0, 0), sq: 0.9, soft: true })
    ball(g, [e * 9.9, 38.2, 0], 1.45, brass())
  }
  rod(g, [-11.4, 34, 0.6], [11.4, 34, 0.6], 0.85, lacquered('#6b3514'))
  hole(g, 2.4, [0, 8, 2.62])
  box(g, 7.4, 0.9, 1.4, 0.3, dark(), [0, 3.6, 2.8])
  for (let i = -3; i <= 3; i++) { rod(g, [i * 0.95, 3.8, 3.4], [i * 1.7, 34, 1.5], 0.2, wire()); ball(g, [i * 1.7, 34, 1.5], 0.5, brass()) }
  return g
}
/** A celesta: a small upright case with a keyboard, its bars hidden behind the panel. */
export function celesta() {
  const g = new T.Group()
  const [wood, deep] = [lacquered('#6f3a1c'), lacquered('#4c2410')]
  box(g, 88, 62, 26, 2, wood, [0, 55, -10])
  box(g, 92, 3, 32, 1.4, deep, [0, 87.6, -9])
  box(g, 74, 30, 1.4, 1, deep, [0, 68, 3.2])
  box(g, 88, 5, 26, 1.6, wood, [0, 46, 12])
  for (const e of [-1, 1]) { box(g, 4, 11, 27, 1.6, wood, [e * 42.4, 52, 12]); box(g, 5, 46, 5, 1.6, wood, [e * 41, 23, 20]); box(g, 5, 30, 24, 1.4, wood, [e * 41.4, 14, -10]); box(g, 6, 3, 34, 1.2, deep, [e * 41.2, 1.6, 4]) }
  const n = 21
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 3.8
    box(g, 3.6, 1.8, 17, 0.4, std('#f7f0e2', { roughness: 0.25, clearcoat: 0.6 }), [x, 50.4, 14])
    if (![2, 6].includes(i % 7) && i < n - 1) box(g, 2.1, 2.6, 10.5, 0.4, std('#1b181a', { roughness: 0.3 }), [x + 1.9, 52, 10.4])
  }
  rod(g, [-3, 2, 6], [-3, 2, 14], 1.3, brass())
  rod(g, [3, 2, 6], [3, 2, 14], 1.3, brass())
  box(g, 80, 4, 3, 1, deep, [0, 8, -4])
  box(g, 12, 9, 4, 1, deep, [0, 4.5, 4])
  return g
}
/** A vibraphone: steel-gold bars over their tubes, in a frame on wheels. */
export function vibraphone() {
  const g = new T.Group()
  const [bar, pipe, frame] = [std('#ead09a', { metalness: 0.6, roughness: 0.25, clearcoat: 0.5 }), steel(), std('#3a3740', { metalness: 0.55, roughness: 0.45 })]
  const n = 15
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const x = (i - (n - 1) / 2) * 6.4
    box(g, 5.6, 1.5, 34 - 13 * t, 0.5, bar, [x, 82, 9])
    if (![2, 6].includes(i % 7) && i < n - 1) box(g, 5.4, 1.5, 30 - 11 * t, 0.5, bar, [x + 3.2, 86, -17])
    // the tubes hang in a curve, longest at the low end
    const len = 48 - 34 * t ** 0.8
    rod(g, [x, 78, 9], [x, 78 - len, 9], 2.5, pipe)
  }
  box(g, 104, 5, 3, 1.2, frame, [0, 77, 27])
  for (const e of [-1, 1]) {
    box(g, 4, 6, 60, 1.4, frame, [e * 51, 77.6, -2])
    for (const z of [-22, 22]) { rod(g, [e * 51, 76, z * 0.7], [e * 51, 8, z], 1.9, frame); ball(g, [e * 51, 4, z], 4, std('#1d1b20', { roughness: 0.8 }), [0.6, 1, 1]) }
    rod(g, [e * 51, 14, -22], [e * 51, 14, 22], 1.6, frame)
  }
  rod(g, [-51, 14, 0], [51, 14, 0], 1.6, frame)
  box(g, 15, 2, 14, 0.8, frame, [0, 12, 8])
  for (const [a, b] of [[-14, -34], [8, 26]]) { rod(g, [a, 87, 4], [b, 86, 30], 0.7, lacquered('#c99a5a')); ball(g, [a, 87.4, 4], 3.6, std('#8b5fae', { roughness: 0.9 })) }
  return g
}
/** A music box: a wooden box with its lid up, the pinned cylinder and the comb inside, the crank at the side. */
export function musicBox() {
  const g = new T.Group()
  const [wood, inside, gold] = [lacquered('#7c3f22'), std('#7d2f45', { roughness: 0.9 }), brass()]
  box(g, 18, 1.4, 12, 0.5, wood, [0, 0.7, 0])
  for (const [w, d, x, z] of [[18, 1.1, 0, 5.5], [18, 1.1, 0, -5.5], [1.1, 11, 8.5, 0], [1.1, 11, -8.5, 0]]) box(g, w, 7.4, d, 0.4, wood, [x, 4, z])
  box(g, 16, 0.4, 10, 0.1, inside, [0, 3.4, 0])
  rod(g, [-5.6, 5.8, -0.6], [5.6, 5.8, -0.6], 1.9, gold)
  for (let i = 0; i < 70; i++) { const a = i * 2.399; ball(g, [-5.2 + (i % 24) * 0.45, 5.8 + Math.sin(a) * 1.95, -0.6 + Math.cos(a) * 1.95], 0.14, gold) }
  for (let i = 0; i < 20; i++) box(g, 0.42, 0.2, 3.4 - i * 0.06, 0.05, steel(), [-5 + i * 0.52, 6, 3.1])
  const lid = new T.Group()
  lid.position.set(0, 7.8, -5.6)
  lid.rotation.x = -1.18
  g.add(lid)
  box(lid, 18, 1.3, 12, 0.5, wood, [0, 0.6, 6])
  box(lid, 15.6, 0.3, 9.6, 0.1, inside, [0, -0.1, 6])
  put(lid, new T.TorusGeometry(2.2, 0.22, 10, 40), gold, [0, -0.3, 6], { r: [Math.PI / 2, 0, 0] })
  tube(g, line([[8.8, 4.6, 0], [10.6, 4.6, 0], [11.2, 4.4, 0], [11.4, 2.4, 0], [11.6, 1.9, 0], [13, 1.8, 0]]), 0.35, gold, { n: 40, M: 16 })
  ball(g, [13.4, 1.8, 0], 0.95, lacquered('#2a100a'))
  for (const [x, z] of [[-7.5, 5], [7.5, 5], [-7.5, -5], [7.5, -5]]) ball(g, [x, -0.2, z], 0.9, gold, [1, 0.6, 1])
  return g
}
/** A kalimba: a rounded wooden box with a sound hole, its steel tongues the longest in the middle. */
export function kalimba() {
  const g = new T.Group()
  sweep(g, [[0, 0, 0, 4.6, 1.2], [0, 0.8, 0, 6, 1.7], [0, 8, 0, 6.7, 1.8], [0, 15.6, 0, 6.5, 1.7], [0, 17.6, 0, 5.4, 1.3]], lacquered('#b5793d'), { sq: 0.45, M: 60, soft: true })
  hole(g, 1.75, [0, 5, 1.86])
  put(g, new T.TorusGeometry(1.85, 0.16, 10, 50), dark(), [0, 5, 1.86])
  const st = steel()
  box(g, 11, 0.8, 0.9, 0.3, lacquered('#5b2b13'), [0, 13.6, 2.1])
  rod(g, [-5.6, 14.6, 2.5], [5.6, 14.6, 2.5], 0.3, st)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 1.02
    const low = 7 + Math.abs(i - 5) * 0.75
    sweep(g, [[x, 17 - Math.abs(i - 5) * 0.12, 2.4, 0.36, 0.1], [x, 14, 2.7, 0.36, 0.1], [x, low + 1.5, 2.9, 0.38, 0.1], [x, low, 3.3, 0.42, 0.1]], st, { n: 24, M: 14 })
  }
  return g
}
/** Wind chimes: metal tubes on cords from a wooden disc on a little arm, the wooden clapper between them. */
export function windChimes() {
  const g = new T.Group()
  const [wood, pipe, cord] = [lacquered('#8a5228'), std('#d9e2ee', { metalness: 1, roughness: 0.18 }), std('#efe6d2', { roughness: 0.8 })]
  // it hangs from a stand of its own
  turned(g, lacquered('#5b2b13'), [[0.01, 0], [9, 0, 0.4], [9, 1.4, 0.6], [1.6, 2.2], [0.01, 2.2]])
  tube(g, line([[0, 1.6, -7], [0, 20, -7.4], [0, 40, -7], [0, 47.4, -5.6], [0, 49.6, -2], [0, 48.2, 0]]), 0.75, std('#4a4750', { metalness: 0.6, roughness: 0.42 }), { n: 60, M: 18 })
  turned(g, wood, [[0.01, 41], [7.8, 41, 0.3], [7.8, 42.6, 0.5], [0.01, 43.4]])
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; rod(g, [Math.cos(a) * 6, 42.6, Math.sin(a) * 6], [0, 48, 0], 0.13, cord) }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52
    const [x, z] = [Math.cos(a) * 6.6, Math.sin(a) * 6.6]
    const len = 17 + ((i * 5) % 6) * 2.6
    rod(g, [x, 41, z], [x, 37.4, z], 0.13, cord)
    rod(g, [x, 37.6, z], [x, 37.6 - len, z], 1.05, pipe)
  }
  rod(g, [0, 41, 0], [0, 10, 0], 0.13, cord)
  turned(g, wood, [[0.01, 25], [3.6, 25, 0.3], [3.6, 26.4, 0.3], [0.01, 26.6]])
  put(g, new T.SphereGeometry(1, 28, 20), wood, [0, 9, 0], { s: [2.6, 3.6, 0.5] })
  return g
}
/** A singing bowl of beaten bronze on its cushion, the wooden striker leaning in it. */
export function singingBowl() {
  const g = new T.Group()
  const bronze = std('#cf9a4a', { metalness: 1, roughness: 0.28, side: T.DoubleSide })
  turned(g, std('#7b2f55', { roughness: 0.75, sheen: 1, sheenColor: '#e79ac0' }), [[0.01, 0], [8, 0, 1.4], [9.6, 1.9, 1.6], [7.6, 3.8, 1], [0.01, 3.2]])
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ball(g, [Math.cos(a) * 9, 1.9, Math.sin(a) * 9], 0.5, brass()) }
  turned(g, bronze, [[0.01, 3.4], [4.6, 3.5, 0.8], ...arc(0, 12.2, 9.4, -62, -8, 0, 12).map(([x, y]) => [x, y]), [9.5, 12.8, 0.15], [9.1, 13, 0.1], [8.9, 12.2], ...arc(0, 12.2, 8.7, -10, -84, 0, 12).map(([x, y]) => [x, y])])
  put(g, new T.TorusGeometry(9.4, 0.12, 8, 90), bronze, [0, 11, 0], { r: [Math.PI / 2, 0, 0] })
  rod(g, [2, 6.4, 2], [11.4, 19.6, -2], 0.95, lacquered('#8a5228'), 0.8)
  rod(g, [3.4, 8.4, 1.4], [6, 12, 0.3], 1.15, std('#7b2f3a', { roughness: 0.9 }))
  return g
}
/** An ocarina: a glazed clay egg with its mouthpiece and finger holes. */
export function ocarina() {
  const g = new T.Group()
  const clay = std('#3f7f86', { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 })
  const o = new T.Group()
  o.position.y = 5.4
  o.rotation.z = 0.12
  g.add(o)
  sweep(o, [[-9.6, 0, 0, 0.5, 0.5], [-8.6, 0.1, 0, 2.2, 2], [-5, 0.3, 0, 3.7, 3.5], [0, 0.2, 0, 4.1, 3.9], [5, -0.2, 0, 3.2, 3], [8.6, -0.6, 0, 1.6, 1.5], [9.8, -0.7, 0, 0.5, 0.5]], clay, { side: V(0, 0, 1), sq: 1, M: 60, soft: true })
  sweep(o, [[-3.4, 2.6, 0, 1.5, 1.5], [-4.4, 5, 0, 1.45, 1.1], [-5.6, 7.6, 0, 1.3, 0.75]], clay, { side: V(0, 0, 1), sq: 0.7, M: 36 })
  put(o, new T.TorusGeometry(3.95, 0.16, 10, 60), std('#ead9a6', { roughness: 0.4 }), [-3.3, 0.3, 0], { r: [0, Math.PI / 2, 0] })
  for (const [x, y, r] of [[-1.2, 1.7, 0.62], [1.2, 1.7, 0.55], [3.4, 1.2, 0.48], [-0.4, -1.1, 0.55], [2, -1.1, 0.5], [4.4, -1, 0.42]]) {
    const z = Math.sqrt(Math.max(0, 1 - (y / 4) ** 2)) * (4.05 - Math.max(0, x - 1) * 0.2)
    hole(o, r, [x, y, z + 0.06], { r: [-y / 5, x / 24, 0] })
  }
  turned(g, lacquered('#5b2b13'), [[0.01, 0], [5.4, 0, 0.3], [5, 1.6, 0.5], [3.4, 1.7], [0.01, 1.1]])
  return g
}
/** A little wooden flute with a beak and finger holes, for lullabies. */
export function lullabyFlute() {
  const g = new T.Group()
  const wood = lacquered('#c58d4e')
  turned(g, wood, [[1.0, 0], [1.75, 0.05, 0.15], [1.8, 1.4, 0.3], [1.3, 2.4, 0.3], [1.35, 20], [1.42, 24], [1.75, 24.6, 0.2], [1.75, 26, 0.2], [1.42, 26.4], [1.42, 30.5]])
  sweep(g, [[0, 30.3, 0, 1.4, 1.4], [0, 32.4, -0.1, 1.35, 1.2], [0, 34.4, -0.45, 1.2, 0.7], [0, 35.2, -0.65, 1.05, 0.42]], wood, { sq: 0.8 })
  put(g, new RoundedBoxGeometry(1.3, 1.1, 0.5, 3, 0.1), std('#150c08', { roughness: 1 }), [0, 29.2, 1.25])
  for (const y of [6, 8.6, 11.4, 14.4, 17.2, 20]) hole(g, 0.42, [0, y, 1.37])
  for (const y of [1.9, 25.3]) put(g, new T.TorusGeometry(y > 9 ? 1.75 : 1.55, 0.1, 8, 40), brass(), [0, y, 0], { r: [Math.PI / 2, 0, 0] })
  return g
}
/** A hammered dulcimer: a trapezoid box with its strings over two bridges, on a low stand, with its hammers. */
export function dulcimer() {
  const g = new T.Group()
  const wood = lacquered('#a5672f')
  const s = new T.Group()
  s.position.set(0, 19, 0)
  s.rotation.x = -0.75
  g.add(s)
  const shape = (k) => { const q = new T.Shape(); q.moveTo(-46 * k, -20 * k); q.lineTo(46 * k, -20 * k); q.lineTo(27 * k, 20 * k); q.lineTo(-27 * k, 20 * k); q.closePath(); return q }
  put(s, new T.ExtrudeGeometry(shape(1), { depth: 6, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 4 }), lacquered('#6b3514'), [0, 0, 0])
  put(s, new T.ExtrudeGeometry(shape(0.93), { depth: 1, bevelEnabled: false }), wood, [0, 0, 6.1])
  for (const x of [-13, 13]) { hole(s, 4, [x, -7, 7.2]); put(s, new T.TorusGeometry(4.2, 0.5, 10, 50), dark(), [x, -7, 7.2]) }
  box(s, 2, 32, 2.4, 0.6, dark(), [12, 0, 8], { r: [0, 0, 0.12] })
  box(s, 2, 32, 2.4, 0.6, dark(), [-15, 0, 8], { r: [0, 0, -0.12] })
  for (let i = 0; i < 11; i++) {
    const y = -16 + i * 3.2
    const w = 42 - ((y + 20) / 40) * 18.5
    rod(s, [-w, y, 8], [w, y, 8], 0.32, std('#efe0b8', { metalness: 0.5, roughness: 0.4 }))
    for (const e of [-1, 1]) ball(s, [e * w, y, 8], 0.75, brass())
  }
  for (const [a, b] of [[[-6, 6], [-30, -30]], [[4, 2], [26, -31]]]) { rod(s, [...a, 10.4], [...b, 10], 0.6, lacquered('#d9b07a')); ball(s, [...a, 10.6], 1.8, lacquered('#d9b07a'), [1, 1, 0.6]) }
  for (const e of [-1, 1]) { rod(g, [e * 34, 12, 8], [e * 38, 0.8, 16], 1.3, lacquered('#4c2410')); rod(g, [e * 24, 30, -14], [e * 32, 0.8, -18], 1.3, lacquered('#4c2410')) }
  return g
}

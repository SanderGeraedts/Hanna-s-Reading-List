// A concert harp (T-0282, D-0171): 185 cm high, 47 strings, seven pedals. Units are cm; we see it from the side, its pillar on our left.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, V, along, brass, lacquered, line, put, rod, std, sweep, tube, turned } from './kit.js'
import { grain } from './woodwinds.js'

const LOW = [-27, 20]
const HIGH = [38, 141]
const dir = V(HIGH[0] - LOW[0], HIGH[1] - LOW[1]).normalize()
/** Away from the strings, out of the back of the soundbox. */
const out = V(dir.y, -dir.x)

export function harp() {
  const g = new T.Group()
  const wood = std('#ffffff', { map: grain('#6e3518', '34,12,3', '170,96,48'), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 0.55, side: T.DoubleSide })
  const dark = lacquered('#5a2811', { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 0.55 })
  const gold = brass({ roughness: 0.28 })
  const at = (t, d, z) => [LOW[0] + (HIGH[0] - LOW[0]) * t + out.x * d, LOW[1] + (HIGH[1] - LOW[1]) * t + out.y * d, z]
  // the soundbox: a flat spruce belly to the strings, a round back, wide below and slim above
  const half = (t) => 25.5 - 20 * t ** 0.9
  const deep = (t) => 17 - 11.5 * t
  const shell = (pick, mat, N = 60, M = 40) => {
    const pos = []
    const uv = []
    const idx = []
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      pos.push(...at(...pick(i / N, (j / M) * 2 - 1)))
      uv.push(j / M, i / N)
      if (i < N && j < M) { const q = i * (M + 1) + j; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1) }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return put(g, geo, mat)
  }
  const spruce = std('#ffffff', { map: grain('#c79557', '120,66,22', '236,196,132'), roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.4, side: T.DoubleSide })
  shell((t, x) => [t, 0, x * half(t)], spruce)
  shell((t, x) => [t, deep(t) * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.4)), x * half(t)], wood)
  for (const [t, d] of [[0, 1], [1, 1]]) shell((v, x) => [t, d * v * deep(t) * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.4)), x * half(t)], dark, 12)
  for (const e of [-1, 1]) tube(g, line([0, 0.25, 0.5, 0.75, 1].map((t) => at(t, 0.1, e * half(t)))), 0.55, dark, { n: 40, M: 14 })
  // the strip down its middle that the strings go into
  sweep(g, [0, 0.5, 1].map((t) => [...at(t, -0.25, 0), 1.7 - 0.7 * t, 0.35]), dark, { side: V(0, 0, 1), n: 20, sq: 0.5 })
  // the neck: down from the pillar, up to the shoulder and over the end of the box
  const NECK = [[-43.5, 171, 0, 2.5, 6], [-36, 172, 0, 2.5, 6.4], [-26, 167.5, 0, 2.5, 5.6], [-12, 158.5, 0, 2.4, 4.8], [4, 151.5, 0, 2.3, 4.5], [18, 150, 0, 2.3, 4.7], [30, 153, 0, 2.5, 5.2], [39, 152.5, 0, 2.8, 5.4], [44, 146.5, 0, 3.2, 5], [44.5, 139, 0, 3.6, 4.6]]
  sweep(g, NECK, wood, { side: V(0, 0, 1), n: 120, sq: 0.5, M: 40, soft: true })
  const neck = line(NECK)
  // the brass plate along it, that the discs turn on
  sweep(g, NECK.slice(0, 8).map(([x, y, , , h]) => [x + 1, y - h * 0.28, 2.55, 0.22, h * 0.62]), brass({ color: '#c08c34', roughness: 0.42, envMapIntensity: 0.75 }), { side: V(0, 0, 1), n: 100, sq: 0.35 })
  // the pillar: a fluted column on its foot, with gold rings and a crown
  const p = new T.Group()
  p.position.set(-45, 0, 0)
  g.add(p)
  const flutes = []
  const N = 180
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2
    const r = 3.75 - 0.42 * Math.abs(Math.sin(a * 9)) ** 0.7
    flutes.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r))
  }
  put(p, new T.ExtrudeGeometry(new T.Shape(flutes), { depth: 128, bevelEnabled: false }), dark, [0, 28, 0], { r: [-Math.PI / 2, 0, 0] })
  turned(p, gold, [[3.6, 14], [5.6, 14.2, 0.2], [5.8, 16, 0.6], [4.6, 17.4, 0.4], [5.0, 19, 0.5], [4.4, 21.4, 0.6], [4.7, 24, 0.5], [4.2, 26.4, 0.4], [4.4, 28.4, 0.3], [3.4, 28.8]])
  turned(p, gold, [[3.4, 155.4], [4.5, 155.8, 0.3], [4.1, 158, 0.5], [4.3, 161, 0.4], [5.2, 164.4, 0.6], [4.8, 166.4, 0.3], [5.6, 168.4, 0.3], [5.9, 172], [5.6, 177, 0.4], [6.2, 178.4, 0.3], [6.2, 180, 0.4], [4.8, 181, 0.4], [4.4, 183.4, 0.6], [2.4, 185, 0.6], [0.01, 185.2]])
  for (let i = 0; i < 12; i++) {
    // leaves round the crown
    const a = (i / 12) * Math.PI * 2
    put(p, new T.SphereGeometry(1, 16, 12), gold, [Math.cos(a) * 5.7, 173.2, Math.sin(a) * 5.7], { s: [1.1, 3.4, 1.1], r: [0, -a, 0] })
  }
  // the foot: the box with the pedals, on its four gilt feet
  put(g, new RoundedBoxGeometry(42, 10.5, 40, 8, 3.4), dark, [-31, 9.4, 0])
  put(g, new RoundedBoxGeometry(44.5, 2.2, 42.5, 6, 1), gold, [-31, 4.2, 0])
  put(g, new RoundedBoxGeometry(43.4, 1.3, 41.4, 6, 0.6), gold, [-31, 14.2, 0])
  for (const [x, z] of [[-50, -17], [-50, 17], [-12, -17], [-12, 17]]) put(g, new T.SphereGeometry(2.6, 28, 20), gold, [x, 1.9, z], { s: [1.2, 0.75, 1.2] })
  for (let i = 0; i < 7; i++) {
    const z = -15 + i * 5
    rod(g, [-12, 8, z], [-5.5, 7.4, z], 0.45, gold)
    put(g, new RoundedBoxGeometry(4.6, 1, 2.6, 4, 0.45), gold, [-4, 7.4, z])
  }
  // 47 strings from the belly up to their pins: C red, F black, the lowest twelve wound with wire
  const mats = { c: std('#c22f33', { roughness: 0.5 }), f: std('#23242e', { roughness: 0.5 }), gut: std('#f3e8cc', { roughness: 0.55 }), wire: std('#b9885a', { metalness: 0.7, roughness: 0.4 }) }
  const under = (x) => { let best = neck.getPoint(0); for (let i = 0; i <= 200; i++) { const q = neck.getPoint(i / 200); if (Math.abs(q.x - x) < Math.abs(best.x - x)) best = q } return best }
  for (let i = 0; i < 47; i++) {
    const t = 0.045 + (i / 46) ** 0.97 * 0.9
    const [x, y] = at(t, -0.3, 0)
    const top = under(x)
    const m = i % 7 === 0 ? mats.c : i % 7 === 3 ? mats.f : i < 12 ? mats.wire : mats.gut
    rod(g, [x, y, 0.4], [x - 0.3, top.y - 1.2, 2.9], 0.17 - 0.0017 * i, m)
    // its pin, and the two discs that raise it half a tone
    turned(along(g, [x - 0.3, top.y + 0.6, 2.5], [0, 0, 1]), gold, [[0.4, 0], [0.36, 1.1, 0.08], [0.01, 1.15]])
    for (const d of [2.6, 4.6]) turned(along(g, [x - 0.1, top.y - d, 2.5], [0, 0, 1]), gold, [[0.52, 0], [0.52, 0.45, 0.08], [0.01, 0.5]])
  }
  return g
}

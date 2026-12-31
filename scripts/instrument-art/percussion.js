// The kettledrum and the glockenspiel (T-0282, D-0171). Units are cm, standing on y = 0.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, along, ball, lacquered, line, put, rod, std, tube, turned } from './kit.js'

const steel = () => std('#c9ccd4', { metalness: 1, roughness: 0.3, side: T.DoubleSide })
const black = () => std('#3a3740', { metalness: 0.55, roughness: 0.45 })
const rubber = () => std('#1d1b20', { roughness: 0.8 })

/** One pedal kettledrum of 66 cm: copper bowl, calfskin head under its counter hoop, eight tension rods, frame and pedal. */
export function timpani() {
  const g = new T.Group()
  const copper = std('#e08a56', { metalness: 0.72, roughness: 0.27, envMapIntensity: 1.35, clearcoat: 0.5, clearcoatRoughness: 0.1, side: T.DoubleSide })
  const [st, bl] = [steel(), black()]
  const [R, top] = [33, 80]
  const bowl = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * (Math.PI / 2); return [Math.max(0.01, Math.sin(a) ** 0.86 * R), top - 1 - Math.cos(a) ** 0.92 * 43] })
  turned(g, copper, bowl)
  // the bearing edge and the head over it, a little collar round its middle
  turned(g, std('#f2e7d0', { roughness: 0.62 }), [[R + 0.7, top - 1.6], [R + 0.7, top + 0.15, 0.3], [R - 0.8, top + 0.3], [28, top + 0.3], [0.01, top + 0.3]])
  put(g, new T.RingGeometry(26.6, 27.1, 100), std('#d9c9a8', { roughness: 0.7 }), [0, top + 0.36, 0], { r: [-Math.PI / 2, 0, 0], cast: false })
  turned(g, st, [[R + 0.8, top - 2], [R + 2.3, top - 2, 0.2], [R + 2.3, top + 0.9, 0.3], [R + 0.8, top + 0.9, 0.2], [R + 0.8, top - 2]])
  // the ring the bowl hangs in
  put(g, new T.TorusGeometry(R + 1.6, 0.9, 16, 120), st, [0, top - 13.5, 0], { r: [Math.PI / 2, 0, 0] })
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const r = R + 2.5
    // a tension rod: claw on the hoop, rod, the lug it goes into
    put(g, new RoundedBoxGeometry(1.6, 3.6, 2.6, 4, 0.4), st, [c * r, top - 0.6, s * r], { r: [0, -a, 0] })
    rod(g, [c * r, top - 13, s * r], [c * r, top + 2.2, s * r], 0.42, st)
    turned(along(g, [c * r, top + 1.4, s * r], [0, 1, 0]), st, [[0.9, 0], [0.9, 1.2, 0.2], [0.01, 1.3]])
    put(g, new RoundedBoxGeometry(2, 4, 2.4, 4, 0.6), st, [c * (r - 0.3), top - 13.4, s * (r - 0.3)], { r: [0, -a, 0] })
  }
  // four struts down to the base, the base ring, its feet and castors
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI * 2 + 0.12
    const [c, s] = [Math.cos(a), Math.sin(a)]
    tube(g, line([[c * 34.4, top - 13.6, s * 34.4], [c * 35.4, top - 30, s * 35.4], [c * 30, top - 48, s * 30], [c * 21, 19, s * 21], [c * 19, 9.6, s * 19]]), 1.25, bl, { n: 50, M: 20 })
    rod(g, [c * 18, 9, s * 18], [c * 27, 7.4, s * 27], 1.5, bl)
    rod(g, [c * 26, 8.4, s * 26], [c * 26, 4, s * 26], 0.9, st)
    const w = put(g, new T.TorusGeometry(2.1, 0.95, 14, 30), rubber(), [c * 26, 3.05, s * 26])
    w.rotation.y = 0.5 + i
  }
  put(g, new T.TorusGeometry(19, 1.5, 16, 90), bl, [0, 9.6, 0], { r: [Math.PI / 2, 0, 0] })
  rod(g, [0, 9, 0], [0, 38, 0], 1.2, st)
  // the pedal in front, with its ridges
  rod(g, [0, 9, 10], [0, 9, 24], 1.6, bl)
  put(g, new RoundedBoxGeometry(10, 1.6, 21, 5, 0.7), bl, [0, 11, 31], { r: [0.32, 0, 0] })
  for (let i = 0; i < 6; i++) put(g, new RoundedBoxGeometry(8.4, 0.5, 1.2, 3, 0.2), rubber(), [0, 14.6 - i * 1.08, 24.2 + i * 3.1], { r: [0.32, 0, 0] })
  // two mallets with white felt heads, lying on the head
  const [stick, felt] = [lacquered('#c08a4c'), std('#f7f1e4', { roughness: 0.95 })]
  for (const [x0, z0, x1, z1] of [[-8, -4, -31, 22], [7, -8, 25, 22]]) {
    rod(g, [x0, top + 2.2, z0], [x1, top + 2.6, z1], 0.55, stick, 0.55)
    ball(g, [x0, top + 2.4, z0], 2.6, felt, [1, 0.85, 1])
    ball(g, [x1, top + 2.6, z1], 0.75, stick)
  }
  return g
}

/** A glockenspiel, G to C: two rows of steel bars in a wooden case on a folding stand, the sharps raised behind. */
export function glockenspiel() {
  const g = new T.Group()
  const [case1, bar] = [lacquered('#4a2413'), std('#eef1f7', { metalness: 0.55, roughness: 0.2, envMapIntensity: 1.2, clearcoat: 0.6 })]
  const cord = std('#e9e0cc', { roughness: 0.8 })
  const [st, bl] = [steel(), black()]
  const top = new T.Group()
  top.position.set(0, 58, 0)
  g.add(top)
  // the case: a flat tray that narrows to the high notes, with a rim
  const tray = (grow) => { const s = new T.Shape(); s.moveTo(-34 - grow, -14.5 - grow); s.lineTo(33 + grow, -10.5 - grow); s.lineTo(33 + grow, 13 + grow); s.lineTo(-34 - grow, 17 + grow); s.closePath(); return s }
  put(top, new T.ExtrudeGeometry(tray(0), { depth: 1.4, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 4 }), case1, [0, 0, 0], { r: [-Math.PI / 2, 0, 0] })
  const rim = tray(1.2)
  rim.holes.push(tray(0))
  put(top, new T.ExtrudeGeometry(rim, { depth: 4.2, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4 }), case1, [0, 0, 0], { r: [-Math.PI / 2, 0, 0] })
  // 18 white-note bars from G up to C, 12 raised ones behind in twos and threes
  const names = 'GABCDEFGABCDEFGABC'
  const step = 3.55
  const X = (i) => (i - 8.5) * step
  const put2 = (x, z, y, len) => {
    put(top, new RoundedBoxGeometry(2.9, 0.85, len, 5, 0.22), bar, [x, y, z])
    for (const e of [-1, 1]) {
      turned(along(top, [x, y + 0.42, z + e * len * 0.29], [0, 1, 0]), st, [[0.42, 0], [0.4, 0.22, 0.08], [0.01, 0.26]])
      put(top, new RoundedBoxGeometry(3.2, 1, 1, 3, 0.3), cord, [x, y - 0.9, z + e * len * 0.29])
    }
  }
  ;[...names].forEach((n, i) => {
    const t = i / 17
    put2(X(i), -(-6.2 + 0.5 * t) * 1, 4, 15.4 - 5.6 * t)
    if ('GACDF'.includes(n) && i < 17) put2(X(i) + step / 2, -(8.2 - 1.9 * t), 5.9, 13.8 - 5 * t)
  })
  // two mallets with round brass heads, laid across the bars
  const cane = lacquered('#c99a5a')
  for (const [x0, z0, x1, z1] of [[-6, -4, -25, 15], [9, -3, 24, 15]]) {
    rod(top, [x0, 7.9, z0], [x1, 6.2, z1], 0.32, cane)
    ball(top, [x0, 7.9, z0], 1.35, std('#e3b34d', { metalness: 1, roughness: 0.22 }))
  }
  // the folding stand: two crossed frames with a bar below
  for (const z of [-9, 9]) {
    for (const e of [-1, 1]) {
      tube(g, line([[e * 26, 57.6, z], [e * 25, 54, z], [0, 29, z * 1.05], [-e * 25.5, 3.2, z * 1.1], [-e * 27, 1.2, z * 1.1]]), 1.05, bl, { n: 60, M: 18 })
      ball(g, [-e * 27, 1.1, z * 1.1], 1.45, rubber())
    }
    ball(g, [0, 29, z * 1.05], 1.7, st, [1, 1, 0.8])
  }
  for (const e of [-1, 1]) { rod(g, [e * 26, 57, -10], [e * 26, 57, 10], 0.95, bl); rod(g, [e * 25, 3.8, -10], [e * 25, 3.8, 10], 0.95, bl) }
  return g
}

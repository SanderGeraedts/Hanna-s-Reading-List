// What the room has of its own, for as long as nothing of hers stands there, and her dog (T-0278 §4).
import { T, TAU, ball, box, brass, candle, china, cloth, darkOak, glowing, ink, lathe, lying, many, part, put, reseed, rnd, std, texture, tube } from './kit.js'

export function trunk(L, x = 0) {
  lathe([[0.001, 0], [0.17, 0], [0.17, 0.02], [0.04, 0.045], [0.016, 0.1]], brass(), x, 0, 0)
}
/** A linen shade round the light, glowing in the evening. It throws no shadow: the light is the room's. */
export const shade = (lit, c = '#f6dfb4') => glowing(c, '#ffb45e', lit ? 0.95 : 0.05, { roughness: 0.9, side: T.DoubleSide })

const lamp = (L, lit) =>
  part(...L.lamp, () => {
    trunk()
    put(new T.CylinderGeometry(0.012, 0.014, 1.45, 20), brass(), 0, 0.78, 0)
    lathe([[0.24, 0], [0.225, 0.07], [0.17, 0.23], [0.13, 0.3]], shade(lit), 0, 1.42, 0, { cast: false })
    many(new T.CapsuleGeometry(0.006, 0.045, 4, 8), std('#e2b878'), 34, (i, o) => {
      const a = (i / 34) * TAU
      o.position.set(Math.cos(a) * 0.24, 1.4, Math.sin(a) * 0.24)
    }, { cast: false })
  })

/** The rug's crocheted rings. */
function rings(colours) {
  return texture(1024, 1024, (g, w) => {
    g.translate(w / 2, w / 2)
    colours.forEach((c, i) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(0, 0, 512 - i * 70, 0, 7)
      g.fill()
    })
    for (let r = 506; r > 4; r -= 9) {
      g.strokeStyle = 'rgba(70,40,30,.2)'
      g.lineWidth = 2
      g.beginPath()
      g.arc(0, 0, r, 0, 7)
      g.stroke()
      for (let k = 0; k < r * 0.7; k++) {
        const a = (k / (r * 0.7)) * 6.283
        g.beginPath()
        g.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        g.lineTo(Math.cos(a + 0.02) * (r - 9), Math.sin(a + 0.02) * (r - 9))
        g.stroke()
      }
    }
  })
}
export const onRug = (L, make) => part(L.rug[0], 0, L.rug[2], make, { s: L.rug[4] })
const rug = (L) =>
  onRug(L, () => {
    const t = rings(['#efe0c6', '#b85c6a', '#efe0c6', '#7f9c86', '#efe0c6', '#d9a45b', '#efe0c6'])
    const edge = cloth('#efe0c6')
    put(new T.CylinderGeometry(0.85, 0.86, 0.025, 120), [edge, std('#fff', { map: t, bumpMap: t, bumpScale: 2, roughness: 1 }), edge], 0, 0.013, 0)
  })

/** The oak table with its three books; what stands on it is made at the front, on y 0. */
export const sideTable = (L, make) =>
  part(...L.table, () => {
    const m = darkOak()
    lathe([[0.001, 0], [0.28, 0], [0.295, 0.018], [0.28, 0.036], [0.001, 0.036]], m, 0, 0.52, 0)
    // by itself only the top: the piece is what matters there
    for (let i = 0; i < (L.alone ? 0 : 3); i++) {
      const a = i * 2.094 + 0.5
      const [c, s] = [Math.cos(a), Math.sin(a)]
      tube([[c * 0.1, 0.52, s * 0.1], [c * 0.17, 0.28, s * 0.17], [c * 0.24, 0.02, s * 0.24]], 0.021, m)
    }
    for (const [i, c] of ['#3f5f8f', '#d9a441', '#8c2f39'].entries()) lying(0.25 - 0.02 * i, 0.036, 0.17, c, 0.05, 0.576 + i * 0.037, -0.08, 0.2 - i * 0.16)
    part(0, 0.557, 0, make)
  })
export function mug(c, x, z, drink = '#8a4b22', turn = 0, s = 1) {
  const m = china(c)
  part(x, 0, z, () => {
    lathe([[0.001, 0], [0.036, 0], [0.045, 0.015], [0.047, 0.09], [0.044, 0.094], [0.041, 0.09], [0.04, 0.075]], m)
    put(new T.TorusGeometry(0.026, 0.0075, 14, 34), m, -0.05, 0.047, 0)
    if (drink) put(new T.CircleGeometry(0.041, 36), std(drink, { roughness: 0.2 }), 0, 0.079, 0, { r: [-Math.PI / 2, 0, 0] })
  }, { r: [0, turn, 0], s })
}
const table = (L, lit) =>
  sideTable(L, () => {
    mug('#f3ead9', -0.12, 0.13)
    candle(0.17, 0, 0.12, 0.8, lit)
  })

const floorBooks = (L) =>
  part(...L.floor, () => {
    for (let i = 0; i < 4; i++) lying(0.27 - 0.012 * i, 0.044, 0.19, ['#3f5f8f', '#b85c7a', '#d98c8c', '#d9a441'][i], 0, 0.024 + i * 0.045, 0, 0.4 - i * 0.23)
  })

/** Lies open on the bed, where the blanket is. */
const openBook = () =>
  part(-0.45, 0.553, -0.45, () => {
    box(0.31, 0.012, 0.22, std('#8c2f39', { clearcoat: 0.2 }), 0, 0, 0, 0.005)
    const page = std('#fbf4e4', { roughness: 0.9, side: T.DoubleSide })
    const words = texture(128, 180, (g, w, h) => {
      g.fillStyle = '#fbf4e4'
      g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(90,70,60,.4)'
      reseed('words')
      for (let y = 22; y < h - 18; y += 11) g.fillRect(14, y, (w - 28) * (rnd() < 0.2 ? 0.6 : 1), 3)
    })
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const g = new T.PlaneGeometry(0.15, 0.21, 20, 1)
        const q = g.attributes.position
        for (let i = 0; i < q.count; i++) {
          const u = (q.getX(i) + 0.075) / 0.15
          q.setXYZ(i, s * u * (0.15 - k * 0.0015), q.getY(i), Math.sin(u * Math.PI * 0.9) * (0.022 - k * 0.004) + 0.008)
        }
        g.computeVertexNormals()
        put(g, k ? page : std('#fff', { map: words, roughness: 0.9, side: T.DoubleSide }), 0, 0, 0, { r: [-Math.PI / 2, 0, 0] })
      }
  }, { r: [0, 0.35, 0] })

export const OWN = { 'own-lamp': lamp, 'own-rug': rug, 'own-table': table, 'own-floor': floorBooks, 'open-book': openBook }
export { ball, ink }

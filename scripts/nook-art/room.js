// The room itself, as Hanna approved it, in two layouts of the same models (T-0278 §4): papered walls, white
// panelling, window with curtains, oak daybed with two pillows, a plant. Metres; back wall z -1.2, left wall
// x -2.15. What she earns is in pieces-*.js.
import { T, TAU, box, brass, cloth, into, lathe, oak, oakAlong, pillow, plant, put, reseed, rnd, rod, std, texture, wood } from './kit.js'

export const LAYOUTS = {
  wide: {
    w: 2100, h: 1312, cam: [1.15, 1.75, 4.6], at: [0.24, 1.17, -0.6], fov: 36.5,
    window: [-0.25, 1.72, 1.15, 1.15], curtain: 0.42, light: [1.55, 1.5, -0.92], plant: [-1.78, -0.05, 1.15],
    chair: [2.0, 0, 0.1, -0.55, 1], blanket: [-1.33, 0, 0.32, 0.35], rug: [0, 0, 0.66, 0, 1], lamp: [1.55, 0, -0.92], table: [1.08, 0, -0.62],
    sill: -0.05, picture: [1.3, 2.41, -1.2], hanging: [1.98, 2.41, -1.2], shelf: [1.62, 1.8, -1.2], board: 1.35, floor: [1.02, 0, 0.42], ceiling: [-1.6, 0, -0.5], string: 2.72,
  },
  tall: {
    w: 1098, h: 1635, cam: [0.12, 2.05, 6.2], at: [-0.1, 1.2, -0.4], fov: 36,
    window: [-0.25, 1.74, 0.86, 1.1], curtain: 0.3, light: [1.07, 1.5, -0.9], small: -0.52,
    chair: [0.77, 0, 1.16, -0.35, 0.67], blanket: [-1.06, 0, 0.3, 0.35], rug: [-0.05, 0, 1.02, 0, 0.94], lamp: [1.07, 0, -0.9], table: [1.0, 0, -0.52],
    sill: -0.09, picture: [0.98, 2.4, -1.2], hanging: [-1.26, 1.5, -1.2], shelf: [0.98, 1.8, -1.2], board: 0.72, floor: [-0.9, 0, 1.36], ceiling: [-1.22, 0, -0.5], string: 2.9,
  },
}
/** For a piece by itself: everything in the middle, on the floor or at the height it hangs. */
export const ALONE = { alone: true, w: 240, h: 240, window: [0, 0.5, 1, 1], light: [0, 1.5, 0], chair: [0, 0, 0, -0.45, 1], blanket: [0, 0, 0, 0.35], rug: [0, 0, 0, 0, 1], lamp: [0, 0, 0], table: [0, 0, 0], sill: 0, picture: [0, 0, 0], hanging: [0, 0, 0], shelf: [0, 0, 0], board: 0.72, floor: [0, 0, 0], ceiling: [0, 0, 0], string: 0 }
export const sillTop = (L) => L.window[1] - L.window[3] / 2 + 0.005

function paper(c, line) {
  return texture(512, 512, (g, w) => {
    g.fillStyle = c
    g.fillRect(0, 0, w, w)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(60,20,40,.03)'
      g.fillRect(rnd() * w, rnd() * w, 2, 2)
    }
    for (const [x, y] of [[128, 128], [384, 384]]) {
      g.save()
      g.translate(x, y)
      g.strokeStyle = g.fillStyle = line
      g.lineWidth = 4
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(0, 54)
      g.quadraticCurveTo(7, 0, 0, -46)
      g.stroke()
      for (const [q, s] of [[34, 1], [14, -1], [-6, 1], [-24, -1]]) {
        g.beginPath()
        g.ellipse(s * 15, q - 7, 15, 6.5, -s * 0.65, 0, 7)
        g.fill()
      }
      g.beginPath()
      g.arc(0, -52, 7, 0, 7)
      g.fill()
      g.restore()
    }
  })
}

function curtain(x, y, z, w, h, mat) {
  const g = new T.PlaneGeometry(w, h, 140, 50)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const X = a.getX(i)
    const v = 0.5 - a.getY(i) / h
    a.setZ(i, Math.sin((X / w) * Math.PI * 11) * 0.035 * (0.6 + v * 0.5) + Math.sin(X * 9 + v * 2) * 0.012)
    a.setX(i, X * (1 - 0.1 * Math.sin(v * 3)))
  }
  g.computeVertexNormals()
  mat.side = T.DoubleSide
  put(g, mat, x, y, z)
}

/** The empty room. The glass is `glass`: the page lays the view behind it. */
export function room(L, scene) {
  let glass
  into(scene, () => {
    reseed('room')
    const white = std('#f4eadb', { roughness: 0.5 })
    const wall = std('#ffffff', { map: paper('#c98f97', '#d9a6aa'), roughness: 0.95 })
    wall.map.repeat.set(5.87, 3)
    put(new T.PlaneGeometry(8, 4), wall, 1, 2, -1.2, { cast: false })
    const side = wall.clone()
    side.map = wall.map.clone()
    side.map.repeat.set(3.6, 3)
    put(new T.PlaneGeometry(5, 4), side, -2.15, 2, 1.3, { r: [0, Math.PI / 2, 0], cast: false })
    const floor = wood('#a9713f', { planks: 9 })
    floor.map.repeat.set(3.2, 1)
    floor.bumpMap.repeat.set(3.2, 1)
    put(new T.PlaneGeometry(8, 7), floor, 1.6, 0, 1.7, { r: [-Math.PI / 2, 0, 0] })
    // the panelling
    box(8, 0.9, 0.012, white, 1.6, 0.45, -1.195, 0.003)
    box(0.012, 0.9, 5, white, -2.145, 0.45, 1.3, 0.003)
    for (let i = 0; i < 14; i++) box(0.5, 0.78, 0.03, white, -1.9 + i * 0.53, 0.47, -1.19, 0.02)
    box(8, 0.05, 0.07, white, 1.6, 0.9, -1.17, 0.02)
    box(8, 0.13, 0.05, white, 1.6, 0.065, -1.17, 0.02)
    box(0.07, 0.05, 5, white, -2.12, 0.9, 1.3, 0.02)
    box(0.05, 0.13, 5, white, -2.12, 0.065, 1.3, 0.02)
    for (let i = 0; i < 9; i++) box(0.03, 0.78, 0.5, white, -2.14, 0.47, -0.86 + i * 0.53, 0.02)
    // the window
    const [x, y, w, h] = L.window
    glass = put(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: '#000' }), x, y, -1.186, { cast: false })
    const f = 0.055
    for (const s of [-1, 1]) box(f * 1.5, h + f * 3, 0.09, white, x + s * (w / 2 + f * 0.6), y, -1.145, 0.022)
    box(w + f * 4, f * 1.6, 0.1, white, x, y + h / 2 + f * 0.7, -1.14, 0.025)
    box(w + f * 6, 0.05, 0.26, white, x, y - h / 2 - 0.02, -1.06, 0.022)
    box(0.032, h, 0.04, white, x, y, -1.16, 0.012)
    for (const q of [-0.17, 0.17]) box(w, 0.028, 0.04, white, x, y + h * q, -1.16, 0.012)
    const C = L.curtain
    const cy = 1.625 + (y - 1.72)
    for (const s of [-1, 1]) curtain(x + s * (w / 2 + C / 2), cy, -1.03, C, 1.6, cloth('#f3dfc3', 8, { k: 0.6 }))
    const ry = cy + 0.815
    const half = w / 2 + C + 0.05
    rod([x - half, ry, -1.03], [x + half, ry, -1.03], 0.014, brass())
    for (const s of [-1, 1]) put(new T.SphereGeometry(0.032, 24, 16), brass(), x + s * (half + 0.03), ry, -1.03)
    // the daybed
    const Z = -0.62
    const [up, along] = [oak(), oakAlong()]
    box(2.3, 0.16, 0.95, along, -0.42, 0.24, Z, 0.05)
    for (const q of [-1.47, 0.63]) for (const z of [-1.0, -0.24]) lathe([[0.001, 0], [0.03, 0], [0.045, 0.06], [0.035, 0.12], [0.05, 0.17]], up, q, 0, z)
    for (const s of [-1, 1]) {
      box(0.09, 0.52, 0.95, up, -0.42 + s * 1.12, 0.52, Z, 0.045)
      box(0.13, 0.07, 1.0, up, -0.42 + s * 1.12, 0.79, Z, 0.034)
    }
    box(2.2, 0.36, 0.07, along, -0.42, 0.56, -1.09, 0.034)
    box(2.13, 0.2, 0.88, cloth('#efe2cf', 10), -0.42, 0.42, Z, 0.085)
    pillow(0.62, 0.44, 0.24, cloth('#f7efe2', 7), -1.22, 0.72, -0.72, { r: [-0.25, 0.5, 0.03] })
    pillow(0.44, 0.42, 0.2, cloth('#7f9c86', 7), -0.92, 0.72, -0.52, { r: [-0.3, 0.35, -0.08] })
    if (L.plant) plant(L.plant[0], 0, L.plant[1], L.plant[2], '#c9785a', 19)
    if (L.small) plant(L.small, sillTop(L), -1.05, 0.45, '#f0e4cf', 13)
  })
  return glass
}
export { TAU }

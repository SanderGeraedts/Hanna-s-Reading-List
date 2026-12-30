// What she sees through the window: hills, a round toy tree for the season, and at night a moon and stars.
import { T, TAU, ball, box, cord, inflated, into, leafShape, many, part, put, relief, rnd, std, tube } from './kit.js'

export const SEASONS = ['spring', 'summer', 'autumn', 'winter']
export const VIEW = 560

const LOOK = {
  spring: { sky: ['#8cc6ea', '#f1e6d8'], far: '#9fc489', near: '#74ab60', leaf: ['#f0b3c4', '#e795ad', '#f8d3dc'] },
  summer: { sky: ['#7fc0ec', '#e8eadb'], far: '#8fbd7a', near: '#5c9a50', leaf: ['#5f9e58', '#4b8a4e', '#79b266'] },
  autumn: { sky: ['#9cc6de', '#f7dcb8'], far: '#c2ad66', near: '#a38f3f', leaf: ['#cf7a35', '#b95a2c', '#dfa03e'] },
  winter: { sky: ['#9fc0dc', '#eef0f3'], far: '#c5d8e8', near: '#eef4f9', leaf: [] },
}
/** The ground of the front hill at x. */
const near = (x) => -0.53 - 0.055 * Math.sin(x * 2.6 + 0.5)

export function view(season, light) {
  const evening = light === 'evening'
  // by night the hills are blue
  const k = { ...LOOK[season], ...(evening && (season === 'winter' ? { far: '#5563ad', near: '#7f8cc9' } : { far: '#28337c', near: '#161e56' })) }
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
  cam.position.set(0, 0, 10)
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 256
  const g = c.getContext('2d')
  const grade = g.createLinearGradient(0, 0, 0, 256)
  for (const [t, q] of evening ? [[0, '#0a0f45'], [0.4, '#1b2272'], [0.68, '#54409c'], [1, '#6a4aa0']] : [[0, k.sky[0]], [0.72, k.sky[1]], [1, k.sky[1]]]) grade.addColorStop(t, q)
  g.fillStyle = grade
  g.fillRect(0, 0, 4, 256)
  scene.background = new T.CanvasTexture(c)
  scene.background.colorSpace = T.SRGBColorSpace
  scene.environmentIntensity = evening ? 0.1 : 0.5

  into(scene, () => {
    const hill = (top, colour, z) => {
      const P = [[-1.1, -1.2]]
      for (let i = 0; i <= 60; i++) P.push([-1.1 + (i / 60) * 2.2, top(-1.1 + (i / 60) * 2.2)])
      relief([...P, [1.1, -1.2]], 0.3, std(colour, { roughness: 1 }), 0, 0, z)
    }
    hill((x) => -0.31 + 0.075 * Math.cos(x * 2.6 + 1.9), k.far, -3)
    hill(near, k.near, -2)
    if (!evening)
      for (const [x, y, s] of [[-0.42, 0.5, 1], [0.5, 0.28, 0.8]])
        for (const [a, b, r] of [[-0.12, -0.012, 0.062], [-0.035, 0.022, 0.09], [0.06, 0.012, 0.075], [0.135, -0.018, 0.05]]) ball(r * s, std('#fbfaf6', { roughness: 1, emissive: '#fff', emissiveIntensity: 0.1 }), x + a * s, y + b * s, -4, { s: [1.15, 0.85, 0.5] })
    else {
      many(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: '#eef0ff' }), 80, (i, o) => {
        o.position.set(rnd() * 2 - 1, -0.2 + rnd() * 1.2, -4.5)
        o.scale.setScalar(0.0028 + rnd() ** 3 * 0.0055)
      }, { cast: false })
      const P = []
      for (let i = 0; i <= 40; i++) { const a = 0.95 + (i / 40) * (TAU - 1.9); P.push([Math.cos(a) * 0.125, Math.sin(a) * 0.125]) }
      const [ex, ey] = P.at(-1)
      const q = Math.atan2(ey, ex - 0.07)
      const rr = Math.hypot(ex - 0.07, ey)
      for (let i = 1; i < 40; i++) { const a = q - (i / 40) * (TAU + 2 * q); P.push([0.07 + Math.cos(a) * rr, Math.sin(a) * rr]) }
      put(new T.ShapeGeometry(new T.Shape(P.map((p) => new T.Vector2(...p)))), new T.MeshBasicMaterial({ color: '#f3efdc' }), 0.4, 0.5, -4, { r: [0, 0, 0.5], cast: false })
    }

    // the tree on the front hill
    const [tx, ty] = [-0.44, near(-0.44)]
    const bark = std('#8a6244', { roughness: 0.95 })
    cord([[tx, ty - 0.03, -0.6], [tx + 0.012, ty + 0.14, -0.6], [tx, ty + 0.3, -0.6]], 0.034, bark)
    const crown = [[0, 0.44, 0.2], [-0.15, 0.36, 0.145], [0.15, 0.37, 0.15], [-0.07, 0.55, 0.135], [0.09, 0.54, 0.13], [0.0, 0.32, 0.13]]
    if (season === 'winter') {
      const snow = std('#fbfcfe', { roughness: 1 })
      for (const [a, l, h] of [[-0.75, 0.25, 0.2], [0.7, 0.26, 0.17], [-0.25, 0.3, 0.27], [0.32, 0.29, 0.28]]) {
        const [ex, ey] = [tx + Math.sin(a) * l, ty + h + Math.cos(a) * l]
        cord([[tx, ty + h, -0.6], [(tx + ex) / 2 - 0.012, (ty + h + ey) / 2, -0.6], [ex, ey, -0.6]], 0.015, bark)
        for (const q of [-0.5, 0.45]) cord([[(tx + ex) / 2, (ty + h + ey) / 2, -0.6], [(tx + ex) / 2 + Math.sin(a + q) * 0.11, (ty + h + ey) / 2 + Math.cos(a + q) * 0.11, -0.6]], 0.0095, bark)
        for (const t of [0.55, 0.9]) ball(0.022, snow, tx + (ex - tx) * t - 0.004, ty + h + (ey - ty - h) * t + 0.013, -0.585, { s: [1.5, 0.75, 1] })
      }
    } else {
      for (const [i, [x, y, r]] of crown.entries()) {
        ball(r, std(k.leaf[i % 3 === 2 ? 1 : 0], { roughness: 1, sheen: 0.4 }), tx + x, ty + y, -0.6 + (i % 2) * 0.05)
        // tufts, so it is a cloud of leaves or blossom
        many(new T.SphereGeometry(1, 14, 10), std(k.leaf[2 * (i % 2)], { roughness: 1 }), 26, (j, o) => {
          const [q, a] = [1 - ((j + 0.5) / 26) * 1.2, j * 2.4]
          const e = Math.sqrt(Math.max(0, 1 - q * q))
          o.position.set(tx + x + Math.cos(a) * e * r * 0.95, ty + y + Math.sin(a) * e * r * 0.95, -0.6 + (i % 2) * 0.05 + q * r * 0.95)
          o.scale.setScalar(0.024 + rnd() * 0.017)
        })
      }
      if (season === 'spring') {
        const white = std('#fff6f4', { roughness: 0.9 })
        many(new T.SphereGeometry(0.013, 10, 8), white, 34, (i, o) => { const [q, a] = [Math.sqrt(rnd()) * 0.24, rnd() * TAU]; o.position.set(tx + Math.cos(a) * q, ty + 0.44 + Math.sin(a) * q * 0.8, -0.35) })
        many(new T.SphereGeometry(0.0095, 8, 6), std('#f6dd7a'), 22, (i, o) => { const x = rnd() * 2 - 1; o.position.set(x, near(x) - 0.05 - rnd() * 0.25, -0.5) })
      }
      if (season === 'autumn') {
        const leaf = leafShape(0.05, 0.02)
        for (let i = 0; i < 34; i++) { const x = tx + (rnd() - 0.5) * 0.95; put(leaf, std(k.leaf[i % 3], { roughness: 0.9 }), x, near(x) - 0.03 - rnd() * 0.13, -0.5, { r: [-0.5, rnd(), rnd() * 6] }) }
      }
    }
    // who drops by: a robin on the outer sill, or a butterfly
    if (season === 'spring')
      part(0.36, -0.9, 0.2, () => {
        const [brown, red, cream] = [std('#8d7358', { roughness: 1 }), std('#d5622f', { roughness: 1 }), std('#f1e7d6', { roughness: 1 })]
        ball(0.085, brown, 0, 0, 0, { s: [1.12, 0.92, 0.9], r: [0, 0, -0.25] })
        ball(0.064, brown, -0.055, 0.082, 0.01)
        ball(0.056, red, -0.062, 0.028, 0.044, { s: [0.9, 1.3, 0.75] })
        ball(0.05, cream, -0.018, -0.042, 0.04, { s: [1.1, 0.7, 0.7] })
        cord([[0.07, -0.02, 0], [0.16, -0.055, -0.01]], 0.021, brown)
        ball(0.05, std('#76604a', { roughness: 1 }), 0.035, 0.008, 0.055, { s: [1.25, 0.62, 0.5], r: [0, 0, -0.4] })
        put(new T.ConeGeometry(0.0125, 0.035, 10), std('#4d3a2c'), -0.121, 0.083, 0.022, { r: [0, 0, 1.57] })
        ball(0.0095, std('#1c1618', { roughness: 0.2 }), -0.078, 0.097, 0.064)
        for (const x of [-0.012, 0.022]) tube([[x, -0.07, 0.01], [x - 0.006, -0.115, 0.02]], 0.0055, std('#6a4a35'))
      })
    if (season === 'summer' && !evening)
      part(0.4, -0.22, 0.2, () => {
        const wing = (a) => 0.062 * (1 + 0.28 * Math.cos(a - 0.6))
        for (const s of [-1, 1]) {
          part(0, 0, 0, () => {
            put(inflated(wing, 0.02), std('#f0a04b', { roughness: 0.9 }), 0.055, 0.04, 0)
            put(inflated((a) => wing(a) * 0.72, 0.018), std('#f3bd62', { roughness: 0.9 }), 0.045, -0.035, 0)
            ball(0.013, std('#fff3d8'), 0.07, 0.05, 0.011, { s: [1, 1, 0.5] })
          }).scale.x = s
          tube([[0, 0.045, 0.01], [s * 0.016, 0.085, 0.014], [s * 0.032, 0.1, 0.014]], 0.003, std('#4d3a2c'))
        }
        ball(0.0115, std('#4d3a2c'), 0, 0.005, 0.012, { s: [1, 4.4, 1] })
      }, { r: [0, 0, 0.35] })
    if (season === 'winter') frost(evening)
    // the outer sill, deep in the snow in winter
    box(2.4, 0.09, 0.3, std(season === 'winter' ? '#fafcfe' : '#f2efe8', { roughness: 0.8 }), 0, -0.985, 0, season === 'winter' ? 0.044 : 0.02)
  })

  const hemi = new T.HemisphereLight(evening ? '#6f7fd6' : '#fff3e2', evening ? '#141a4a' : '#8f9a70', evening ? 0.5 : 0.75)
  const sun = new T.DirectionalLight(evening ? '#8d9cf0' : '#ffe2b8', evening ? 0.55 : 2.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 20 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.01
  scene.add(hemi, sun)
  return { scene, cam, move: (i) => sun.position.set(3 + (i % 6) * 0.05, 4 + (i % 5) * 0.06, 5) }
}

/** Frost on the glass, thickest in the corners. */
function frost(evening) {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')
  g.strokeStyle = '#fff'
  g.lineCap = 'round'
  for (const [cx, cy, size] of [[0, 1024, 1], [1024, 1024, 0.85], [0, 0, 0.6], [1024, 0, 0.8]]) {
    const q = g.createRadialGradient(cx, cy, 0, cx, cy, 330 * size)
    q.addColorStop(0, 'rgba(255,255,255,.8)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(0, 0, 1024, 1024)
    const inward = Math.atan2(512 - cy, 512 - cx)
    for (let i = 0; i < 7; i++) {
      const a = inward + (i - 3) * 0.24
      const l = (300 + rnd() * 110) * size
      g.lineWidth = 5
      g.globalAlpha = 0.75
      const line = (x, y, b, m) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * m, y + Math.sin(b) * m); g.stroke() }
      line(cx, cy, a, l)
      for (let t = 0.3; t < 0.98; t += 0.11) for (const s of [-1, 1]) line(cx + Math.cos(a) * l * t, cy + Math.sin(a) * l * t, a + s * 0.9, (1.08 - t) * 80 * size)
      g.globalAlpha = 1
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  put(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map, color: evening ? '#8f9ad8' : '#ffffff', transparent: true, opacity: 0.8 }), 0, 0, 1, { cast: false })
}

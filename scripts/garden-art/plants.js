import { THREE, V, Plant, leaf, maple, lump, spread, jit, mix, rng, BALL } from './kit.js'
const SNOW = '#f6f9ff'
const S4 = { spring: 0, summer: 1, autumn: 2, winter: 3 }
const pick = (a, r) => a[Math.floor(r() * a.length)]
const vary = (a, r) => jit(pick(a, r), r)
export const snowOn = (P, p, r, sq = [1, 0.55, 1]) => P.ball(p, r, SNOW, sq, r > 0.16 ? lump('drift', 6, 0.06, 40) : lump('snow', 4, 0.08, 16))
/** which way a leaf lies on a crown: like a roof tile, so its face shows from every side and never the bare core */
const lay = (d, r, down = 0.85) => { const t = V((r() - 0.5) * 1.5, -down + (r() - 0.5) * 0.5, (r() - 0.5) * 1.5 + 0.25); t.addScaledVector(d, -t.dot(d)); return t.normalize().addScaledVector(d, 0.42) }

// ---- flower heads -------------------------------------------------------------------------------
/** petals in rings round `dir` at p; size is the head's radius */
export function head(P, p, dir, size, { petals = 8, rings = 1, w = 0.6, shape = 'petal', open = 0.25, colors, eye = '#f0c04a', eyeR = 0.3, droop = 0.35, cup = 0.2, seed = 1 }) {
  const r = rng(seed)
  const z = dir.clone().normalize()
  const x = (Math.abs(z.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(z).normalize()
  const y = z.clone().cross(x)
  const g = leaf(shape, w, { thick: 0.1, droop, cup, vein: 0.05, a: 0.86, b: 1.06 })
  for (let k = rings - 1; k >= 0; k--) {
    const f = 1 - (k / rings) * 0.62
    const lift = open + (k / rings) * 1.05
    const n = Math.max(3, Math.round(petals * (0.55 + 0.45 * f)))
    for (let i = 0; i < n; i++) {
      const an = (i + k * 0.5 + r() * 0.12) * (6.283 / n)
      const d = x.clone().multiplyScalar(Math.cos(an)).addScaledVector(y, Math.sin(an))
      const out = d.clone().multiplyScalar(Math.cos(lift)).addScaledVector(z, Math.sin(lift))
      P.leafAt(g, p.clone().addScaledVector(d, size * 0.1), out, size * f, jit(colors[Math.min(k, colors.length - 1)], r, 0.008, 0.025, 0.03), 0, z)
    }
  }
  if (eyeR) {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), z)
    P.put(lump('eye', 14, 0.07, 20), new THREE.Matrix4().compose(p.clone().addScaledVector(z, size * 0.1), q, V(eyeR, eyeR * 0.55, eyeR).multiplyScalar(size)), eye)
  }
}
/** a ball of many small florets */
function pom(P, p, r0, colors, r, n = 46) {
  P.ball(p, r0 * 0.8, mix(pick(colors, r), '#4c6b45', 0.35))
  const g = leaf('round', 0.9, { droop: 0.3, cup: 0.15, thick: 0.12, a: 0.8, b: 1.06 })
  for (const d of spread(n)) {
    const q = p.clone().addScaledVector(d, r0 * 0.78)
    const c = vary(colors, r)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + r()
      const t = V(Math.cos(a), 0, Math.sin(a))
      t.addScaledVector(d, -t.dot(d)).normalize().addScaledVector(d, 0.55)
      P.leafAt(g, q, t, r0 * 0.36, c, 0, d)
    }
  }
}

// ---- trees --------------------------------------------------------------------------------------
export function tree(o, season) {
  const P = new Plant(), r = rng(o.id), s = S4[season], bark = o.bark ?? '#7d5a41', tr = o.trunk ?? 0.095, cold = s === 3, winter = cold && !o.ever, col = o.ever ? o.col[0] : o.col[s]
  const blossoms = (o.blossomIn ?? [0]).includes(s) && o.blossom, blossomN = o.blossomNs?.[s] ?? o.blossomN ?? 0.42
  const fork = V(0.03, o.fork ?? 0.62, 0)
  P.tube([V(0, -0.02, 0), V(0.03, fork.y * 0.45, 0.01), fork], tr * 1.35, tr * 0.9, bark, 8, 10)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.5
    P.tube([V(0, 0.16, 0), V(Math.cos(a) * tr * 1.6, 0.05, Math.sin(a) * tr * 1.6), V(Math.cos(a) * tr * 2.5, -0.02, Math.sin(a) * tr * 2.5)], tr * 0.6, tr * 0.2, bark, 5, 6)
  }
  if (o.birch) for (let i = 0; i < 9; i++) P.ball(V((r() - 0.5) * 0.1, 0.1 + i * 0.09, tr * 1.02), 0.024, '#4c433e', [1.7, 0.35, 0.3])
  const twig = (a, b, r0, dep) => {
    const m = a.clone().lerp(b, 0.55).add(V((r() - 0.5) * 0.12, 0.05, (r() - 0.5) * 0.12))
    P.tube([a, m, b], r0, r0 * 0.42, bark, 6, 6)
    if (winter && dep < 3) P.tube([a.clone().add(V(0, r0 * 0.62, 0)), m.clone().add(V(0, r0 * 0.62, 0)), b.clone().add(V(0, r0 * 0.3, 0))], r0 * 0.72, r0 * 0.3, SNOW, 6, 6)
    if (dep < (winter ? 3 : 2)) {
      const n = winter ? 3 : 2
      for (let i = 0; i < n; i++) {
        const d = b.clone().sub(a).normalize(), L = b.distanceTo(a) * (0.62 + r() * 0.2), a2 = r() * 6.28
        const e = V(Math.cos(a2), o.weep ? -0.6 : 0.45, Math.sin(a2)).multiplyScalar(0.75).add(d.multiplyScalar(0.8)).normalize()
        twig(m.clone().lerp(b, 0.35 + 0.65 * (i / n)), b.clone().addScaledVector(e, L * 0.62), r0 * 0.52, dep + 1)
      }
    }
  }
  const blobs = o.blobs
  for (const [x, y, z] of blobs) twig(fork, V(x, y, z), tr * 0.62, winter ? 1 : 2)
  const L = o.leafIn?.[s] ? { ...o.leaf, ...o.leafIn[s] } : o.leaf
  const g = L.shape === 'maple' ? maple() : leaf(L.shape, L.w, { droop: 0.55, cup: 0.12, thick: 0.1 })
  if (!winter)
    for (const [x, y, z, br] of blobs) {
      const c = V(x, y, z), n = Math.round((L.n ?? 95) * 1.35 * (br / 0.45) ** 2)
      P.ball(c, br * 0.74, mix(col[1] ?? col[0], s === 2 ? '#5a2f1c' : '#22301f', blossoms ? 0.12 : 0.34), [1, 0.92, 1], lump(o.id, 5, 0.1))
      for (const d of spread(n)) {
        const f = 0.84 + r() * 0.26, q = c.clone().add(V(d.x * br * f, d.y * br * f * 0.92, d.z * br * f))
        const dir = o.weep ? d.clone().add(V((r() - 0.5) * 0.9, -1.1, (r() - 0.5) * 0.9)) : lay(d, r)
        const c1 = mix(vary(col, r), '#1f2c22', Math.max(0, -d.y) * 0.22)
        if (L.fan) {
          // a hand of five leaflets (the chestnut): the middle one longest
          const z = dir.clone().normalize(), x = d.clone().cross(z).normalize(), sz = L.size * (0.85 + r() * 0.3)
          for (let i = -2; i <= 2; i++) P.leafAt(g, q, z.clone().multiplyScalar(Math.cos(i * 0.62)).addScaledVector(x, Math.sin(i * 0.62)), sz * (1 - Math.abs(i) * 0.13), c1, 0, d)
        } else P.leafAt(g, q, dir, L.size * (0.82 + r() * 0.36), c1, (r() - 0.5) * 0.8, d)
        // an evergreen tree carries its snow on the upper side
        if (cold && d.y > 0.1 && r() < 0.42 * d.y + 0.08) snowOn(P, q.clone().addScaledVector(d, L.size * 0.2).add(V(0, 0.02, 0)), L.size * (0.4 + r() * 0.25), [1.35, 0.55, 1.35])
      }
      if (blossoms)
        for (const d of spread(Math.max(1, Math.round((o.blossomPer ? o.blossomPer * (br / 0.45) ** 2 : n) * blossomN)), -0.6)) head(P, c.clone().addScaledVector(d, br * (0.98 + r() * 0.12)), o.blossomUp ? d.clone().multiplyScalar(0.75).add(V(0, 0.8, 0.1)) : d, (o.blossomR ?? 0.082) * (0.9 + r() * 0.2), { petals: 5, w: 0.95, colors: o.blossomRings ? o.blossom : [pick(o.blossom, r)], eye: '#eebc62', eyeR: 0.22, open: 0.45, ...o.blossomHead, seed: r() })
      // upright candles of small flowers (the chestnut)
      if (o.candle && s === 0)
        for (const d of spread(Math.round(11 * (br / 0.45) ** 2), -0.35, 0.95)) {
          const q = c.clone().addScaledVector(d, br * 1.02), up = d.clone().multiplyScalar(0.35).add(V(0, 1, 0)).normalize()
          for (let k = 0; k < 15; k++) { const t = k / 14, a = k * 2.4, rr = 0.062 * (1.1 - t * 0.95); P.ball(q.clone().addScaledVector(up, 0.3 * t).add(V(Math.cos(a) * rr, 0, Math.sin(a) * rr)), 0.031 * (1.2 - t * 0.6), pick(o.candle, r), [1, 1, 1], lump('fl', 6, 0.16, 12)) }
        }
      if (o.fruit?.[s]) {
        const [fc, fr, fn] = o.fruit[s]
        for (const d of spread(Math.round(fn * (br / 0.45) ** 2), -0.75, 0.7)) {
          const q = c.clone().addScaledVector(d, br * 1.05).add(V((r() - 0.5) * 0.08, (r() - 0.5) * 0.08, 0))
          for (let i = 0; i < (fr < 0.04 ? 4 : 1); i++) P.ball(fr < 0.04 ? q.clone().add(V((r() - 0.5) * 0.09, (r() - 0.5) * 0.07, (r() - 0.5) * 0.09)) : q, fr, jit(fc, r))
          if (fr > 0.04) P.ball(q.clone().add(V(0, fr * 0.9, 0)), fr * 0.2, '#6b4a35')
        }
      }
      if (o.weep)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.28 + r(), e = V(x + Math.cos(a) * br * 1.02, y - 0.05, z + Math.sin(a) * br * 1.02), len = 0.55 + r() * 0.35
          for (let k = 0; k < 9; k++) P.leafAt(g, e.clone().add(V(Math.cos(a) * 0.015 * k, -k * len * 0.11, Math.sin(a) * 0.015 * k)), V(Math.cos(a + k) * 0.6, -0.9, Math.sin(a + k) * 0.6), L.size * 0.95, vary(col, r), 0, V(Math.cos(a), 0.3, Math.sin(a)))
        }
    }
  if (winter)
    for (const [x, y, z, br] of blobs) {
      const c = V(x, y, z)
      for (const d of spread(24)) {
        const e = c.clone().add(V(d.x * br * (0.85 + r() * 0.3), d.y * br * (0.85 + r() * 0.25) + 0.03, d.z * br * (0.85 + r() * 0.3)))
        const st = c.clone().lerp(e, 0.15), md = c.clone().lerp(e, 0.6).add(V(0, 0.05, 0))
        P.tube([st, md, e], 0.02, 0.008, bark, 5, 5)
        for (let i = 0; i < 5; i++) P.ball((i < 2 ? md : e).clone().add(V((r() - 0.5) * 0.13, (r() - 0.3) * 0.08, (r() - 0.5) * 0.13)), 0.036 + r() * 0.03, pick(['#ffffff', '#ffffff', '#f3f7ff', '#f6f2ff'], r), [1.15, 0.8, 1.15])
      }
    }
  if (winter && o.fruit?.[3]) {
    const [fc, fr, fn] = o.fruit[3]
    for (const [x, y, z, br] of blobs)
      for (const d of spread(fn, -0.8, 0.7)) {
        const q = V(x, y, z).addScaledVector(d, br * (0.5 + r() * 0.5))
        for (let i = 0; i < 4; i++) P.ball(q.clone().add(V((r() - 0.5) * 0.1, (r() - 0.5) * 0.08, (r() - 0.5) * 0.1)), fr, jit(fc, r))
        if (r() < 0.45) snowOn(P, q.clone().add(V(0, fr * 1.3, 0)), fr * 1.8)
      }
  }
  // a beech keeps some copper leaves all winter; a magnolia its silver buds
  if (winter && o.keep)
    for (const [x, y, z, br] of blobs) for (const d of spread(o.keep[1], -0.9, 0.8)) P.leafAt(g, V(x, y, z).addScaledVector(d, br * (0.6 + r() * 0.42)), d.clone().add(V(0, -0.7, 0)), L.size * 0.85, vary(o.keep[0], r), (r() - 0.5) * 0.8, d)
  if (winter && o.bud)
    for (const [x, y, z, br] of blobs) for (const d of spread(o.bud[1], -0.6, 1)) P.leafAt(leaf('oval', 0.55, { thick: 0.3, droop: 0.1 }), V(x, y, z).addScaledVector(d, br), d.clone().add(V(0, 0.8, 0)), o.bud[2], vary(o.bud[0], r))
  if (cold) snowOn(P, V(0, 0, 0), tr * 3.4, [1, 0.3, 1])
  if (s === 2 && !o.ever) for (let i = 0; i < 16; i++) { const a = r() * 6.28, q = 0.2 + r() * 0.55; P.leafAt(g, V(Math.cos(a) * q, 0.015, Math.sin(a) * q), V(r() - 0.5, 0, r() - 0.5), L.size * 0.8, vary(col, r)) }
  if (blossoms && s === 0) for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = 0.15 + r() * 0.62; P.ball(V(Math.cos(a) * q, 0.012, Math.sin(a) * q), 0.026, pick(o.blossom, r), [1, 0.25, 0.8]) }
  return P.build()
}
export function conifer(o, season) {
  const P = new Plant(), r = rng(o.id), w = season === 'winter', g = leaf('blade', o.nw ?? 0.3, { droop: 0.35, thick: 0.13, cup: 0 }), T = o.tiers ?? 6, H = o.h ?? 2.1
  P.tube([V(0, -0.02, 0), V(0, H * 0.5, 0), V(0, H * 0.94, 0)], 0.1, 0.03, o.bark ?? '#6b4a35', 6, 8)
  for (let t = 0; t < T; t++) {
    const f = t / (T - 1), y = 0.36 + (H - 0.5) * f, R = (o.R ?? 0.66) * (1 - f * 0.86) ** (o.pow ?? 0.9), n = Math.max(7, Math.round(17 * (1 - f * 0.55)))
    P.ball(V(0, y - 0.02, 0), R * 0.72, mix(o.col[0], '#15241d', 0.4), [1, 0.42, 1], lump('con', 6, 0.12))
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < n; i++) {
        const a = ((i + ring * 0.5 + r() * 0.3) / n) * 6.283, d = V(Math.cos(a), -0.42 + ring * 0.42, Math.sin(a)), q = V(Math.cos(a) * R * 0.32, y + ring * 0.075, Math.sin(a) * R * 0.32)
        const L = R * (0.86 - ring * 0.2) * (0.9 + r() * 0.2)
        P.leafAt(g, q, d, [Math.max(L, 0.3), Math.max(L, 0.3), L], jit(pick(o.col, r), r, 0.01, 0.035))
        if (w && ring > 0 && (i + ring) % 2 === 0) snowOn(P, q.clone().addScaledVector(d.clone().normalize(), L * (0.45 + r() * 0.3)).add(V(0, 0.035, 0)), 0.055 + R * 0.075, [1.25, 0.55, 1.25])
      }
    if (o.cones && t < T - 2) for (let i = 0; i < 4; i++) { const a = r() * 6.28; P.ball(V(Math.cos(a) * R * 0.86, y - 0.06, Math.sin(a) * R * 0.86), 0.042, '#8a6242', [1, 1.6, 1], lump('cone', 14, 0.14, 14)) }
  }
  if (w) { snowOn(P, V(0, H - 0.02, 0), 0.075, [1, 1.1, 1]); snowOn(P, V(0, 0, 0), 0.42, [1, 0.16, 1]) }
  return P.build()
}
/** cypress, yew, holly, roses…: one leafy flame or cushion, with flowers and berries on it */
export function dome(o, season) {
  const P = new Plant(), r = rng(o.id), w = season === 'winter', s = S4[season], [rx, ry] = o.size, col = o.col[s] ?? o.col[0], L = o.leaf
  const g = leaf(L.shape, L.w, { droop: 0.4, cup: 0.12, thick: 0.12 })
  if (o.stem) P.tube([V(0, 0, 0), V(0.01, o.stem * 0.5, 0), V(0.02, o.stem, 0)], 0.075, 0.06, o.bark ?? '#6b4a35')
  const c = V(0, (o.stem ?? 0) + ry * 0.86, 0)
  const prof = (y) => (o.flame ? 1 - 0.36 * y : 1)
  P.ball(c, 1, mix(col[0], '#1c2a1f', 0.4), [rx * 0.8, ry * 0.86, rx * 0.8], lump(o.id, 7, 0.08))
  for (const d of spread(L.n)) {
    const k = prof(d.y), bump = 1 + 0.1 * Math.sin(d.x * 7 + o.id.length) * Math.cos(d.z * 6), q = c.clone().add(V(d.x * rx * k * bump, d.y * ry, d.z * rx * k * bump))
    if (q.y < 0.03) continue
    const dir = o.flame ? d.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 0.7, 0.9, (r() - 0.5) * 0.7)) : lay(d, r, 0.6)
    P.leafAt(g, q, dir, L.size * (0.8 + r() * 0.4), mix(vary(col, r), '#1f2c22', Math.max(0, -d.y) * 0.3), (r() - 0.5) * 0.7, d)
    if (w && d.y > 0.22 && r() < (0.36 * d.y + 0.1) * (o.snow ?? 1)) snowOn(P, q.clone().addScaledVector(d, L.size * 0.25).add(V(0, 0.02, 0)), L.size * (0.42 + r() * 0.3), [1.3, 0.6, 1.3])
  }
  const f = o.fruit?.[s]
  if (f)
    for (const d of spread(f[2], -0.5, 0.9)) {
      const k = prof(d.y), q = c.clone().add(V(d.x * rx * k * 1.06, d.y * ry * 1.04, d.z * rx * k * 1.06))
      if (q.y < 0.08) continue
      for (let i = 0; i < (f[3] ?? 3); i++) P.ball(q.clone().add(V((r() - 0.5) * f[1] * 2.6, (r() - 0.5) * f[1] * 2, (r() - 0.5) * f[1] * 2.6)), f[1], jit(f[0], r, 0.01, 0.04))
    }
  const F = o.flowers?.[s]
  if (F)
    for (const d of spread(F.n, -0.25, 0.97)) {
      const k = prof(d.y), q = c.clone().add(V(d.x * rx * k * 1.02, d.y * ry * 1.02, d.z * rx * k * 1.02))
      if (q.y < 0.12) continue
      if (F.pom) pom(P, q, F.r, F.colors, r, 34)
      else head(P, q.addScaledVector(d, F.r * 0.2), d.clone().add(V(0, 0.35, 0.35)), F.r * (0.88 + r() * 0.24), { ...F, seed: r() })
    }
  if (w) { snowOn(P, c.clone().add(V(0, ry * 0.95, 0)), rx * (o.flame ? 0.2 : 0.34), [1, 0.35, 1]); snowOn(P, V(0, 0, 0.02), rx * 0.95, [1, 0.13, 1]) }
  if (s === 2 && !o.ever) for (let i = 0; i < 9; i++) { const a = r() * 6.28; P.leafAt(g, V(Math.cos(a) * rx * 1.1, 0.015, Math.sin(a) * rx * 1.1), V(r() - 0.5, 0, r() - 0.5), L.size * 0.8, vary(col, r)) }
  return P.build()
}
/** a bare shrub in winter: arching canes with snow, hips or berries, and a few warm leaves left */
export function canes(o) {
  const P = new Plant(), r = rng(o.id), [rx, ry] = o.size, n = o.canes ?? 15, g = leaf('oval', 0.55, {})
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, q = Math.sqrt((i + 0.6) / n), e = V(Math.cos(a) * rx * q, ry * (1.75 - q * 0.75) * (0.85 + r() * 0.25), Math.sin(a) * rx * q)
    const c = P.tube([V(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06), V(e.x * 0.45, e.y * 0.62, e.z * 0.45), e], 0.026, 0.013, o.cane, 8, 6)
    for (const t of [0.42, 0.6, 0.78, 0.96]) {
      const p = c.getPointAt(t)
      snowOn(P, p.clone().add(V(0, 0.022, 0)), (0.04 + r() * 0.02) * (o.snow ?? 1), [1.5, 0.65, 1.2])
      if (o.hip) for (let k = 0; k < 2; k++) P.ball(p.clone().add(V((r() - 0.5) * 0.13, -0.03 + (r() - 0.5) * 0.08, (r() - 0.5) * 0.13 + 0.02)), o.hipR ?? 0.036, jit(o.hip, r, 0.01, 0.05), [1, 1.15, 1])
      if (o.thorns) for (let k = 0; k < 2; k++) P.leafAt(leaf('lance', 0.22, {}), p, V(r() - 0.5, 0.2, r() - 0.3), 0.085, o.cane)
      if (o.keep && r() < 0.65) P.leafAt(g, p, V(r() - 0.5, -0.2, r() - 0.5), 0.13, vary(o.keep, r))
    }
    if (o.dry) { pom(P, e.clone().add(V(0, 0.04, 0)), o.dry[1], o.dry[0], r, 22); snowOn(P, e.clone().add(V(0, 0.04 + o.dry[1] * (o.cap ? 1 : 0.85), 0)), o.dry[1] * (o.cap ?? 0.78), [1, o.cap ? 0.3 : 0.45, 1]) }
  }
  // a few leaves that stay green at the foot
  if (o.foot) for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.5; P.leafAt(g, V(Math.cos(a) * rx * 0.55, 0.02, Math.sin(a) * rx * 0.55 + 0.06), V(Math.cos(a), 0.55, Math.sin(a) + 0.4), 0.2 + r() * 0.05, vary(o.foot, r)) }
  snowOn(P, V(0, 0, 0), rx * 0.9, [1, 0.16, 1])
  return P.build()
}
/** a clump: leaves from the ground, stems, heads. The recipe of every flower and cushion */
export function clump(o, season) {
  const P = new Plant(), r = rng(o.id + season), s = S4[season], w = s === 3, B = o.base, col = o.col[s] || o.col[0], R = o.R ?? 0.42
  const g = leaf(B.shape, B.w, { droop: B.droop ?? 0.9, cup: B.cup ?? 0.18, thick: B.thick ?? 0.08, vein: 0.2 }), n = Math.round(B.n * (w && !o.ever ? 0.6 : 1))
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, q = Math.sqrt((i + 0.4) / n), p = V(Math.cos(a) * R * q * (B.gather ?? 0.7), 0, Math.sin(a) * R * q * (B.gather ?? 0.7))
    const d = V(Math.cos(a), B.up * (1.25 - q * 0.8) * (w && !o.ever ? 0.6 : 1), Math.sin(a)), L = B.size * (0.8 + r() * 0.4)
    P.leafAt(g, p, d, L, vary(col, r))
    if (w && r() < 0.5) snowOn(P, p.clone().addScaledVector(d.normalize(), L * 0.55).add(V(0, 0.01, 0)), L * 0.17, [1.3, 0.5, 1.3])
  }
  const F = o.flower?.[s]
  if (F)
    for (let i = 0; i < F.n; i++) {
      const a = i * 2.39996 + 0.6, q = Math.sqrt((i + 0.35) / F.n) * R * (F.spread ?? 0.8), H = F.h * (0.8 + r() * 0.3) * (1 - (q / R) * 0.16), lean = F.lean ?? 0.35
      const top = V(Math.cos(a) * (q + H * lean * 0.3), H, Math.sin(a) * (q + H * lean * 0.3)), st = F.stem ?? 0.017
      P.tube([V(Math.cos(a) * q * 0.7, 0, Math.sin(a) * q * 0.7), V(Math.cos(a) * q * 0.9, H * 0.55, Math.sin(a) * q * 0.9), top], st, st * 0.75, F.stemC ?? '#6f9450', 7, 6)
      for (let k = 1; k <= (F.leaves ?? 0); k++) { const an = k * 2.4 + i; P.leafAt(leaf('heart', 0.72, { droop: 0.7 }), V(Math.cos(a) * q * 0.85, H * (k / (F.leaves + 1)) * 0.86, Math.sin(a) * q * 0.85), V(Math.cos(an), 0.35, Math.sin(an)), F.leafS ?? 0.24, vary(col, r)) }
      if (F.type === 'spike') {
        const m = F.m, len = H * F.len
        for (let k = 0; k < m; k++) {
          const t = k / (m - 1), an = k * 2.39996, rr = F.r * (1.05 - t * 0.62), q2 = top.clone().add(V(Math.cos(an) * rr * 0.55, -len * (1 - t), Math.sin(an) * rr * 0.55))
          if (F.bell) P.leafAt(BELL(), q2, V(Math.cos(an), -0.45, Math.sin(an) + 0.4), rr * 1.15, mix(F.colors[0], F.colors[1], t))
          else P.ball(q2, rr * 0.5, vary(F.colors, r), [1, 1.25, 1], lump('fl', 6, 0.16, 12))
        }
        if (w) snowOn(P, top.clone().add(V(0, 0.01, 0)), F.r * 0.62, [1, 0.8, 1])
      } else if (F.type === 'nod') {
        for (let k = 0; k < (F.k ?? 1); k++) {
          const an = a + k * 1.6, q2 = top.clone().add(V(Math.cos(an) * F.r * 0.7, -F.r * (0.1 + k * 0.75), Math.sin(an) * F.r * 0.7 + 0.02))
          P.tube([top.clone().add(V(0, -F.r * k * 0.7, 0)), q2.clone().lerp(top, 0.3).add(V(0, 0.02, 0)), q2], 0.01, 0.008, '#7fa35c', 3, 5)
          P.leafAt(BELL(), q2, V(Math.cos(an) * 0.25, -1, 0.25), F.r, F.colors[k % F.colors.length], 0, V(0, 0, 1))
        }
      } else if (F.type === 'pom') pom(P, top, F.r, F.colors, r, F.m ?? 40)
      else if (F.type === 'thistle') {
        // a prickly green bulb with a soft brush of purple on top
        const up = V(Math.cos(a) * lean, 1, Math.sin(a) * lean + 0.35).normalize(), R0 = F.r
        P.ball(top, R0 * 0.72, F.bulb, [1, 0.95, 1])
        for (const d of spread(30, -0.8, 0.7)) P.leafAt(leaf('lance', 0.3), top.clone().addScaledVector(d, R0 * 0.62), d.clone().add(V(0, 0.5, 0)), R0 * 0.55, jit(F.bulb, r))
        for (const d of spread(Math.round(54 * Math.min(1, F.tuft + 0.3)), 0.18, 1)) { const e = new THREE.Vector3().copy(d).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up)); P.leafAt(leaf('blade', 0.16, { droop: 0.2 }), top.clone().addScaledVector(up, R0 * 0.35), e, R0 * (0.75 + 0.9 * F.tuft) * (0.9 + r() * 0.2), vary(F.colors, r)) }
        // two or three spiny leaves up the stem
        for (const k of [0.35, 0.62]) { const an = a + k * 9; P.leafAt(leaf('spiny', 0.45, { droop: 0.7 }), V(Math.cos(a) * q * 0.85, H * k, Math.sin(a) * q * 0.85), V(Math.cos(an), 0.35, Math.sin(an)), 0.2, vary(col, r)) }
        if (w) snowOn(P, top.clone().add(V(0, R0 * 1.05, 0)), R0 * 0.75, [1.1, 0.5, 1.1])
      } else if (F.type === 'violet') {
        // five petals: two up, two to the side, one broad one below with a pale throat
        const z = V(Math.cos(a) * 0.35, 0.5, 0.9).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), c0 = pick(F.colors, r), g2 = leaf('petal', 0.85, { thick: 0.1, droop: 0.25, cup: 0.12, vein: 0.03, a: 0.88, b: 1.05 })
        for (const [an, L2] of [[1.05, 1], [2.09, 1], [0.05, 0.95], [3.09, 0.95], [-1.57, 1.2]]) { const d = x.clone().multiplyScalar(Math.cos(an)).addScaledVector(y, Math.sin(an)); P.leafAt(g2, top, d.addScaledVector(z, 0.2), F.r * L2 * 1.1, jit(c0, r, 0.008, 0.03), 0, z) }
        P.ball(top.clone().addScaledVector(z, F.r * 0.22), F.r * 0.24, '#fff3d0'); P.ball(top.clone().addScaledVector(z, F.r * 0.36), F.r * 0.13, '#f3b93c')
      } else if (F.type === 'cap') {
        P.ball(top, F.r, F.colors[0], [1, 0.62, 1])
        for (const d of spread(11, 0.15, 0.95)) P.ball(top.clone().add(V(d.x * F.r * 0.98, d.y * F.r * 0.62, d.z * F.r * 0.98)), F.r * 0.13, '#fff6ea', [1, 0.6, 1])
        if (w) snowOn(P, top.clone().add(V(0, F.r * 0.5, 0)), F.r * 0.62, [1, 0.35, 1])
      } else {
        head(P, top, V(Math.cos(a) * lean, 0.55, Math.sin(a) * lean + (F.face ?? 0.55)), F.r * (0.88 + r() * 0.24), { ...F, ...(F.mixed && { colors: [F.mixed[i % 3]] }), seed: r() })
        if (w && F.snow !== false && r() < 0.6) snowOn(P, top.clone().add(V(0, F.r * 0.35, 0)), F.r * 0.42, [1.2, 0.5, 1])
      }
    }
  if (w) for (let i = 0; i < 4; i++) { const a = r() * 6.28; snowOn(P, V(Math.cos(a) * R * 0.55, 0, Math.sin(a) * R * 0.55), R * 0.42, [1, 0.2, 1]) }
  return P.build()
}
let bell
export const BELL = () => {
  if (bell) return bell
  const pts = [[0.02, 0], [0.2, 0.06], [0.3, 0.3], [0.33, 0.62], [0.46, 0.95], [0.4, 0.95], [0.27, 0.62], [0.2, 0.3], [0.02, 0.12]].map((p) => new THREE.Vector2(...p))
  bell = new THREE.LatheGeometry(pts, 14); bell.rotateX(Math.PI / 2)
  const P = bell.attributes.position, c = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) c.fill(0.8 + 0.25 * P.getZ(i), i * 3, i * 3 + 3)
  bell.setAttribute('color', new THREE.BufferAttribute(c, 3)); return bell
}

// ---- the kinds ----------------------------------------------------------------------------------
const G = { fresh: ['#93c152', '#a9cf66', '#7fb24c'], leaf: ['#6da24a', '#81b055', '#5c9345'], deep: ['#4c8a4d', '#5f9a55', '#417c48'] }
const crown = (k = 1, h = 1.32) => [[0, h + 0.34 * k, 0, 0.46 * k], [-0.44 * k, h, 0.06, 0.4 * k], [0.45 * k, h + 0.04, 0.02, 0.41 * k], [0.04, h - 0.03, 0.42 * k, 0.4 * k], [-0.1, h + 0.05, -0.4 * k, 0.38 * k]]
const roseH = (c, r, n) => ({ n, r, petals: 10, rings: 4, w: 0.95, open: 0.3, colors: c, eyeR: 0 })
const RED = ['#ee6d88', '#e24c70', '#cc365c'], PINK = ['#fac0cd', '#f39fb4', '#e87f9b']
const rosy = [G.leaf, G.leaf, ['#9aa84a', '#c39a48', '#7f9a47']]
export const KINDS = {
  oak: (s) => tree({ id: 'oak', trunk: 0.13, bark: '#8a6547', blobs: crown(1.1, 1.3), leaf: { shape: 'lobe', w: 0.72, size: 0.21, n: 92 }, col: [['#a9c85c', '#bcd672', '#94b94f'], G.leaf, ['#e0a043', '#d5873a', '#c9713a', '#e6b95a'], []], fruit: [0, 0, ['#a9743f', 0.045, 7]] }, s),
  sapling: (s) => tree({ id: 'sapling', trunk: 0.055, fork: 0.55, blobs: [[0, 1.12, 0, 0.33], [-0.2, 0.9, 0.08, 0.25], [0.21, 0.93, 0.04, 0.26]], leaf: { shape: 'oval', w: 0.6, size: 0.17, n: 90 }, col: [G.fresh, G.leaf, ['#e6b04c', '#dc9a44', '#efc46a'], []] }, s),
  birch: (s) => tree({ id: 'birch', birch: 1, trunk: 0.085, fork: 0.86, bark: '#ece6db', blobs: [[0, 1.86, 0, 0.36], [-0.27, 1.5, 0.08, 0.34], [0.28, 1.45, 0.05, 0.34], [0, 1.3, 0.22, 0.32]], leaf: { shape: 'heart', w: 0.7, size: 0.135, n: 120 }, col: [G.fresh, ['#86b65a', '#99c46a', '#74a851'], ['#f0c94f', '#f5d96e', '#e5b13f'], []] }, s),
  cherry: (s) => tree({ id: 'cherry', trunk: 0.1, bark: '#835848', blobs: crown(1, 1.12), leaf: { shape: 'oval', w: 0.55, size: 0.17, n: 70 }, col: [['#f6c3d3', '#f9d4df', '#f2adc4'], G.leaf, ['#e5703f', '#d9563c', '#efa04e'], []], blossom: ['#fbd5e0', '#f7bfd1', '#fdeaf0'], blossomN: 0.62, blossomR: 0.1, fruit: [0, ['#c92f3d', 0.036, 13]] }, s),
  apple: (s) => tree({ id: 'apple', trunk: 0.11, bark: '#80604a', blobs: crown(0.98, 1.05), leaf: { shape: 'oval', w: 0.62, size: 0.18, n: 84 }, col: [G.fresh, G.leaf, ['#a9ad4b', '#c2b052', '#8fa047'], []], blossom: ['#fdeef0', '#fbdde3', '#ffffff'], fruit: [0, ['#a8c052', 0.055, 7], ['#d5433c', 0.072, 9]] }, s),
  maple: (s) => tree({ id: 'maple', trunk: 0.11, bark: '#7e5a45', blobs: crown(1.06, 1.3), leaf: { shape: 'maple', size: 0.18, n: 92 }, col: [['#b5cf63', '#c6d977', '#a0c256'], G.leaf, ['#e2593a', '#ee7d3f', '#cf4136', '#f29c48'], []] }, s),
  willow: (s) => tree({ id: 'willow', weep: 1, trunk: 0.12, bark: '#806a50', blobs: [[0, 1.55, 0, 0.42], [-0.42, 1.32, 0.05, 0.34], [0.42, 1.34, 0.03, 0.34], [0, 1.25, 0.38, 0.32]], leaf: { shape: 'lance', w: 0.32, size: 0.2, n: 70 }, col: [['#b9d169', '#c9dc80', '#a7c45c'], ['#96bb62', '#a8c873', '#84ac56'], ['#e4c558', '#eed475', '#d5b049'], []] }, s),
  rowan: (s) => tree({ id: 'rowan', trunk: 0.085, bark: '#7f6a5b', fork: 0.7, blobs: crown(0.86, 1.3), leaf: { shape: 'lance', w: 0.42, size: 0.17, n: 95 }, col: [G.fresh, G.leaf, ['#dd7a3a', '#cf5d3a', '#e9a24c'], []], blossom: ['#fbf6e6', '#ffffff'], blossomR: 0.07, fruit: [0, ['#e0632f', 0.03, 9], ['#d93b2c', 0.034, 14], ['#d8322c', 0.034, 9]] }, s),
  pine: (s) => conifer({ id: 'pine', h: 2.15, col: ['#3f7d5c', '#4f8d67', '#357050'], cones: 1 }, s),
  cedar: (s) => conifer({ id: 'cedar', h: 1.95, R: 0.86, tiers: 5, pow: 0.6, col: ['#5a8b74', '#6c9b83', '#4c7c66'] }, s),
  yew: (s) => dome({ id: 'yew', size: [0.5, 0.78], stem: 0.12, col: [['#3f7049', '#4c7f54', '#356340']], leaf: { shape: 'lance', w: 0.34, size: 0.13, n: 620 }, ever: 1, fruit: [0, 0, ['#d8433d', 0.03, 28, 1], ['#d8433d', 0.034, 34, 1]] }, s),
  cypress: (s) => dome({ id: 'cypress', flame: 1, size: [0.3, 1.05], stem: 0.1, col: [['#437a5a', '#528a67', '#39694d']], leaf: { shape: 'lance', w: 0.36, size: 0.14, n: 620 }, ever: 1 }, s),
  holly: (s) => dome({ id: 'holly', size: [0.46, 0.56], stem: 0.1, col: [['#2f7a4c', '#3f8c59', '#28693f']], leaf: { shape: 'tooth', w: 0.62, size: 0.18, n: 230 }, ever: 1, fruit: [0, 0, ['#d93636', 0.036, 26], ['#dc2f34', 0.042, 40]], flowers: [{ n: 26, r: 0.05, petals: 4, w: 0.9, colors: ['#fbf8ea'], eyeR: 0.2 }] }, s),
  laurel: (s) => dome({ id: 'laurel', size: [0.48, 0.52], stem: 0.06, snow: 0.6, col: [['#4c8a55', '#5d9b62', '#3f7a4b']], leaf: { shape: 'oval', w: 0.46, size: 0.2, n: 230 }, ever: 1, flowers: [{ n: 22, r: 0.055, pom: 1, colors: ['#fdf6d6', '#f7ebb8'] }] }, s),
  'climbing-rose': (s) => (s === 'winter' ? canes({ id: 'cl', size: [0.36, 0.72], canes: 17, cane: '#7d8a52', hip: '#d8433a', keep: ['#7da04f', '#a9ad4b'] }) : dome({ id: 'climbing-rose', flame: 1, size: [0.42, 0.86], col: rosy, leaf: { shape: 'oval', w: 0.6, size: 0.16, n: 330 }, flowers: [roseH(PINK, 0.13, 26), roseH(PINK, 0.14, 34), roseH(PINK, 0.13, 15)] }, s)),
  rose: (s) => (s === 'winter' ? canes({ id: 'ro', size: [0.42, 0.42], canes: 14, cane: '#7d8a52', hip: '#d8433a', keep: ['#7da04f', '#a9ad4b'] }) : dome({ id: 'rose', size: [0.46, 0.42], col: rosy, leaf: { shape: 'oval', w: 0.62, size: 0.16, n: 230 }, flowers: [roseH(RED, 0.16, 13), roseH(RED, 0.175, 20), roseH(RED, 0.16, 9)] }, s)),
  hydrangea: (s) => (s === 'winter' ? canes({ id: 'hy', size: [0.4, 0.4], canes: 13, cane: '#a98a6c', dry: [['#d9b3bd', '#c3b0d4', '#e6cfd0'], 0.085], cap: 0.55, foot: G.leaf }) : dome({ id: 'hydrangea', size: [0.5, 0.42], col: [G.fresh, G.deep, ['#8f9a4c', '#b08c4a', '#6f8c4a']], leaf: { shape: 'heart', w: 0.7, size: 0.22, n: 150 }, flowers: [0, { n: 15, r: 0.17, pom: 1, colors: ['#8fb0ea', '#a7a4ec', '#c1b3f2', '#9cc4ee'] }, { n: 13, r: 0.16, pom: 1, colors: ['#a99fce', '#c39bb8', '#b9a9d6'] }] }, s)),
  peony: (s) => { const f = { n: 9, r: 0.22, petals: 11, rings: 4, w: 0.95, open: 0.35, colors: ['#f7b5c8', '#f8c9d6', '#fbe0e6'], eyeR: 0.12 }; return s === 'winter' ? canes({ id: 'pe', size: [0.38, 0.34], canes: 12, cane: '#b0594f', hip: '#d98a8a', hipR: 0.03, keep: ['#b97a4a'] }) : dome({ id: 'peony', size: [0.46, 0.36], col: [G.leaf, G.deep, ['#b9834a', '#c96a45', '#9c8a48']], leaf: { shape: 'lance', w: 0.42, size: 0.24, n: 170 }, flowers: [f, f] }, s) },
  bramble: (s) => (s === 'winter' ? canes({ id: 'br', size: [0.5, 0.42], canes: 18, cane: '#96505a', hip: '#4b3558', hipR: 0.034, keep: ['#a8644a', '#7f8f4a'] }) : dome({ id: 'bramble', size: [0.54, 0.42], col: [G.leaf, G.deep, ['#b9683f', '#8f8a45', '#cf8446']], leaf: { shape: 'tooth', w: 0.7, size: 0.18, n: 220 }, flowers: [0, { n: 13, r: 0.07, petals: 5, w: 0.9, colors: ['#f7e6f2'] }], fruit: [0, ['#8c2f4a', 0.034, 16, 5], ['#3d2a4c', 0.036, 26, 6]] }, s)),
  lavender: (s) => clump({ id: 'lavender', ever: 1, R: 0.4, col: [['#a3b98c', '#b3c79b', '#91aa7d'], 0, 0, ['#a9bda0', '#b9cbb2']], base: { shape: 'blade', w: 0.16, size: 0.34, n: 90, up: 1.5, droop: 0.5 }, flower: [{ type: 'spike', n: 24, h: 0.62, len: 0.42, m: 11, r: 0.062, colors: ['#a88ade', '#9474d0', '#bda4ea'], stemC: '#93ad78' }, { type: 'spike', n: 32, h: 0.7, len: 0.44, m: 12, r: 0.064, colors: ['#a88ade', '#9474d0', '#bda4ea'], stemC: '#93ad78' }, { type: 'spike', n: 12, h: 0.6, len: 0.4, m: 10, r: 0.05, colors: ['#b5a6c0', '#a893b8'], stemC: '#a9a878' }, { type: 'spike', n: 10, h: 0.5, len: 0.36, m: 9, r: 0.05, colors: ['#b9aac9', '#cdc2d6'], stemC: '#a3a584' }] }, s),
  sunflower: (s) => { const f = { petals: 17, rings: 2, w: 0.42, shape: 'lance', open: 0.12, droop: 0.2, leaves: 4, leafS: 0.26, stem: 0.03, face: 1 }; return clump({ id: 'sunflower', R: 0.3, col: [G.fresh, G.leaf, ['#a7ab4a', '#c1a94c'], G.leaf], base: { shape: 'heart', w: 0.7, size: 0.26, n: 12, up: 0.5 }, flower: [{ type: 'pom', n: 4, h: 0.7, r: 0.075, colors: ['#a9c85c', '#8fb84e'], leaves: 4, stem: 0.026 }, { ...f, n: 5, h: 1.3, r: 0.235, colors: ['#f8c23a', '#f3a92e'], eye: '#7a4a2a', eyeR: 0.46 }, { ...f, n: 4, h: 1.2, r: 0.225, colors: ['#f0b23a', '#e2962f'], eye: '#6b4027', eyeR: 0.48 }, { ...f, leaves: 0, n: 4, h: 0.98, r: 0.13, petals: 12, rings: 1, w: 0.5, colors: ['#cfa468', '#b98f5b'], eye: '#7d5638', eyeR: 0.72, stemC: '#b79a68' }] }, s) },
  foxglove: (s) => clump({ id: 'foxglove', R: 0.32, col: [G.leaf, G.leaf, ['#9da24b', '#7f9a4b'], G.leaf], base: { shape: 'lance', w: 0.5, size: 0.36, n: 18, up: 0.55 }, flower: [0, { type: 'spike', bell: 1, n: 5, h: 1.12, len: 0.62, m: 21, r: 0.125, colors: ['#c866b8', '#e9a7dd'], stem: 0.024 }] }, s),
  daisy: (s) => { const f = { petals: 13, w: 0.36, open: 0.15, colors: ['#ffffff'], eyeR: 0.36, face: 0.7 }; return clump({ id: 'daisy', R: 0.44, ever: 1, col: [G.leaf, G.leaf, ['#8fa34c', '#7b9a4a'], G.leaf], base: { shape: 'oval', w: 0.4, size: 0.22, n: 40, up: 0.55 }, flower: [{ ...f, n: 11, h: 0.36, r: 0.115 }, { ...f, n: 15, h: 0.42, r: 0.12 }, { ...f, n: 9, h: 0.38, r: 0.115 }, { ...f, n: 4, h: 0.28, r: 0.1, open: 0.35 }] }, s) },
  poppy: (s) => { const f = { petals: 5, w: 1.15, open: 0.5, cup: 0.35, colors: ['#ea5a3f'], eye: '#3f3a36', eyeR: 0.26 }; return clump({ id: 'poppy', R: 0.4, col: [G.leaf, G.leaf, ['#a9a552', '#8f9d50'], ['#8fb08a', '#9dbd97']], base: { shape: 'lobe', w: 0.42, size: 0.3, n: 26, up: 0.8 }, flower: [{ ...f, n: 6, h: 0.56, r: 0.15 }, { ...f, n: 10, h: 0.64, r: 0.16 }, { type: 'pom', n: 7, h: 0.5, r: 0.05, colors: ['#c7b27c'], stemC: '#b9a06a' }, { type: 'pom', n: 6, h: 0.46, r: 0.05, colors: ['#cdb98a'], stemC: '#bda878' }] }, s) },
  bluebells: (s) => clump({ id: 'bluebells', R: 0.38, col: [G.leaf, G.deep, ['#9aa552'], G.leaf], base: { shape: 'blade', w: 0.16, size: 0.42, n: 38, up: 1.1 }, flower: [{ type: 'nod', k: 5, n: 10, h: 0.55, r: 0.095, colors: ['#7288e0', '#8b9bee', '#6b7cd6'] }] }, s),
  snowdrop: (s) => clump({ id: 'snowdrop', R: 0.36, ever: 1, col: [G.leaf, G.leaf, G.leaf, ['#7fae62', '#93bf74']], base: { shape: 'blade', w: 0.17, size: 0.34, n: 34, up: 1.5 }, flower: [{ type: 'nod', n: 13, h: 0.42, r: 0.125, colors: ['#ffffff'] }, 0, 0, { type: 'nod', n: 15, h: 0.42, r: 0.13, colors: ['#ffffff'] }] }, s),
  'winter-rose': (s) => clump({ id: 'winter-rose', R: 0.42, ever: 1, col: [['#4f8a5c', '#5f9a69'], 0, 0, ['#4f8a5c', '#66a070']], base: { shape: 'lance', w: 0.36, size: 0.3, n: 34, up: 0.55 }, flower: [{ n: 6, h: 0.32, r: 0.14, petals: 5, w: 1, open: 0.35, colors: ['#e9d5dc'], eye: '#e8c552', eyeR: 0.26, face: 0.8 }, 0, 0, { n: 9, h: 0.34, r: 0.155, petals: 5, w: 1.02, open: 0.32, colors: ['#fbe6ea'], eye: '#ecc64e', eyeR: 0.27, face: 0.85, snow: false }] }, s),
  marigolds: (s) => clump({ id: 'marigolds', R: 0.42, ever: 1, col: [G.leaf], base: { shape: 'lance', w: 0.4, size: 0.2, n: 46, up: 0.7 }, flower: [0, { type: 'pom', n: 13, h: 0.36, r: 0.092, colors: ['#f59a35', '#f8b442', '#ee7f2c'], m: 34 }, { type: 'pom', n: 12, h: 0.36, r: 0.095, colors: ['#f08a2f', '#f5a83a', '#e26f2a'], m: 34 }] }, s),
  beech: (s) => tree({ id: 'beech', trunk: 0.135, bark: '#a1968c', fork: 0.72, blobs: [[0, 1.74, 0, 0.5], [-0.5, 1.42, 0.06, 0.46], [0.52, 1.44, 0.02, 0.46], [0.04, 1.32, 0.44, 0.46], [-0.1, 1.42, -0.42, 0.4], [-0.3, 1.12, 0.34, 0.32], [0.38, 1.12, 0.32, 0.32]], leaf: { shape: 'oval', w: 0.66, size: 0.15, n: 112 }, col: [['#a5cf5e', '#b9da77', '#93c152'], ['#6fa554', '#83b761', '#5d9348'], ['#d98a3e', '#c96f35', '#e6a955', '#dd9c48'], ['#d9a05c']], fruit: [0, 0, ['#a9743f', 0.03, 5]], keep: [['#dc9a55', '#e6b06c', '#cf8547'], 34] }, s),
  chestnut: (s) => tree({ id: 'chestnut', trunk: 0.13, bark: '#84624b', fork: 0.66, blobs: [[0, 1.82, 0, 0.42], [-0.34, 1.46, 0.08, 0.45], [0.36, 1.48, 0.04, 0.45], [0.02, 1.28, 0.36, 0.45], [-0.08, 1.4, -0.36, 0.42]], leaf: { shape: 'lance', w: 0.46, size: 0.215, n: 36, fan: 1 }, col: [['#8fc255', '#a3d069', '#7db149'], ['#66a04a', '#7ab159', '#558f42'], ['#e0ac45', '#d08a3c', '#ebc263', '#b9a04a'], []], candle: ['#ffffff', '#fff3ee', '#fbd7dc'], fruit: [0, ['#b7cf62', 0.052, 7], ['#8a4a2c', 0.055, 8]], bud: [['#b5604a', '#c67a58'], 12, 0.1] }, s),
  elm: (s) => tree({ id: 'elm', trunk: 0.11, bark: '#8d735c', fork: 0.78, blobs: [[0, 1.86, 0, 0.42], [-0.56, 1.78, 0.04, 0.36], [0.57, 1.8, 0.02, 0.37], [-0.3, 1.46, 0.2, 0.32], [0.32, 1.46, 0.18, 0.32], [0, 1.72, -0.36, 0.36]], leaf: { shape: 'tooth', w: 0.62, size: 0.15, n: 112 }, col: [['#a9d066', '#bcdc80', '#98c357'], ['#62a052', '#76b061', '#528e47'], ['#f0ca4c', '#f6dc74', '#e2b440', '#c9bc55'], []], blossom: ['#dfeaa0', '#eef3c0'], blossomR: 0.06, blossomN: 0.5, blossomHead: { eyeR: 0.3, eye: '#cf8d6a', open: 0.7 } }, s),
  hawthorn: (s) => tree({ id: 'hawthorn', trunk: 0.095, bark: '#7a5f4e', fork: 0.55, blobs: crown(0.98, 1.06), leaf: { shape: 'lobe', w: 0.8, size: 0.135, n: 118 }, col: [['#8fbe58', '#a5cd6c', '#7eae4c'], ['#5f994c', '#73aa5a', '#528a45'], ['#d59a45', '#c4713c', '#a9a04a', '#e0b45c'], []], blossom: ['#ffffff', '#fff6f3', '#fde8ec'], blossomIn: [0, 1], blossomNs: [0.95, 0.16], blossomR: 0.068, blossomHead: { eye: '#e79aa6' }, fruit: [0, 0, ['#cf2f38', 0.036, 20], ['#d42f38', 0.037, 13]] }, s),
  magnolia: (s) => tree({ id: 'magnolia', trunk: 0.085, bark: '#94806f', fork: 0.5, blobs: [[0, 1.5, 0, 0.36], [-0.42, 1.2, 0.05, 0.36], [0.43, 1.24, 0.02, 0.36], [0.02, 1.08, 0.36, 0.36], [-0.06, 1.2, -0.34, 0.32]], leaf: { shape: 'oval', w: 0.54, size: 0.23, n: 58 }, leafIn: [{ n: 60, size: 0.12 }], col: [['#bcd67e', '#d6e2a0', '#c9dd8e'], ['#5f9f52', '#76b062', '#4f8d48'], ['#d9b04c', '#c79a48', '#a9a552', '#e8c869'], []], blossom: ['#ffe9f2', '#fbb9d4'], blossomRings: 1, blossomPer: 27, blossomN: 1, blossomUp: 1, blossomR: 0.2, blossomHead: { petals: 6, rings: 2, shape: 'oval', w: 0.74, open: 0.6, droop: -0.5, cup: 0.22, eyeR: 0.13, eye: '#e58fae' }, bud: [['#dfe0cf', '#cfd6bd', '#e8d3d8'], 11, 0.13] }, s),
  olive: (s) => tree({ id: 'olive', ever: 1, trunk: 0.13, bark: '#9b8a78', fork: 0.52, blobs: [[0.02, 1.36, 0, 0.36], [-0.4, 1.12, 0.06, 0.34], [0.42, 1.16, 0.02, 0.35], [0.04, 0.98, 0.34, 0.33], [-0.08, 1.12, -0.32, 0.3]], leaf: { shape: 'lance', w: 0.27, size: 0.165, n: 150 }, col: [['#a3b98f', '#b8caa5', '#8ea87c', '#c5d3b6']], blossom: ['#fbf7e2', '#ffffff'], blossomIn: [0, 1], blossomNs: [0.24, 0.12], blossomR: 0.04, fruit: [0, ['#a8bf5a', 0.038, 13], ['#7a5a8c', 0.04, 15], ['#6d5286', 0.04, 12]] }, s),
  blackthorn: (s) => { const o = { id: 'blackthorn', size: [0.5, 0.5], leaf: { shape: 'oval', w: 0.5, size: 0.14, n: 260 } }; return s === 'winter' ? canes({ id: 'bt', size: [0.5, 0.62], canes: 17, snow: 0.7, cane: '#8a7078', hip: '#5f74b8', hipR: 0.043, thorns: 1 }) : dome({ ...o, col: [['#a9c97a', '#bcd78f', '#98ba6a'], ['#5f9857', '#72a866', '#50864b'], ['#d5a24a', '#a9a04c', '#c9803f', '#e2bb5f']], fruit: [0, ['#8fa6c9', 0.036, 16, 2], ['#5468b0', 0.045, 32, 3]], flowers: [{ n: 105, r: 0.068, petals: 5, w: 0.95, colors: ['#ffffff'], eye: '#f0c878', eyeR: 0.26, open: 0.4 }] }, s) },
  thornbush: (s) => (s === 'winter' ? canes({ id: 'tb', size: [0.5, 0.48], canes: 16, snow: 0.72, cane: '#a87c5c', hip: '#e2503a', hipR: 0.036, thorns: 1, keep: ['#8fae58', '#c98a48'] }) : dome({ id: 'thornbush', size: [0.5, 0.41], col: [['#7fb356', '#94c169', '#6fa44b'], ['#5b9750', '#6fa85e', '#4d8646'], ['#8f9f4b', '#c98a42', '#b9a44e']], leaf: { shape: 'lance', w: 0.44, size: 0.15, n: 250 }, flowers: [{ n: 48, r: 0.058, petals: 5, w: 0.95, colors: ['#ffffff'], eye: '#e9d27c', eyeR: 0.28, open: 0.35 }], fruit: [0, ['#e88a3c', 0.034, 22, 4], ['#de4436', 0.038, 34, 5]] }, s)),
  juniper: (s) => plumes({ id: 'juniper', col: ['#6fa595', '#82b5a4', '#5e9484', '#94c2b2'], tip: '#b9d8c6', berry: '#6f86c4' }, s),
  sage: (s) => clump({ id: 'sage', ever: 1, R: 0.44, col: [['#a9bf9c', '#bccdaf', '#98b08c'], ['#9db592', '#b1c5a4', '#8ca683'], ['#a5b896', '#b7c4a2', '#c0b98f'], ['#94b096', '#a9c0a8']], base: { shape: 'oval', w: 0.36, size: 0.28, n: 62, up: 1.05, droop: 0.7, thick: 0.12 }, flower: [{ type: 'spike', n: 8, h: 0.5, len: 0.36, m: 9, r: 0.045, colors: ['#b9cf9a', '#c9b8e0'], stemC: '#93ad78' }, { type: 'spike', n: 20, h: 0.64, len: 0.46, m: 13, r: 0.066, colors: ['#8c7fdc', '#a497ea', '#7a6fd0'], stemC: '#8fa57c' }, { type: 'spike', n: 7, h: 0.52, len: 0.4, m: 10, r: 0.05, colors: ['#b0a4cc', '#c2b2c8'], stemC: '#a9a486' }] }, s),
  'wild-rose': (s) => { const f = { petals: 5, w: 1.05, open: 0.22, cup: 0.25, colors: ['#f7a9c0'], eye: '#f3cc55', eyeR: 0.3 }; return s === 'winter' ? canes({ id: 'wr', size: [0.48, 0.38], canes: 12, snow: 0.72, cane: '#93905a', hip: '#e2503c', hipR: 0.042, keep: ['#9aa84a'] }) : dome({ id: 'wild-rose', size: [0.48, 0.3], col: [['#84b858', '#98c56a', '#74a84c'], G.leaf, ['#b9a44c', '#cf9148', '#93a04a']], leaf: { shape: 'oval', w: 0.62, size: 0.135, n: 210 }, flowers: [{ ...f, n: 15, r: 0.125 }, { ...f, n: 22, r: 0.13 }], fruit: [0, 0, ['#de4a34', 0.044, 24, 2]] }, s) },
  thistle: (s) => { const f = { type: 'thistle', leaves: 0 }; return clump({ id: 'thistle', R: 0.36, col: [['#93b58a', '#a7c59b', '#83a67b'], ['#86ab80', '#9abb91', '#769b71'], ['#a5ac78', '#93a578', '#bdb584'], ['#a9bda0', '#bccab4']], base: { shape: 'spiny', w: 0.5, size: 0.4, n: 20, up: 0.6, droop: 0.8 }, flower: [{ ...f, n: 5, h: 0.42, r: 0.075, bulb: '#9cc08c', colors: ['#c3a6e2'], tuft: 0.35 }, { ...f, n: 9, h: 0.72, r: 0.1, bulb: '#8db280', colors: ['#b06fd0', '#c98be0', '#9d5ec4'], tuft: 1 }, { ...f, n: 8, h: 0.68, r: 0.098, bulb: '#a5a97c', colors: ['#c49ad8', '#efe6dc', '#f7f1e8'], tuft: 1.1 }, { ...f, n: 6, h: 0.6, r: 0.085, bulb: '#cbb88e', colors: ['#efe4d2', '#e6d6bd'], tuft: 0.7, stemC: '#bba77c' }] }, s) },
  violets: (s) => { const f = { type: 'violet', stemC: '#7fae5c' }; return clump({ id: 'violets', R: 0.42, col: [['#5f9f55', '#74b064', '#52904a'], ['#5b9a52', '#6fab60', '#4e8a47'], ['#7fa34f', '#9aae56', '#6b9a4c'], ['#5f9560', '#76a874']], base: { shape: 'heart', w: 0.92, size: 0.21, n: 38, up: 0.75, gather: 0.85, cup: 0.22 }, flower: [{ ...f, n: 19, h: 0.31, r: 0.088, colors: ['#7f5fd0', '#9777e0', '#6d4ec0'] }, 0, { ...f, n: 11, h: 0.3, r: 0.084, colors: ['#8a6ad6', '#a98be6'] }] }, s) },
  fern: (s) => fern(s),
  hosta: (s) => clump({ id: 'hosta', R: 0.46, col: [['#93c069', '#a8cf7e'], ['#74ab66', '#8abd78', '#a9d28c'], ['#dcb857', '#c9a94e', '#e6cb74'], ['#86a97a', '#9dbb90']], base: { shape: 'heart', w: 0.74, size: 0.36, n: 24, up: 0.62, gather: 0.35, cup: 0.25 }, flower: [0, { type: 'nod', k: 5, n: 4, h: 0.72, r: 0.085, colors: ['#d9c8ef', '#c5b1e6'] }] }, s),
  moss: (s) => moss(s),
  toadstools: (s) => clump({ id: 'toadstools', R: 0.34, ever: 1, col: [G.leaf, G.leaf, ['#a5a04c', '#8f9b4c'], ['#86a97a']], base: { shape: 'blade', w: 0.2, size: 0.16, n: 26, up: 1 }, flower: [0, 1, 2, 3].map(() => ({ type: 'cap', n: 6, h: 0.3, r: 0.15, colors: ['#dc4a3c'], stem: 0.04, stemC: '#f6ead8', spread: 0.95 })) }, s),
}
/** a juniper: a sheaf of soft blue-green plumes, the middle one tallest */
function plumes(o, season) {
  const P = new Plant(), r = rng(o.id), w = season === 'winter', g = leaf('blade', 0.26, { droop: 0.25, thick: 0.13 })
  const arms = [[0, 0, 0.86], ...[...Array(6)].map((_, i) => [Math.cos(i * 1.047 + 0.4) * 0.3, Math.sin(i * 1.047 + 0.4) * 0.27, 0.6 + (i % 2) * 0.1])]
  for (const [x, z, h] of arms) {
    const from = V(x * 0.3, 0, z * 0.3), to = V(x * 1.35, h, z * 1.35), ax = to.clone().sub(from)
    P.ball(from.clone().addScaledVector(ax, 0.42), 1, mix(o.col[0], '#2b4a44', 0.42), [0.13, h * 0.42, 0.13], lump('jun', 6, 0.08))
    const n = Math.round(150 * h)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, a = i * 2.39996, R = 0.17 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.7 + 0.01
      const q = from.clone().addScaledVector(ax, t).add(V(Math.cos(a) * R, 0, Math.sin(a) * R))
      P.leafAt(g, q, V(Math.cos(a) * 0.75, 0.95, Math.sin(a) * 0.75).addScaledVector(ax, 0.3), 0.15 * (0.8 + r() * 0.4), t > 0.8 && r() < 0.6 ? o.tip : vary(o.col, r))
      if (w && t > 0.5 && r() < 0.15) snowOn(P, q.clone().add(V(Math.cos(a) * 0.05, 0.07, Math.sin(a) * 0.05)), 0.055 + r() * 0.02, [1.3, 0.6, 1.3])
      if (i % 9 === 4 && t > 0.15 && t < 0.86 && season !== 'spring') for (let k = 0; k < 2; k++) P.ball(q.clone().add(V(Math.cos(a) * 0.075 + (r() - 0.5) * 0.07, 0.03 + (r() - 0.5) * 0.06, Math.sin(a) * 0.075)), 0.031, jit(o.berry, r, 0.01, 0.05))
    }
    if (w) snowOn(P, to.clone().add(V(0, 0.02, 0)), 0.075, [1, 0.9, 1])
  }
  if (w) snowOn(P, V(0, 0, 0.02), 0.5, [1, 0.13, 1])
  return P.build()
}
function moss(s) {
  const P = new Plant(), r = rng('moss'), c = s === 'winter' ? ['#7ba364', '#8bb272'] : ['#7fae52', '#92bf62', '#6d9d49'], g = leaf('lance', 0.5, { droop: 0.6 })
  for (const [x, z, R] of [[-0.18, 0, 0.26], [0.16, -0.06, 0.29], [0.05, 0.2, 0.22], [0.36, 0.16, 0.15]]) {
    P.ball(V(x, 0.02, z), R, c[0], [1, 0.72, 1], lump('mo' + x, 6, 0.05))
    for (const d of spread(Math.round(3900 * R * R), 0)) P.leafAt(g, V(x + d.x * R, 0.02 + d.y * R * 0.72, z + d.z * R), d.clone().add(V(r() - 0.5, r() * 0.4, r() - 0.5)), 0.055, vary(c, r))
    if (s === 'spring' || s === 'winter') for (const d of spread(9, 0.35)) { const q = V(x + d.x * R, 0.02 + d.y * R * 0.72, z + d.z * R), e = q.clone().addScaledVector(d, 0.1); P.tube([q, e], 0.005, 0.005, '#c98a5a', 2, 4); P.ball(e, 0.014, '#c9603f') }
    if (s === 'winter') snowOn(P, V(x - 0.03, R * 0.66, z - 0.04), R * 0.55, [1, 0.32, 1])
  }
  return P.build()
}
function fern(s) {
  const w = s === 'winter', P = new Plant(), r = rng('fern'), c = { spring: ['#8fc45c', '#a3d06e'], summer: ['#5da358', '#6fb165', '#4e9350'], autumn: ['#d29a45', '#c2843c', '#dfb35a'], winter: ['#6f9f74', '#82ae84'] }[s], g = leaf('lance', 0.42, { droop: 0.4 }), n = 15
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, q = Math.sqrt((i + 1) / n), L = 0.62 + 0.18 * r(), H = 0.62 * (1.25 - q * 0.75)
    const cu = P.tube([V(0, 0, 0), V(Math.cos(a) * L * 0.4 * q, H * 0.9, Math.sin(a) * L * 0.4 * q), V(Math.cos(a) * L * 0.95 * q, H * 0.72, Math.sin(a) * L * 0.95 * q)], 0.014, 0.006, c[0], 10, 5)
    for (let k = 2; k <= 13; k++) {
      const t = k / 13.5, p = cu.getPointAt(t), tg = cu.getTangentAt(t), sd = tg.clone().cross(V(0, 1, 0)).normalize(), z = 0.22 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.16))
      for (const e of [-1, 1]) P.leafAt(g, p, sd.clone().multiplyScalar(e).addScaledVector(tg, 0.5).add(V(0, 0.1, 0)), z, vary(c, r))
    }
    if (w) snowOn(P, cu.getPointAt(0.62).add(V(0, 0.03, 0)), 0.07, [1.5, 0.5, 1.5])
  }
  if (w) snowOn(P, V(0, 0, 0), 0.34, [1, 0.2, 1])
  return P.build()
}
export const sprout = (s) => {
  const P = new Plant(), g = leaf('oval', 0.6, { droop: 0.7 })
  P.ball(V(0, 0, 0), 0.24, s === 'winter' ? SNOW : '#8a6547', [1, 0.28, 1], lump('soil', 7, 0.1))
  P.tube([V(0, 0, 0), V(0.01, 0.17, 0), V(0, 0.27, 0)], 0.022, 0.017, '#93bd5c', 5, 7)
  for (const [a, h, L] of [[0.4, 0.25, 0.25], [3.5, 0.27, 0.25], [2, 0.29, 0.15], [5.2, 0.29, 0.14]]) P.leafAt(g, V(0, h, 0), V(Math.cos(a), 0.55, Math.sin(a)), L, '#a4cf62')
  return P.build()
}
/** the shared tuft of white and pink flowers: at the foot of a re-read, and of the plant she watered today */
export const tuft = (s) => clump({ id: 'tuft', R: 0.3, ever: 1, col: [G.fresh, G.leaf, G.leaf, ['#8fb584']], base: { shape: 'oval', w: 0.45, size: 0.15, n: 22, up: 0.6 }, flower: [0, 1, 2, 3].map(() => ({ n: 9, h: 0.2, r: 0.085, petals: 6, w: 0.8, open: 0.25, colors: ['#ffffff'], eye: '#f3c552', eyeR: 0.3, face: 0.8, snow: false, mixed: ['#ffffff', '#f9b9cc', '#fbd9e4'] })) }, s)
export const moonflower = (s) => clump({ id: 'moon', R: 0.3, ever: 1, col: [G.deep], base: { shape: 'heart', w: 0.7, size: 0.16, n: 16, up: 0.5 }, flower: [0, 1, 2, 3].map(() => ({ n: 5, h: 0.24, r: 0.125, petals: 6, w: 0.9, open: 0.3, colors: ['#dfe6ff'], eye: '#fff6c9', eyeR: 0.24, face: 0.8, snow: false })) }, s)

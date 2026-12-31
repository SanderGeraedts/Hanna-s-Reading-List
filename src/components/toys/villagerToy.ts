import * as T from 'three'
import { coloursOf } from '#/lib/toys/villagerColours'
import { G, V, felt, kit, mix, satin } from './toyKit'
import type { Detail, Kit, V3 } from './toyKit'

/**
 * A villager as a round toy (T-0277, approved by Hanna on 31 December 2026): one soft body, ten
 * animals; ears, tail and marks are the only difference. About 1 high, on the floor, facing +z. In a
 * knitted coat it is a customer of the bookshop. Its moving pieces are groups named `part:…`.
 * After a change: `pnpm run render:toys`.
 */
export interface VillagerPose {
  /** one paw up (its right one, on the left as she sees it) */
  wave?: boolean
  /** on its feet, as someone who walks or waits */
  stand?: boolean
  /** a knitted coat in this colour */
  coat?: string
  /** a book in both paws, in this colour */
  hold?: string
  /** -1 to 1: how far a leg is forward */
  step?: number
  /** both kinds of arms: hanging, and round the book (a customer who still has to buy one) */
  bothArms?: boolean
}

const PINK = '#f0afbf'
const NOSE = '#4a3b42'
const EAR: [number, number][] = [[0.001, 1], [0.13, 0.965], [0.27, 0.8], [0.46, 0.45], [0.58, 0.1], [0.5, -0.12], [0.001, -0.2]]
const SPIKE: [number, number][] = [[0.001, 1.5], [0.2, 1.42], [0.55, 0.6], [0.95, -0.5], [0.8, -1.2]]
/** where a head's surface is, at (x, y) from its middle */
const onHead = (R: V3, x: number, y: number) => R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2))
export const NECK: V3 = [0, 0.52, 0]
export const SHOULDER: V3 = [0.2, 0.41, 0.05]

export function villager(animal: string, round = 0, detail: Detail = 'still', { wave = false, stand = false, coat, hold, step = 0, bothArms = false }: VillagerPose = {}): T.Group {
  const k = kit(detail)
  const { add, ball, caps, tube, eyes, smile, part, turned } = k
  const { main, belly: light, dark } = coloursOf(animal, round)
  const is = (...a: string[]) => a.includes(animal)
  const seal = is('seal')
  const owl = is('owl')
  const root = G()
  const g = G([0, stand ? 0.06 : 0, 0])
  root.add(g)

  // the body: a soft pear with a paler tummy
  ball(g, coat ?? main, [0, 0.3, 0], [0.262, 0.29, 0.232], undefined, !coat)
  if (!coat) ball(g, light, [0, 0.275, 0.115], [0.172, 0.2, 0.135], undefined, true)

  // the feet
  const shoe = owl ? '#e3a65a' : dark
  if (seal) for (const s of [-1, 1]) ball(g, dark, [s * 0.18, 0.035, 0.14], [0.13, 0.04, 0.09], [0, -s * 0.7, 0])
  else
    for (const s of [-1, 1]) {
      if (stand) {
        const f = s * step
        const foot = part(g, s < 0 ? 'footR' : 'footL')
        caps(foot, shoe, [s * 0.105, 0.03 + Math.max(0, f) * 0.05, f * 0.1], 0.062, 0.08)
        ball(foot, shoe, [s * 0.108, -0.015 + Math.max(0, f) * 0.05, 0.05 + f * 0.13], [0.088, 0.052, 0.12])
      } else ball(g, owl || is('fox', 'badger', 'squirrel', 'bear', 'mouse', 'hedgehog') ? shoe : main, [s * 0.145, 0.058, 0.17], owl ? [0.075, 0.045, 0.1] : [0.095, 0.062, 0.13], [0, s * 0.18, 0])
    }

  // the tail
  if (is('fox', 'squirrel', 'cat', 'mouse')) {
    const tail = part(g, 'tail', [0.07, 0.1, -0.18])
    if (is('fox')) {
      tube(tail, main, [[0.08, 0.1, -0.18], [0.26, 0.08, -0.16], [0.36, 0.2, -0.08], [0.34, 0.36, -0.06]], (t) => 0.045 + 0.07 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.1)))
      ball(tail, light, [0.338, 0.385, -0.06], [0.076, 0.1, 0.076], [0, 0, 0.12])
    }
    if (is('squirrel')) tube(tail, dark, [[0.06, 0.1, -0.2], [0.24, 0.1, -0.23], [0.33, 0.32, -0.2], [0.3, 0.56, -0.17], [0.42, 0.68, -0.15], [0.46, 0.58, -0.15]], (t) => 0.055 + 0.075 * Math.sin(Math.PI * (0.12 + 0.76 * t)))
    if (is('cat')) {
      tube(tail, main, [[0.08, 0.1, -0.18], [0.27, 0.06, -0.12], [0.36, 0.17, -0.02], [0.34, 0.33, 0], [0.4, 0.42, 0]], 0.04)
      ball(tail, dark, [0.4, 0.425, 0], 0.046)
    }
    if (is('mouse')) tube(tail, PINK, [[0.08, 0.06, -0.18], [0.3, 0.05, -0.14], [0.38, 0.16, -0.04], [0.34, 0.28, 0], [0.43, 0.36, 0.02]], (t) => 0.026 - t * 0.012)
  }
  if (is('rabbit')) ball(g, light, [0, 0.14, -0.24], 0.085)
  if (is('badger')) ball(g, light, [0.2, 0.1, -0.2], [0.07, 0.06, 0.12], [0, 0.7, 0])
  if (is('hedgehog')) spikes(k, g, dark, [0, 0.3, -0.03], [0.275, 0.3, 0.245], 0.062, 62, (n) => n.z < 0.12 && n.y > -0.75)

  // the arms: one may wave, both may hold a book
  const sleeve = coat ? mix(coat, '#ffffff', 0.05) : owl ? dark : main
  const paw = is('badger', 'fox') ? dark : main
  if (hold) {
    const arms = part(g, 'hold', NECK)
    for (const s of [-1, 1]) {
      caps(arms, sleeve, [s * 0.19, 0.36, 0.17], 0.054, 0.12, [-1.15, 0, -s * 0.55])
      ball(arms, paw, [s * 0.115, 0.32, 0.27], 0.056)
    }
    book(k, arms, hold, [0, 0.33, 0.3], [-0.35, 0, 0])
  }
  if (!hold || bothArms)
    for (const s of [-1, 1]) {
      const up = wave && s < 0
      const arm = part(g, up ? 'wave' : s < 0 ? 'armR' : 'armL', up ? [-0.23, 0.42, 0.05] : [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]])
      if (owl && !coat) {
        if (up) ball(arm, dark, [-0.32, 0.47, 0.03], [0.075, 0.18, 0.1], [0, 0, 1.15])
        else ball(arm, dark, [s * 0.25, 0.3, 0.02], [0.07, 0.19, 0.13], [0, 0, s * 0.2])
      } else if (up) {
        caps(arm, sleeve, [-0.285, 0.47, 0.06], 0.056, 0.13, [0, 0, 0.85])
        ball(arm, paw, [-0.36, 0.55, 0.07], 0.068)
        if (!seal) ball(arm, light, [-0.365, 0.553, 0.118], [0.034, 0.034, 0.024])
      } else if (seal) ball(arm, main, [s * 0.27, 0.27, 0.08], [0.05, 0.15, 0.085], [-0.3, 0, s * 0.5])
      else {
        caps(arm, sleeve, [s * 0.225, 0.345, 0.1], 0.054, 0.12, [-0.55, 0, s * 0.38])
        ball(arm, paw, [s * 0.232, 0.255, 0.155], 0.062)
      }
    }
  if (coat) for (const y of [0.4, 0.29, 0.18]) ball(g, satin('#f6ecd8'), [0, y, 0.232 - Math.abs(y - 0.3) * 0.16], [0.017, 0.017, 0.01])

  // the head: about as big as the body
  const h = G([0, 0.7, 0.02])
  part(g, 'head', NECK).add(h)
  const R: V3 = owl ? [0.292, 0.252, 0.236] : seal ? [0.272, 0.248, 0.24] : [0.282, 0.24, 0.236]
  const face = is('hedgehog') ? light : main
  ball(h, face, [0, 0, 0], R)
  const at = (x: number, y: number, up = 0): V3 => [x, y, onHead(R, x, y) + up]
  for (const s of [-1, 1]) {
    if (is('cat', 'fox', 'squirrel')) {
      const e = G([s * 0.158, 0.15, -0.01], [0.05, 0, -s * 0.3], is('fox') ? 1.12 : is('squirrel') ? 0.82 : 1)
      h.add(e)
      add(e, turned(EAR, 40), felt(main), [0, 0, 0], [0.185, 0.215, 0.085])
      add(e, turned(EAR, 40), felt(is('cat') ? PINK : is('fox') ? dark : light), [0, 0.02, 0.034], [0.118, 0.145, 0.05])
      if (is('squirrel')) ball(e, dark, [0, 0.21, 0], [0.024, 0.055, 0.02])
    }
    if (is('mouse')) {
      ball(h, main, [s * 0.215, 0.185, -0.03], [0.128, 0.128, 0.052], [0, -s * 0.18, 0])
      ball(h, PINK, [s * 0.214, 0.182, 0.008], [0.083, 0.083, 0.028], [0, -s * 0.18, 0])
    }
    if (is('bear')) {
      ball(h, main, [s * 0.195, 0.185, -0.02], [0.088, 0.088, 0.06])
      ball(h, light, [s * 0.194, 0.182, 0.024], [0.052, 0.052, 0.026])
    }
    if (is('badger')) {
      ball(h, dark, [s * 0.19, 0.18, -0.02], [0.07, 0.07, 0.05])
      ball(h, light, [s * 0.19, 0.178, 0.016], [0.038, 0.038, 0.022])
    }
    if (is('hedgehog')) {
      ball(h, face, [s * 0.225, 0.12, 0.06], [0.06, 0.06, 0.036], [0, s * 0.5, 0])
      ball(h, PINK, [s * 0.232, 0.118, 0.088], [0.035, 0.035, 0.018], [0, s * 0.5, 0])
    }
    if (is('rabbit')) {
      const e = G([s * 0.105, 0.2, -0.02], [-0.06, 0, -s * 0.16])
      h.add(e)
      ball(e, main, [0, 0.16, 0], [0.072, 0.2, 0.05])
      ball(e, PINK, [0, 0.155, 0.03], [0.038, 0.145, 0.028])
    }
    if (owl) add(h, turned(EAR, 40), felt(dark), [s * 0.165, 0.15, 0.03], [0.16, 0.15, 0.11], [0, 0, -s * 0.42])
  }
  if (is('hedgehog')) spikes(k, h, dark, [0, 0.02, -0.03], [0.286, 0.25, 0.236], 0.06, 70, (n) => n.z < 0.32 - Math.max(0, 0.5 - n.y) * 0.75 && n.y > -0.55)

  // the marks and the muzzle
  if (is('badger')) {
    for (const s of [-1, 1]) stripe(k, h, R, dark, [[s * 0.1, 0.19], [s * 0.125, 0.08], [s * 0.125, -0.03], [s * 0.095, -0.1]], 0.055)
    ball(h, light, [0, 0.03, 0.045], [0.075, 0.225, 0.205])
  }
  for (const s of [-1, 1]) {
    if (is('fox')) ball(h, light, at(s * 0.13, -0.085, -0.075), [0.12, 0.088, 0.1], [0, s * 0.5, 0])
    if (owl) ball(h, light, at(s * 0.105, 0.012, -0.034), [0.115, 0.118, 0.05], [0, s * 0.42, 0])
    if (is('squirrel')) ball(h, light, at(s * 0.1, -0.09, -0.05), [0.088, 0.066, 0.07], [0, s * 0.4, 0])
  }
  if (is('cat')) for (const x of [0, -0.06, 0.06]) stripe(k, h, R, dark, [[x, 0.215], [x * 1.15, x ? 0.165 : 0.15]], 0.016)
  const snout = ({ mouse: 0.09, bear: 0.105, fox: 0.085, badger: 0.09, hedgehog: 0.088, squirrel: 0.06 } as Record<string, number>)[animal] ?? 0
  const zf = at(0, -0.065)[2]
  let nz = zf + 0.015
  if (snout) {
    const long = is('hedgehog', 'fox', 'badger') ? 1.15 : 0.8
    ball(h, is('mouse') ? main : light, [0, -0.065, zf - 0.02], [snout * 1.12, snout * 0.82, snout * long])
    nz = zf - 0.02 + snout * long
  } else if (!owl) {
    for (const s of [-1, 1]) ball(h, light, at(s * 0.045, -0.078, -0.03), [0.062, 0.05, 0.05], [0, s * 0.3, 0])
    nz = zf + 0.02
  }
  if (owl) add(h, turned(EAR, 40), satin('#eeae58'), [0, -0.012, zf + 0.012], [0.06, 0.08, 0.06], [Math.PI - 0.25, 0, 0])
  else {
    ball(h, satin(is('mouse', 'rabbit', 'cat') ? '#e08aa2' : NOSE), [0, -0.034 + (snout ? 0.012 : 0), nz], snout ? [0.036, 0.027, 0.024] : [0.028, 0.02, 0.018])
    smile(h, snout ? -0.075 : -0.068, nz - (snout ? 0.004 : 0), 0.07)
    if (is('mouse', 'seal', 'rabbit', 'cat'))
      for (const s of [-1, 1]) for (const n of [0, 1]) tube(h, dark, [at(s * 0.115, -0.07 - n * 0.028, 0.014), at(s * 0.17, -0.066 - n * 0.042, 0.022), at(s * 0.222, -0.05 - n * 0.055, 0.05)], 0.0042, { seg: 10, sides: 5, ends: false })
  }
  const ey = owl ? 0.02 : 0.03
  const ex = owl ? 0.1 : 0.122
  eyes(part(h, 'eyes', [0, ey, 0]), ex, ey, at(ex, ey)[2] - (owl ? -0.006 : 0.012), owl ? 0.05 : 0.044)
  if (!is('badger', 'owl')) for (const s of [-1, 1]) ball(h, mix(face, '#f09aae', 0.5), at(s * 0.185, -0.055, -0.012), [0.036, 0.026, 0.014], [0, s * 0.75, 0])
  return root
}

/** a stripe lying on the head */
function stripe(k: Kit, h: T.Object3D, R: V3, c: string, pts: [number, number][], r: number) {
  const mid = pts.map(([x, y]): V3 => {
    const z = onHead(R, x, y)
    const n = V(x / R[0] ** 2, y / R[1] ** 2, z / R[2] ** 2)
      .normalize()
      .multiplyScalar(-r * 0.62)
    return [x + n.x, y + n.y, z + n.z]
  })
  k.tube(h, c, mid, (t) => r * (0.55 + 0.45 * Math.sin(Math.PI * t)), { seg: 30 })
}

/** soft fat felt tufts, swept back, like the hedgehog of the creatures */
function spikes(k: Kit, g: T.Object3D, c: string, at: V3, R: V3, r: number, n: number, where: (d: T.Vector3) => boolean) {
  k.ball(g, c, [at[0], at[1], at[2] - 0.02], [R[0] * 0.98, R[1] * 0.98, R[2] * 0.98])
  const up = V(0, 1, 0)
  const tuft = k.still ? k.turned(SPIKE, 14) : k.high ? HIGH_TUFT : LOW_TUFT
  for (let i = 0; i < n * 2; i++) {
    const y = 1 - ((i + 0.5) / (n * 2)) * 2
    const a = i * 2.39996
    const q = Math.sqrt(1 - y * y)
    const d = V(Math.cos(a) * q, y, Math.sin(a) * q)
    if (!where(d)) continue
    const dir = d.clone().add(V(0, 0.1, -0.6)).normalize()
    const p = V(at[0] + d.x * R[0], at[1] + d.y * R[1], at[2] + d.z * R[2])
    const m = k.add(g, tuft, felt(i % 3 ? c : mix(c, '#ffffff', 0.16)), p.addScaledVector(dir, 0.028).toArray(), [r, r * 0.95, r])
    m.quaternion.setFromUnitVectors(up, dir)
  }
}
const tuft = (sides: number, rows: [number, number][]) => new T.LatheGeometry(rows.map((p) => new T.Vector2(...p)).reverse(), sides)
const HIGH_TUFT = tuft(5, [[0.001, 1.5], [0.62, 0.35], [0.9, -1.6]])
const LOW_TUFT = tuft(4, [[0.001, 1.6], [1.0, -1.6]])

function book(k: Kit, g: T.Object3D, c: string, p: V3, r: V3) {
  const b = G(p, r)
  g.add(b)
  if (k.still) {
    // the pictures of who reads aloud take their cover's colour from her book (T-0295)
    k.add(b, k.block(0.2), satin(c), [0, 0, 0], [0.095, 0.125, 0.026]).name = 'cover'
    k.add(b, k.block(0.2), felt('#f7eedc'), [0.008, 0, 0], [0.09, 0.115, 0.018])
    k.add(b, k.block(0.3), satin('#f3d9a0'), [0, 0.03, 0.025], [0.05, 0.012, 0.004])
  } else {
    k.add(b, BOX, satin(c), [0, 0, 0], [0.09, 0.12, 0.024])
    k.add(b, BOX, satin('#f3d9a0'), [0, 0.03, 0.025], [0.048, 0.011, 0.004])
  }
}
const BOX = new T.BoxGeometry(2, 2, 2)

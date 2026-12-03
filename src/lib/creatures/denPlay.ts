import { mixedHash } from './hash'
import { bestBuddies, traitOf } from './personality'
import type { PetLike } from './personality'

/**
 * Her creatures play together in the den (Hanna, grilled 29 November 2026, built 3 December):
 * now and then two of them chase each other, share the cushion, nap in a pile or wave at each
 * other. Best buddies do it more often, and together; their personalities colour what they do
 * (a sleepy one naps more, a playful one chases). Only on a computer, where her other pets walk
 * the den (a phone shows one pet on its cushion), and never with reduce motion.
 *
 * Worked out from the day, the pets and a slot of den time (`PLAY_SLOT` seconds each), so it
 * needs nothing saved and every device plays the same games on the same day. A moment only
 * moves the pets that are already drawn: no new models, so the den's budget stays as it is.
 */

export type PlayKind = 'chase' | 'cushion' | 'pile' | 'wave'
export const PLAY_KINDS: readonly PlayKind[] = ['chase', 'cushion', 'pile', 'wave']

export interface PlayMoment {
  kind: PlayKind
  /** the two pets that play (by id); `a` is the chaser, the one on the left */
  a: string
  b: string
  /** best buddies playing together */
  buddies: boolean
  /** seconds into its slot the moment starts and ends */
  from: number
  to: number
  /** where it happens on the den's floor */
  x: number
  z: number
}

/** Seconds of den time per slot: at most one moment each. */
export const PLAY_SLOT = 24
/** How long each kind of play lasts, in seconds. */
export const PLAY_SECS: Record<PlayKind, number> = { chase: 9, cushion: 13, pile: 15, wave: 5 }
/** The share of slots with a moment: most for best buddies. */
export const PLAY_CHANCE = 0.4
export const BUDDY_CHANCE = 0.7
/** A pet with a best buddy picks that buddy to play with this often. */
export const BUDDY_PICK = 0.75

/** How much each personality likes each game (added to an even 1 for every game). */
const LIKES: Record<string, Partial<Record<PlayKind, number>>> = {
  playful: { chase: 3 },
  brave: { chase: 1.5 },
  sleepy: { pile: 3 },
  gentle: { cushion: 1.5, pile: 1 },
  cheeky: { cushion: 2, chase: 1 },
  shy: { wave: 2 },
  curious: { wave: 1, chase: 1 },
}

/** The weight of every game for two pets, from both their personalities. */
export function playWeights(a: Pick<PetLike, 'id'>, b: Pick<PetLike, 'id'>): Record<PlayKind, number> {
  const out = { chase: 1, cushion: 1, pile: 1, wave: 1 }
  for (const p of [a, b]) for (const [k, w] of Object.entries(LIKES[traitOf(p).id] ?? {})) out[k as PlayKind] += w
  return out
}

const unit = (key: string) => (mixedHash(key) % 100_003) / 100_003

/**
 * Where on the den's floor each game is played (den units, the cushion at 0, 0): the chase and the
 * wave on the rug right of the cushion, between it and the bowl; the nap left of the cushion, in
 * front of the toy's spot; sharing on the cushion itself. All of it inside the current pet's own
 * range (z ≤ 0.3), so the big pet on the cushion stays in view when it joins in.
 */
export const PLAY_PLACE: Record<PlayKind, { x: number; z: number }> = {
  chase: { x: 0.6, z: 0.1 },
  wave: { x: 0.55, z: 0.15 },
  pile: { x: -0.62, z: 0.02 },
  cushion: { x: 0, z: 0 },
}

/**
 * The moment of play in a slot of den time, or null when nobody plays then (and always with
 * fewer than two pets). The pets are the ones that can play right now (in the den, not busy).
 */
export function playAt(pets: readonly PetLike[], today: string, slot: number): PlayMoment | null {
  if (pets.length < 2) return null
  const sorted = [...pets].sort((x, y) => x.id.localeCompare(y.id))
  const key = `den-play:${today}:${slot}`
  const a = sorted[mixedHash(`${key}|a`) % sorted.length]
  const buddyId = bestBuddies(pets, today).get(a.id)
  const buddy = buddyId ? sorted.find((p) => p.id === buddyId) : undefined
  let b: PetLike
  if (buddy && unit(`${key}|buddy`) < BUDDY_PICK) b = buddy
  else {
    const others = sorted.filter((p) => p.id !== a.id)
    b = others[mixedHash(`${key}|b`) % others.length]
  }
  const buddies = !!buddy && b.id === buddy.id
  // a playful pet asks for a game a little more often
  const playful = [a, b].some((p) => traitOf(p).id === 'playful') ? 0.1 : 0
  if (unit(`${key}|play`) >= (buddies ? BUDDY_CHANCE : PLAY_CHANCE) + playful) return null
  const weights = playWeights(a, b)
  const total = PLAY_KINDS.reduce((n, k) => n + weights[k], 0)
  let r = unit(`${key}|kind`) * total
  let kind: PlayKind = 'wave'
  for (const k of PLAY_KINDS) {
    if (r < weights[k]) {
      kind = k
      break
    }
    r -= weights[k]
  }
  const from = 2 + Math.floor(unit(`${key}|from`) * (PLAY_SLOT - PLAY_SECS[kind] - 3))
  return { kind, a: a.id, b: b.id, buddies, from, to: from + PLAY_SECS[kind], ...PLAY_PLACE[kind] }
}

export interface PlayPlace {
  x: number
  z: number
  /** which way it faces (0 = towards the camera) */
  turn: number
  /** what it does there: runs (chase), sits, sleeps, waves */
  pose: 'run' | 'sit' | 'sleep' | 'wave'
}

/** How fast the chase goes round, in radians a second, and how far the chaser is behind. */
export const CHASE_SPEED = 1.5
const CHASE_GAP = 1.05

/**
 * Where a pet in a moment wants to be `t` seconds into it, and what it does there. The den walks
 * it there at its running pace, so a game starts with both pets trotting over.
 */
export function playPlace(m: PlayMoment, petId: string, t: number): PlayPlace {
  const first = petId === m.a
  const side = first ? -1 : 1
  if (m.kind === 'chase') {
    const angle = t * CHASE_SPEED - (first ? CHASE_GAP : 0)
    const [rx, rz] = [0.28, 0.15]
    const x = m.x + Math.cos(angle) * rx
    const z = m.z + Math.sin(angle) * rz
    // facing along the loop: the way the point moves
    const turn = Math.atan2(-Math.sin(angle) * rx, Math.cos(angle) * rz)
    return { x, z, turn, pose: 'run' }
  }
  if (m.kind === 'cushion') return { x: m.x + side * 0.13, z: m.z + (first ? 0 : 0.05), turn: side * -0.35, pose: 'sit' }
  if (m.kind === 'pile') return { x: m.x + side * 0.09, z: m.z + (first ? 0 : 0.04), turn: side * -0.9, pose: 'sleep' }
  return { x: m.x + side * 0.24, z: m.z, turn: side * -1.2, pose: t > 1.2 && t < PLAY_SECS.wave - 0.5 ? 'wave' : 'sit' }
}

/** Is this pet playing at den time `t` (seconds), and what is the moment? */
export function playingAt(pets: readonly PetLike[], today: string, petId: string, t: number): { m: PlayMoment; k: number } | null {
  const slot = Math.floor(t / PLAY_SLOT)
  const m = playAt(pets, today, slot)
  if (!m || (m.a !== petId && m.b !== petId)) return null
  const k = t - slot * PLAY_SLOT
  return k >= m.from && k < m.to ? { m, k: k - m.from } : null
}

/** For a screen reader or a caption: "Pip and Bo are napping in a pile." */
export function playLine(m: PlayMoment, nameOf: (id: string) => string): string {
  const both = `${nameOf(m.a)} and ${nameOf(m.b)}`
  const what: Record<PlayKind, string> = {
    chase: 'are chasing each other',
    cushion: 'are sharing the cushion',
    pile: 'are napping in a pile',
    wave: 'are waving at each other',
  }
  return `${both} ${what[m.kind]}${m.buddies ? ', best buddies' : ''}.`
}

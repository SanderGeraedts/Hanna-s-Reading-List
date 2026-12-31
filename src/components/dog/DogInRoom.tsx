import { useEffect, useMemo, useRef, useState } from 'react'
import { wallFront } from '#/lib/roomWall'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { Book } from '#/lib/library'
import { pickReadNext, readNextChoices } from '#/lib/readNext'
import { TRICK_NAMES } from '#/lib/dog/friendship'
import { SCARF } from '#/lib/dog/routes'
import type { Trick } from '#/lib/dog/friendship'
import { buildDog } from './dogModel'
import type { DogFrame, DogPose, DogQuality } from './dogModel'
import { ENVELOPE_AT, TUB_FLOOR, buildBall, buildBasket, buildBiscuit, buildBowl, buildBrush, buildCarriedBook, buildToys, buildTub, onEnvelope } from './dogProps'
import { useDog } from './DogContext'
import type { DogPlay } from './DogContext'
import { PARTY_CHEER_EVENT, PARTY_ENDED } from '../creatures/useShelfPet'
import { LONG_PRESS_MS, pressKind } from './press'
import { liftFor, supportByPose } from './dogGround'
import type { Support } from './dogGround'
import { useHoliday } from '../StreakContext'
import { winsToCelebrate, wornKey } from '#/lib/dog/outfits'
import { BedtimeCorner } from '../BedtimeCorner'

const WINS_SEEN = 'hannas-reading-list:dog-darts-wins-seen'
/** By the oche she faces the room, turned a little towards the board on her right. */
export const OCHE_FACING = -0.45
/**
 * Where she sits on a darts day (3 December 2026): beside the oche mat (0.46 wide, its middle
 * 0.85 in front of the board's wall), on the side away from the case, level with its middle.
 */
export const ocheSpot = (boardX: number, wallZ: number): [number, number] => [boardX + 0.38, wallZ + 0.85]

/**
 * Her dog in the book room (T-0154 Design §1, §3): the basket where the armchair stood, at the
 * case's left (Hanna, 30 Nov; in front of the case's left foot on an upright phone), sleeping,
 * sitting up and wagging towards the books when pages are logged, bringing the next book after a
 * finish, tricks on a tap, petting on a stroke, and the care actions her panel asks for. Only
 * moves the objects the model already has (no objects are added while she moves); rendering
 * follows the scene's own pause when the page is hidden.
 */

/** The room's dog is grabbed: the shelf's own drag (pan, scroll, a book) waits meanwhile. */
export const dogGrab = { active: false }

type Act =
  | { kind: 'trick'; trick: Trick; at: number }
  | { kind: 'logged'; at: number }
  | { kind: 'book'; at: number }
  | { kind: 'arrive'; at: number }
  | { kind: 'look'; at: number }
  | { kind: 'perk'; at: number }
  | { kind: 'cheer'; big: boolean; at: number }
  | { kind: 'pet'; at: number; roll: boolean }
  | { kind: 'care'; action: 'wash' | 'brush' | 'biscuit' | 'fetch'; at: number }

/** how long after her look a second tap is a trick, in seconds */
const TRICK_AFTER = 4

type DistOmit<T> = T extends unknown ? Omit<T, 'at'> : never
type ActIn = DistOmit<Act>

/** how long each act lasts, in seconds */
export const DUR: Record<Act['kind'], number> = { trick: 2.4, logged: 4, book: 4.5, arrive: 4, look: 2, perk: 2.6, cheer: 3, pet: 2.2, care: 3.6 }

/** A trick as a pose (Design §5.4 names; Play dead is Hanna's choice, 29 Nov). */
function trickFrame(trick: Trick, k: number, t: number): DogFrame {
  const ease = Math.sin(Math.min(1, k * 3) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - k) * 3) * Math.PI * 0.5)
  switch (trick) {
    case 'sit':
      return { pose: 'stand', to: 'sit', mix: ease, wag: 0.6, t }
    case 'paw':
      return { pose: 'sit', to: 'paw', mix: ease, paw: 'paw', wag: 0.6, t }
    case 'highFive':
      return { pose: 'sit', to: 'paw', mix: ease, paw: 'highFive', wag: 0.7, t }
    case 'wave':
      return { pose: 'sit', to: 'paw', mix: ease, paw: 'wave', wag: 0.7, t }
    case 'rollOver':
      return k < 0.5 ? { pose: 'lie', to: 'belly', mix: Math.sin(k * 2 * Math.PI), t } : { pose: 'lie', to: 'belly', mix: Math.max(0, Math.sin(k * 2 * Math.PI)), wag: 0.5, t }
    case 'spin':
      return { pose: 'stand', to: 'spin', mix: ease, t, wag: 0.8 }
    case 'playDead':
      // flops onto her side, paws up, then pops back up wagging
      return k < 0.7 ? { pose: 'stand', to: 'playDead', mix: Math.min(1, k * 5), eyesClosed: 1, t } : { pose: 'playDead', to: 'stand', mix: Math.min(1, (k - 0.7) * 6), wag: 1, t }
    case 'peekaboo':
      return { pose: 'lie', to: 'peekaboo', mix: ease, t, wag: 0.4 }
    case 'dance':
      return { pose: 'stand', to: 'hind', mix: ease, t, wag: 0.9 }
    case 'headTilt':
      return { pose: 'sit', headTilt: Math.sin(k * Math.PI) * 0.9, earsUp: 0.6, wag: 0.4, t }
    case 'bow':
      return { pose: 'stand', to: 'bow', mix: ease, wag: 0.9, t }
  }
}

/** A tap: up into a sit, ears up, she looks at you with her head to one side, wags, and goes back to the books (T-0287). */
export function lookFrame(k: number, t: number, from: DogPose): DogFrame {
  const up = Math.min(1, k * 7, (1 - k) * 6)
  // one side first, then the other
  const side = Math.min(1, Math.max(0, (k - 0.5) * 8))
  return { pose: from, to: from === 'sit' ? undefined : 'sit', mix: up, earsUp: up, lookYaw: 0.1 * up, lookPitch: -0.13 * up, headTilt: (0.7 - 1.1 * side) * up, mouth: side > 0.5 && up > 0.6 ? 'open' : 'closed', wag: k > 0.4 ? up : 0, wagT: t, t }
}
/** the same with reduced motion: one still look */
const STILL_LOOK: DogFrame = { pose: 'sit', earsUp: 1, lookYaw: 0.1, lookPitch: -0.13, wag: 0, breathe: 0 }

function useReduced() {
  const r = useRef(false)
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!m) return
    const on = () => (r.current = m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}

/** A sprite with a few words on it (the trick's name in a lilac bubble). */
function bubbleTexture(text: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 96
  const g = c.getContext('2d')
  if (!g) return null
  g.fillStyle = '#c8b1ee'
  g.beginPath()
  g.roundRect(8, 8, 240, 64, 32)
  g.fill()
  g.beginPath()
  g.moveTo(118, 70)
  g.lineTo(128, 90)
  g.lineTo(138, 70)
  g.fill()
  g.fillStyle = '#2a1f33'
  g.font = '600 34px system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 128, 41)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function heartTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (!g) return null
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(32, 56)
  g.bezierCurveTo(4, 36, 4, 12, 20, 10)
  g.bezierCurveTo(28, 9, 32, 16, 32, 18)
  g.bezierCurveTo(32, 16, 36, 9, 44, 10)
  g.bezierCurveTo(60, 12, 60, 36, 32, 56)
  g.fill()
  return new THREE.CanvasTexture(c)
}

const HEART_COLOURS = ['#f4b6cf', '#c8b1ee', '#f4b6cf', '#c8b1ee']
const BUBBLE_COLOURS = ['#f4b6cf', '#a6dfc4', '#a8cbf2', '#c8b1ee']

/** Where she runs to fetch her ball, on the floor before the case. */
export const fetchSpot = (home: { x: number; z: number }) => new THREE.Vector3(Math.min(0, home.x + 0.9), 0, home.z + 0.15)

const ROOMY = new THREE.Vector3(-0.02, 0, 0.035)

export interface DogPlace {
  /** where she rests: her basket, or by the oche or the shoe */
  rest: THREE.Vector3
  home: THREE.Vector3
  /** where she does her tricks */
  out: THREE.Vector3
  at: BasketProps
  /** reduce motion */
  still: boolean
  /** the evening beside the alcove: her pillow and tea tray lie where she would step out, so she stays where she rests */
  inside: boolean
  idle: DogFrame
  /** the tub stands in the basket's place */
  tubAtBasket: boolean
  atOche: boolean
  hasBook: boolean
}

/** Where she should be, how she is turned and what she does, `k` (0 to 1) into an act. Pure, so dogClear.test.ts can walk every act. */
export function dogMove(a: ActIn, k: number, t: number, p: DogPlace): { target: THREE.Vector3; facing: number; frame: DogFrame } {
  const { rest, home, out, at, still, inside, idle, atOche } = p
  let target = rest
  let facing = atOche ? OCHE_FACING : 0.35
  let frame = idle
  const wagging: DogFrame = { ...idle, wag: 1, wagT: t }
  // walking between two spots: trot there, do something, trot back; in the evening she does it in her basket
  const trip = (spot: THREE.Vector3, k: number, there: DogFrame, go = 0.2): DogFrame => {
    if (still || (inside && rest === home)) return there
    if (k < go) {
      target = rest.clone().lerp(spot, k / go)
      facing = Math.atan2(spot.x - rest.x, spot.z - rest.z)
      return { pose: 'trot', t, wag: 0.6, wagT: t }
    }
    if (k > 1 - go) {
      target = spot.clone().lerp(rest, (k - (1 - go)) / go)
      facing = Math.atan2(rest.x - spot.x, rest.z - spot.z)
      return { pose: 'trot', t, wag: 0.6, wagT: t }
    }
    target = spot
    facing = 0.2
    return there
  }
  switch (a.kind) {
    case 'trick':
      frame = still ? wagging : trip(out, k, trickFrame(a.trick, Math.min(1, Math.max(0, (k - 0.12) / 0.76)), t), 0.12)
      break
    case 'logged':
      // she stays in her basket: sits up, turns towards the books (the case is on her left, +x)
      // and wags; the armchair she used to trot to is gone (Hanna, 30 Nov)
      frame = still ? wagging : loggedFrame(k, t, idle.pose)
      // by the oche the case is on her right (−x)
      if (!still) facing = atOche ? -LOGGED_FACING : LOGGED_FACING
      break
    case 'cheer':
      frame = still ? wagging : trip(out, k, a.big && k > 0.5 ? { pose: 'hind', t, wag: 1, wagT: t } : { pose: 'spin', t, wag: 1, wagT: t }, 0.12)
      break
    case 'perk':
      frame = still ? wagging : trip(out, k, { pose: 'stand', earsUp: 1, wag: 1, wagT: t, t, lookPitch: Math.abs(Math.sin(k * 12)) * 0.2 }, 0.15)
      break
    case 'look':
      frame = still ? STILL_LOOK : lookFrame(k, t, idle.pose)
      break
    case 'arrive':
      if (still) break
      if (k < 0.5) {
        target = new THREE.Vector3(rest.x - 0.7, 0, rest.z + 0.1).lerp(rest, k / 0.5)
        facing = Math.PI / 2
        frame = { pose: 'trot', t, wag: 0.8, wagT: t }
      } else frame = k < 0.75 ? { pose: 'stand', t, lookPitch: 0.5, wag: 0.8, wagT: t } : { pose: 'stand', to: 'lie', mix: (k - 0.75) * 4, wag: 0.8, wagT: t, t }
      break
    case 'book':
      if (!p.hasBook) break
      if (!still && k < 0.6) {
        const carry: DogFrame = { pose: 'stand', mouth: 'carry', wag: 0.8, wagT: t, t }
        // beside the alcove she lays it down next to her basket without stepping out: right of it lie pillow and tray
        frame = p.tubAtBasket ? carry : trip(new THREE.Vector3(home.x + at.book[0], 0, home.z + at.book[1]), (k / 0.6) * 0.5, carry, 0.4)
        frame.mouth = 'carry'
      } else frame = { pose: 'sit', wag: 1, wagT: t, t }
      break
    case 'pet':
      frame = { pose: 'lie', to: a.roll && !still && k > 0.5 ? 'belly' : undefined, mix: a.roll ? Math.min(1, (k - 0.5) * 4) : 0, eyesClosed: 1, lean: still ? 0 : p.tubAtBasket ? 0.4 : 0.8, wag: 1, wagT: t, t }
      break
    case 'care':
      if (a.action === 'fetch') frame = still ? wagging : trip(fetchSpot(home), k, inside && rest === home ? { pose: 'stand', earsUp: 1, wag: 1, wagT: t, t } : { pose: 'stand', mouth: 'carry', wag: 1, wagT: t, t })
      else if (a.action === 'biscuit') {
        frame = { pose: 'stand', lookPitch: -0.6, mouth: (k * 8) % 1 > 0.5 ? 'open' : 'closed', wag: 1, wagT: t, t }
        target = inside ? rest : new THREE.Vector3(home.x + at.biscuit[0], 0, home.z + at.biscuit[1])
      } else if (a.action === 'brush') {
        frame = { pose: 'stand', eyesClosed: 0.7, wag: 0.8, wagT: t, t }
        target = inside ? rest : out
      } else {
        frame = k < 0.7 ? { pose: 'stand', t, wag: 0.6, wagT: t } : { pose: 'shake', t, wag: 0.6, wagT: t }
        target = p.tubAtBasket ? home : out
      }
      break
  }
  // on her back or stretched out in her basket she is longest: a little forward, off the wall and the lamp's pole
  if (p.tubAtBasket && !atOche && target === rest && (a.kind === 'pet' || (a.kind === 'trick' && (a.trick === 'rollOver' || a.trick === 'peekaboo')))) target = rest.clone().add(ROOMY)
  // on a phone the case stands right behind her basket: on her back or side there a little further still
  if (at.roll && p.tubAtBasket && target.distanceTo(rest) < 0.05 && a.kind === 'trick' && (a.trick === 'rollOver' || a.trick === 'playDead')) target = rest.clone().add(new THREE.Vector3(at.roll[0], 0, at.roll[1]))
  return { target, facing, frame }
}

/**
 * One frame's step towards where she should be: moves `pos` and gives back how she is turned and what she does.
 * An act over, she trots the last bit home and turns on her feet, and only then lies down: lying down at once she
 * slid home on her tummy, her hips swinging through the lamp's pole (T-0314). `was`: her pose the frame before; when
 * she already lies or sits she turns as she is, so she never gets up for it.
 */
export function dogStep(pos: THREE.Vector3, turn: number, to: { target: THREE.Vector3; facing: number; frame: DogFrame }, acting: boolean, was: DogPose, dt: number, t: number): { turn: number; frame: DogFrame } {
  const far = pos.distanceTo(to.target) > 0.02
  const turning = Math.abs(to.facing - turn) > 0.12 && (was === 'trot' || was === 'stand')
  pos.lerp(to.target, 1 - Math.exp(-dt * 10))
  const frame: DogFrame = acting || !(far || turning) ? to.frame : { pose: far ? 'trot' : 'stand', t, wag: 0.6, wagT: t }
  return { turn: turn + (to.facing - turn) * (1 - Math.exp(-dt * 8)), frame }
}

/** Lying awake or sitting she presses this far into the soft cushion, whose edge under her paws is lower than its middle. */
const PRESS: Partial<Record<DogPose, number>> = { lie: 0.008, sit: 0.014 }

/**
 * How she is set down in a frame: her size, the shift that centres her over the cushion and her height.
 * `share`: 1 in her basket, 0 on the floor. In her basket the felt toy is drawn a little smaller, so she
 * fits in it (Hanna, 5 December 2026); a sit moves her middle backwards.
 */
export function settle(lows: Record<string, Support>, f: DogFrame, turn: number, share: number, bedY: number): { size: number; x: number; y: number; z: number } {
  const none: Support = { low: 0, x: 0, z: 0 }
  const a = lows[f.pose] ?? none
  const b = f.to ? (lows[f.to] ?? none) : a
  const k = f.to ? (f.mix ?? 0) : 0
  const size = 1 - (1 - BASKET_DOG_SIZE) * share
  const at = (key: 'low' | 'x' | 'z') => (a[key] + (b[key] - a[key]) * k) * size
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  return {
    size,
    x: -(at('x') * c + at('z') * n) * share,
    z: -(-at('x') * n + at('z') * c) * share,
    y: (liftFor(at('low'), bedY + 0.004) - ((PRESS[f.pose] ?? 0) * (1 - k) + (f.to ? (PRESS[f.to] ?? 0) * k : 0))) * share + Math.max(0, -at('low')) * (1 - share),
  }
}

/** What she stands on in the basket's place: its cushion, or the tub's floor while she is washed there, so her legs are in the water (T-0314). */
export const bedIn = (cushion: number, inTub: boolean): number => (inTub ? TUB_FLOOR * TUB_AT_BASKET - 0.004 : cushion)

export function DogInRoom({
  books,
  caseWidth,
  front,
  portrait,
  builtIn = false,
  lite,
  night,
  onOpenBook,
  oche = null,
  shoe = null,
  bedtime = null,
}: {
  /** bedtime (T-0226): she sleeps in her basket, a tray with tea (and a small lamp) and, after a sleep read, its book on a pillow */
  bedtime?: { book: string | null; lamp: boolean } | null
  /** on 5 December, where the Sinterklaas shoe stands on the floor (x, y, z): she sits beside it */
  shoe?: readonly [number, number, number] | null
  /** where she sits by the oche on a darts day (x, z on the floor), when the darts corner shows */
  oche?: readonly [number, number] | null
  books: Book[]
  caseWidth: number
  /** z of the case's front */
  front: number
  /** an upright phone: the basket stands in front of the case's left foot, clear of the 📖 button */
  portrait: boolean
  /** a computer: the case stands in its alcove, the wall before it (D-0166) */
  builtIn?: boolean
  lite: boolean
  night: boolean
  onOpenBook: (id: string) => void
}) {
  const dog = useDog()
  const reduced = useReduced()
  const quality: DogQuality = lite ? 'low' : 'high'
  const side = caseWidth / 2
  // the basket: on a computer where the armchair stood, at the case's left (Hanna, 30 Nov), turned
  // a little towards the room, its bowl and toys between it and the case's left foot. On an upright
  // phone, where that spot is out of frame, in front of the case's left foot as before (T-0154
  // review): it moves right until it is clear of the round 📖 button and is drawn smaller.
  const scale = portrait ? PHONE_SCALE : 1
  const desk = basketHome(side, front, builtIn)
  // where her bowl, toys and envelope stand around the basket: beside the case on a computer, as before on a phone
  const at = portrait ? PHONE_PROPS : builtIn ? BUILT_IN_PROPS : DESK_PROPS
  // drawn smaller on a phone, it can stand a little closer to the case (its back still clears the foot)
  const homeZ = portrait ? front + BASKET_BACK_PHONE : desk[2]
  const [phoneX, setPhoneX] = useState<number | null>(null)
  useFrame(({ camera, size }) => {
    if (!portrait) return
    const x = clearOfQuickButton(camera as THREE.PerspectiveCamera, size.width, homeZ, -side + BASKET_IN)
    if (phoneX === null || Math.abs(x - phoneX) > 0.01) setPhoneX(x)
  })
  const homeX = portrait ? (phoneX ?? -side + BASKET_IN) : desk[0]
  const home = useMemo(() => new THREE.Vector3(homeX, 0, homeZ), [homeX, homeZ])
  // on a darts day she sits by the oche instead of in her basket (3 December 2026), on a computer
  const ocheX = oche?.[0]
  const ocheZ = oche?.[1]
  const byOche = !!dog?.dartsDay && ocheX !== undefined && ocheZ !== undefined
  // on 5 December she sits by the shoe instead (Hanna, 5 December 2026), on a computer; the oche wins on a darts day
  const shoeX = shoe?.[0]
  const shoeZ = shoe?.[2]
  const byShoe = !byOche && shoeX !== undefined && shoeZ !== undefined
  const rest = useMemo(
    () => (byOche ? new THREE.Vector3(ocheX, 0, ocheZ) : byShoe ? new THREE.Vector3(shoeX! + SHOE_DOG[0], 0, shoeZ! + SHOE_DOG[1]) : home),
    [byOche, ocheX, ocheZ, byShoe, shoeX, shoeZ, home],
  )
  // by the shoe or the oche she steps out in front of them, as before
  const out = useMemo(() => rest.clone().add(new THREE.Vector3(...(rest === home ? [at.out[0], 0, at.out[1]] : [AROUND.out[0], 0, AROUND.out[1]]))), [rest, home, at])

  // in the evening her pillow and tea tray lie where she would step out (beside the alcove and on a phone)
  const inside = (builtIn || portrait) && !!bedtime
  // then, and always beside the alcove, the tub stands in the basket's place while she is washed
  const tubAtBasket = builtIn || inside

  const rig = useMemo(() => buildDog(quality), [quality])
  // each pose's lowest point, so she rests on the cushion or the floor, never in it
  const lows = useMemo(() => supportByPose(rig, ['stand', 'trot', 'sit', 'lie', 'sleep', 'belly', 'bow', 'sitPretty', 'playDead', 'hind', 'paw', 'peekaboo', 'spin', 'shake']), [rig])
  const basket = useMemo(() => buildBasket(quality), [quality])
  const props = useMemo(() => {
    const bowl = buildBowl(quality)
    const ball = buildBall(quality)
    const tub = buildTub(quality)
    const brush = buildBrush()
    const biscuit = buildBiscuit()
    tub.visible = brush.visible = biscuit.visible = false
    return { bowl, ball, tub, brush, biscuit }
  }, [quality])
  // the toys, with the newest found on walks (five, three on an upright phone) and the postcard
  // envelope while a postcard waits unseen (T-0155 Design §2, §3)
  // her favourite toy (About her, 3 December 2026) always lies there, as the newest
  const fav = dog?.dog.h?.t ?? ''
  const found = ((dog?.dog.y ?? '').replace(fav, '') + fav).slice(portrait ? -3 : -5)
  const envelope = !!dog?.met && (dog.walk.unseen.length ?? 0) > 0
  const toys = useMemo(() => buildToys(quality, 3, { found: [...found], envelope, envelopeAt: at.envelope }), [quality, found, envelope, at])
  useEffect(
    () => () => {
      toys.geometry.dispose()
      ;(Array.isArray(toys.material) ? toys.material : [toys.material]).forEach((x) => x.dispose())
    },
    [toys],
  )
  useEffect(
    () => () => {
      rig.dispose()
      basket.dispose()
      for (const m of Object.values(props)) {
        m.geometry.dispose()
        ;(Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
      }
    },
    [rig, basket, props],
  )
  // the book she brings: one small mesh, in the mouth or lying by the basket
  const nextBook = useRef<{ id: string; mesh: THREE.Mesh } | null>(null)
  const [hearts, bubbles] = useMemo(() => {
    const tex = heartTexture()
    const make = (colours: string[], size: number) =>
      colours.map((c) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, depthWrite: false, toneMapped: false }))
        s.scale.setScalar(size)
        s.visible = false
        return s
      })
    return [make(HEART_COLOURS, 0.05), make(BUBBLE_COLOURS, 0.04)]
  }, [])
  const bubble = useMemo(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false }))
    s.scale.set(0.24, 0.09, 1)
    s.visible = false
    return s
  }, [])
  const levelHeart = useMemo(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTexture(), color: '#c8b1ee', transparent: true, depthWrite: false, toneMapped: false }))
    s.scale.setScalar(0.07)
    s.visible = false
    return s
  }, [])

  // a finished route's pastel scarf in her collar's place, that day only (T-0155 Design §4)
  const scarf = dog?.walk.scarf ? SCARF[dog.walk.scarf] : undefined
  // holiday mode (30 November 2026): sunglasses while a holiday is on
  const sunglasses = useHoliday().on
  // her outfit (3 December 2026): her pick, the raincoat on a rainy walk, the darts bandana on a darts day
  const outfit = dog?.outfits.worn
  const look = dog ? `${dog.colours.join()}|${dog.muddy}|${dog.shiny}|${dog.bestFriend}|${scarf}|${sunglasses}|${outfit ? wornKey(outfit) : ''}` : ''
  useEffect(() => {
    if (!dog) return
    rig.setLook({ colours: { coat: dog.colours[0], feather: dog.colours[1], nose: dog.colours[2] }, muddy: dog.muddy, shiny: dog.shiny, bestFriend: dog.bestFriend, scarf, sunglasses, outfit })
  }, [rig, look]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => basket.setEmptyTag(!dog?.met), [basket, dog?.met])

  // what she is doing; the queue plays one at a time
  const act = useRef<Act | null>(null)
  const queue = useRef<Act[]>([])
  const clock = useRef(0)
  const lastTrick = useRef<Trick | null>(null)
  const bubbleUntil = useRef(0)
  const start = (a: ActIn) => {
    const full = { ...a, at: clock.current } as Act
    if (!act.current) act.current = full
    else if (queue.current.length < 3) queue.current.push(full)
  }
  const say = (text: string) => {
    const old = (bubble.material as THREE.SpriteMaterial).map
    ;(bubble.material as THREE.SpriteMaterial).map = bubbleTexture(text)
    ;(bubble.material as THREE.SpriteMaterial).needsUpdate = true
    old?.dispose()
    bubbleUntil.current = clock.current + 1.5
  }
  const doTrick = (t?: Trick) => {
    if (!dog) return
    const known = dog.tricks.filter((x: Trick) => x !== lastTrick.current)
    const trick = t ?? known[Math.floor(Math.random() * known.length)] ?? 'sit'
    lastTrick.current = trick
    say(`${TRICK_NAMES[trick]}!`)
    start({ kind: 'trick', trick })
  }

  // a tap: she looks at you (T-0287); tapped again right after it, while she still has an eye on you, she does a
  // trick, as a tap always did. A tap while she is busy starts nothing new
  const looked = useRef(-Infinity)
  const tapped = () => {
    if (act.current) return
    if (clock.current - looked.current < TRICK_AFTER) {
      looked.current = -Infinity
      return doTrick()
    }
    looked.current = clock.current + DUR.look
    start({ kind: 'look' })
  }

  // the panel and the app ask her to do things
  const latestDog = useRef(dog)
  latestDog.current = dog
  useEffect(() => {
    if (!dog) return
    return dog.onPlay((p: DogPlay) => {
      if (p.kind === 'trick') doTrick(p.trick)
      else if (p.kind === 'arrive') start({ kind: 'arrive' })
      else if (p.kind === 'care') {
        if (p.action === 'pet') start({ kind: 'pet', roll: false })
        else start({ kind: 'care', action: p.action })
      }
    })
  }, [dog?.onPlay]) // eslint-disable-line react-hooks/exhaustive-deps

  // the companion's jobs: the party's cheer, then the next book (D-0121 §5, §6)
  useEffect(() => {
    const cheer = (e: Event) => {
      const d = latestDog.current
      if (d?.met && d.companion === 'dog') start({ kind: 'cheer', big: !!(e as CustomEvent).detail?.big })
    }
    const ended = () => {
      const d = latestDog.current
      if (!d?.met) return
      const next = pickReadNext(readNextChoices(books))
      if (!next) return start({ kind: 'trick', trick: 'spin' })
      if (nextBook.current) nextBook.current.mesh.removeFromParent()
      const mesh = buildCarriedBook(next.color || '#8e6b54')
      nextBook.current = { id: next.id, mesh }
      start({ kind: 'book' })
    }
    window.addEventListener(PARTY_CHEER_EVENT, cheer)
    window.addEventListener(PARTY_ENDED, ended)
    return () => {
      window.removeEventListener(PARTY_CHEER_EVENT, cheer)
      window.removeEventListener(PARTY_ENDED, ended)
    }
  }, [books]) // eslint-disable-line react-hooks/exhaustive-deps

  // pages logged today (here or elsewhere): she sits up in her basket and wags, looking towards the books
  const pagesToday = useMemo(() => (dog ? books.reduce((s, b) => s + (b.readingLog?.[dog.today] ?? 0), 0) : 0), [books, dog?.today]) // eslint-disable-line react-hooks/exhaustive-deps
  const seenPages = useRef<number | null>(null)
  useEffect(() => {
    if (!dog?.met) return
    if (seenPages.current !== null && pagesToday > seenPages.current) start({ kind: 'logged' })
    seenPages.current = pagesToday
  }, [pagesToday, dog?.met]) // eslint-disable-line react-hooks/exhaustive-deps
  // a match won against The Bookworm: a happy spin on the next view of the room, once per win,
  // counted on this device (3 December 2026); a new device starts from the wins there are
  const wins = dog?.met ? dog.dartsWins : null
  useEffect(() => {
    if (wins === null || wins === undefined) return
    const remember = () => {
      try {
        localStorage.setItem(WINS_SEEN, String(wins))
      } catch {
        /* storage blocked */
      }
    }
    let seen: number | null = null
    try {
      const v = localStorage.getItem(WINS_SEEN)
      seen = v === null || !Number.isFinite(Number(v)) ? null : Number(v)
    } catch {
      return
    }
    const n = winsToCelebrate(wins, seen)
    if (!n) return remember()
    // marked as seen once she has spun, so leaving the room at once keeps it for the next view
    const timer = window.setTimeout(() => {
      remember()
      say('Game shot!')
      for (let i = 0; i < n; i++) start({ kind: 'trick', trick: 'spin' })
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [wins]) // eslint-disable-line react-hooks/exhaustive-deps

  // longing: she perks up when the room appears (once per visit)
  useEffect(() => {
    if (dog?.met && dog.mood === 'longing') start({ kind: 'perk' })
  }, [dog?.met]) // eslint-disable-line react-hooks/exhaustive-deps

  // tap = trick, stroke = petting (a drag of more than 6 px, or a long press on a phone)
  const press = useRef<{ x: number; y: number; t: number; id: number; stroking: boolean; lastPet: number; touch: boolean } | null>(null)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const el = gl.domElement
    const move = (e: PointerEvent) => {
      const p = press.current
      if (!p || e.pointerId !== p.id) return
      if (!p.stroking && pressKind(Math.hypot(e.clientX - p.x, e.clientY - p.y), performance.now() - p.t) === 'stroke') p.stroking = true
    }
    const up = (e: PointerEvent) => {
      const p = press.current
      if (!p || e.pointerId !== p.id) return
      press.current = null
      dogGrab.active = false
      if (!p.stroking && pressKind(Math.hypot(e.clientX - p.x, e.clientY - p.y), performance.now() - p.t, e.pointerType !== 'mouse') === 'tap') tapped()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    void el
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl]) // eslint-disable-line react-hooks/exhaustive-deps
  const onDogDown = (e: ThreeEvent<PointerEvent>) => {
    if (!dog?.met) return
    e.stopPropagation()
    dogGrab.active = true
    press.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, t: performance.now(), id: e.nativeEvent.pointerId, stroking: false, lastPet: clock.current, touch: e.nativeEvent.pointerType !== 'mouse' }
  }
  const onBasket = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    dog?.openPanel(null)
  }
  const onToy = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    // the envelope stands between the basket and the bowl: it opens her panel at the postcard
    if (envelope && onEnvelope(e.object.worldToLocal(e.point.clone()), at.envelope)) {
      dog?.openPanel(null)
      return
    }
    if (dog?.met) dog.care('fetch')
  }
  const onBook = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const b = nextBook.current
    if (!b) return
    b.mesh.removeFromParent()
    nextBook.current = null
    onOpenBook(b.id)
  }

  const group = useRef<THREE.Group>(null)
  // the dev server only: a pose can be held and her place on screen read, for pictures and checks
  const forced = useRef<DogFrame | null>(null)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __dog?: unknown }
    w.__dog = {
      pose: (f: DogFrame | null) => (forced.current = f),
      play: (p: DogPlay) => latestDog.current?.play(p),
      rect: () => {
        const g = group.current
        if (!g) return null
        const box = new THREE.Box3().setFromObject(g, true)
        const pts = [box.min, box.max].flatMap((a) => [box.min, box.max].map((b) => new THREE.Vector3(a.x, b.y, (a.z + b.z) / 2).project(camera)))
        const xs = pts.map((p) => ((p.x + 1) / 2) * size.width)
        const ys = pts.map((p) => ((1 - p.y) / 2) * size.height)
        return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
      },
    }
    return () => void delete w.__dog
  }, [camera, size])
  const floor = useRef<THREE.Group>(null)
  const pos = useMemo(() => rest.clone(), [rest])
  const was = useRef<DogPose>('sleep')
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dtRaw) => {
    const d = latestDog.current
    const g = group.current
    if (!d || !g) return
    const dt = Math.min(dtRaw, 0.1)
    clock.current += dt
    const now = clock.current
    const still = reduced.current
    g.visible = d.met
    if (!d.met) return
    let a = act.current
    if (a && now - a.at > DUR[a.kind]) {
      act.current = queue.current.shift() ?? null
      if (act.current) act.current.at = now
      a = act.current
    }
    // petting while a finger strokes her: one second counts as one petting
    const p = press.current
    // a long press on a phone is petting too
    if (p && !p.stroking && p.touch && performance.now() - p.t >= LONG_PRESS_MS) p.stroking = true
    if (p?.stroking) {
      if (!a || a.kind !== 'pet') {
        act.current = { kind: 'pet', at: now, roll: Math.random() < 1 / 3 }
        a = act.current
      } else a.at = Math.max(a.at, now - 1)
      if (now - p.lastPet >= 1) {
        p.lastPet = now
        d.pet()
      }
    }
    const k = a ? (now - a.at) / DUR[a.kind] : 0
    const t = now
    // her resting spot: the basket, or by the oche on a darts day (sitting, watching the board)
    const atOche = rest !== home
    let target: THREE.Vector3 = rest
    let facing = atOche ? OCHE_FACING : 0.35
    let frame: DogFrame
    // resting, she breathes slowly (her middle swells and settles; slower asleep)
    const idle: DogFrame = atOche
      ? { pose: 'sit', lookYaw: -0.55, lookPitch: -0.2, earsUp: 0.5, wag: 0.35, breathe: 1, t, wagT: t }
      : bedtime
        ? { pose: 'sleep', eyesClosed: 1, wag: 0.05, breathe: 1, t, wagT: t }
        : d.mood === 'longing'
        ? { pose: 'sit', lookYaw: -0.8, earsUp: 0.3, wag: 0.3, breathe: 1, t, wagT: t }
        : d.mood === 'happy' && !night
          ? { pose: 'lie', lookPitch: 0.8, wag: 0.25, breathe: 1, t, wagT: t }
          : { pose: 'sleep', eyesClosed: 1, wag: 0.08, breathe: 1, t, wagT: t }
    frame = idle
    props.tub.visible = props.brush.visible = props.biscuit.visible = false
    if (a) {
      const move = dogMove(a, k, t, { rest, home, out, at, still, inside, idle, tubAtBasket, atOche, hasBook: !!nextBook.current })
      ;({ target, facing, frame } = move)
      if (a.kind === 'book') {
        const b = nextBook.current
        if (b && !still && k < 0.6) {
          if (b.mesh.parent !== rig.mouth) rig.mouth.add(b.mesh)
          b.mesh.position.set(0, 0, 0)
          b.mesh.rotation.set(0, Math.PI / 2, 0)
        } else if (b && b.mesh.parent !== floor.current) {
          floor.current?.add(b.mesh)
          b.mesh.position.set(home.x + at.book[0], 0.016, home.z + at.book[1])
          b.mesh.rotation.set(-Math.PI / 2, 0, 0.4)
        }
      } else if (a.kind === 'care') {
        if (a.action === 'fetch') {
          const bk = still ? 0 : Math.sin(Math.min(1, k * 2) * Math.PI)
          // from her basket in the evening the ball rolls a little and back by itself; else as far as she runs
          const roll = inside && rest === home ? 0.12 : fetchSpot(home).x - home.x - at.ball[0]
          props.ball.position.set(home.x + at.ball[0] + roll * bk, 0.03, home.z + at.ball[1])
        } else if (a.action === 'biscuit') props.biscuit.visible = k < 0.6
        else if (a.action === 'brush') {
          props.brush.visible = true
          props.brush.position.set(pos.x - 0.15 + ((k * 3) % 1) * 0.3, 0.38, pos.z)
        } else props.tub.visible = k < 0.7
      }
    }
    const inTub = tubAtBasket && props.tub.visible
    // on a phone the tub stands before the basket, whose rim would come up through the water
    basket.root.visible = !props.tub.visible
    // move and turn smoothly towards where she should be
    const step = dogStep(pos, g.rotation.y, { target, facing, frame }, !!a, was.current, dt, t)
    frame = step.frame
    was.current = frame.pose
    g.position.copy(pos)
    // in her basket she rests on its cushion; on the floor, on the floor
    const inBasket = Math.max(0, 1 - pos.distanceTo(home) / 0.15)
    // the cushion's top: a hair above the bed point, so her paws press into it a little, never float
    const settleY = (f: DogFrame, basketShare: number) => {
      const p = settle(lows, f, g.rotation.y, basketShare, bedIn(basket.bed.y, inTub))
      g.scale.setScalar(p.size)
      g.position.x += p.x
      g.position.z += p.z
      return p.y
    }
    g.position.y = settleY(frame, inBasket)
    g.rotation.y = step.turn
    if (still) {
      // reduce motion: she stays where she is (no breathing either); only the tail wags;
      // in the tub she stands, as lying she would lie on the water
      frame = a?.kind === 'look' ? { ...frame } : { ...(inTub ? { pose: 'stand' } : idle), wag: frame.wag, wagT: t, breathe: 0 }
      g.position.copy(rest)
      g.rotation.y = atOche ? OCHE_FACING : 0.35
      g.position.y = settleY(frame, atOche ? 0 : 1)
    }
    frame.wagT ??= t
    if (forced.current) {
      frame = { ...forced.current, t, wagT: t }
      g.position.x = pos.x
      g.position.z = pos.z
      g.position.y = settleY(frame, inBasket)
    }
    rig.apply(frame)

    // hearts while petted, bubbles while washed, the trick's bubble, a level's heart
    // in the floor group's own space (it is drawn smaller about the basket on an upright phone)
    const top = rig.top.getWorldPosition(tmp)
    floor.current?.worldToLocal(top)
    const pet = a?.kind === 'pet'
    hearts.forEach((h, i) => {
      h.visible = pet
      if (!pet) return
      const u = (now * 0.6 + i / hearts.length) % 1
      h.position.set(top.x + Math.sin(i * 2.1) * 0.08, top.y + (still ? 0.05 : u * 0.25), top.z)
      ;(h.material as THREE.SpriteMaterial).opacity = still ? 0.5 + 0.5 * Math.sin(now * 3 + i) : 1 - u
    })
    const wash = a?.kind === 'care' && a.action === 'wash' && k < 0.7
    bubbles.forEach((b, i) => {
      b.visible = wash
      if (!wash) return
      const u = (now * 0.7 + i / bubbles.length) % 1
      b.position.set(top.x + Math.cos(i * 1.7) * 0.12, top.y - 0.1 + u * 0.3, top.z + Math.sin(i * 1.7) * 0.1)
      ;(b.material as THREE.SpriteMaterial).opacity = 1 - u
    })
    bubble.visible = now < bubbleUntil.current
    if (bubble.visible) bubble.position.set(top.x, top.y + 0.2, top.z)
    levelHeart.visible = !!d.newLevel
    if (levelHeart.visible) levelHeart.position.set(home.x, 0.42 + (still ? 0 : Math.sin(now * 2) * 0.02), home.z)
  })

  if (!dog?.ready) return null
  return (
    <group position={home} scale={scale}>
    <group position={[-home.x, 0, -home.z]}>
    <group ref={floor}>
      <group position={home} rotation={[0, BASKET_TURN, 0]}>
        <primitive object={basket.root} onClick={onBasket} />
        <primitive object={props.tub} position={tubAtBasket ? [0, 0, 0] : [at.tub[0], 0, at.tub[1]]} scale={tubAtBasket ? TUB_AT_BASKET : 1} />
      </group>
      <primitive object={props.bowl} position={[home.x + at.bowl[0], 0, home.z + at.bowl[1]]} rotation={[0, BASKET_TURN, 0]} />
      <primitive object={props.biscuit} position={[home.x + at.bowl[0], 0.03, home.z + at.bowl[1]]} />
      {/* the toys lie beside the basket: on a computer in front of the case's left foot, right of the bowl */}
      <primitive object={toys} position={[home.x + at.toys[0], 0, home.z + at.toys[1]]} onClick={onToy} />
      <primitive object={props.ball} position={[home.x + at.ball[0], 0.03, home.z + at.ball[1]]} onClick={onToy} />
      <primitive object={props.brush} />
      {bedtime && (
        <group position={home}>
          <BedtimeCorner book={bedtime.book} lamp={bedtime.lamp} portrait={portrait} builtIn={builtIn} />
        </group>
      )}
      <group ref={group} visible={false} onPointerDown={onDogDown} onClick={(e) => e.stopPropagation()}>
        <primitive object={rig.root} />
      </group>
      {hearts.map((h, i) => (
        <primitive key={`h${i}`} object={h} />
      ))}
      {bubbles.map((b, i) => (
        <primitive key={`b${i}`} object={b} />
      ))}
      <primitive object={bubble} />
      <primitive object={levelHeart} />
      <BookTapTarget get={() => nextBook.current?.mesh ?? null} onTap={onBook} />
    </group>
    </group>
    </group>
  )
}

/**
 * Where the basket's centre stands on a computer: where the armchair stood, left of the case
 * (Hanna, 30 Nov), a little nearer the case than the chair's centre since the basket is smaller;
 * its bowl and toys stand in front of the case's left foot (DESK_PROPS). dogPlacement.test.ts checks it against the lamp, the music corner, the case
 * and the wall.
 */
/** Where she sits on 5 December from the Sinterklaas shoe (x, z): left of it and a little in front, so the shoe shows beside her (Hanna, 5 December 2026). */
export const SHOE_DOG: readonly [number, number] = [-0.2, 0.16]
/** On a computer beside the alcove, clear of the wall that stands further forward there (D-0166); on a phone on its side as before. */
export const basketHome = (side: number, front: number, builtIn = false): [number, number, number] =>
  builtIn ? [-side - 0.445, 0, wallFront(true) + 0.36] : [-side - 0.38, 0, front + 0.06]
/** the basket's turn towards the room, and its oval's half sizes (buildBasket) */
export const BASKET_TURN = 0.35
/** How big she is drawn while in her basket (she grows back to 1 as she steps out), so her big felt head and paws stay inside it. */
export const BASKET_DOG_SIZE = 0.88
/** The tub in the basket's place, beside the alcove: as much smaller as she is there, and clear of the wall. */
export const TUB_AT_BASKET = 0.8
export const BASKET_RX = 0.25
export const BASKET_RZ = 0.19
/** Where her things stand around the basket: offsets from its centre on the floor (x, z), the envelope's in the toys' own space. */
export interface BasketProps {
  bowl: readonly [number, number]
  toys: readonly [number, number]
  envelope: readonly [number, number]
  /** her ball */
  ball: readonly [number, number]
  /** where she does her tricks, is brushed and washed */
  out: readonly [number, number]
  /** the tub, in the basket's turned frame */
  tub: readonly [number, number]
  /** where she stands to eat her biscuit */
  biscuit: readonly [number, number]
  /** how far she moves from the basket's middle to roll over in it, where the case is close behind */
  roll?: readonly [number, number]
  /** where she lays down the book she brings */
  book: readonly [number, number]
}
/** her own small places around the basket, as they were before the alcove */
const AROUND = { ball: [0.2, 0.2], out: [0.06, 0.26], tub: [0.06, 0.26], biscuit: [0.12, 0.3], book: [0.3, 0.08] } as const
/** On an upright phone, as T-0154/T-0155 placed them: the bowl at (0.32, 0.12) in the basket's turned frame. */
export const PHONE_PROPS: BasketProps = {
  ...AROUND,
  bowl: [0.32 * Math.cos(0.35) + 0.12 * Math.sin(0.35), -0.32 * Math.sin(0.35) + 0.12 * Math.cos(0.35)],
  toys: [0.42, 0.06],
  envelope: [ENVELOPE_AT[0], ENVELOPE_AT[2]],
  roll: [0, 0.07],
}
/**
 * On a computer, with the basket beside the case (Hanna, 30 Nov): the bowl and, right of it, the
 * toys on the floor in front of the case's left foot, as close to the case as they go (further
 * forward the bottom of the screen cuts them off at 1280×800), and the envelope standing up
 * between the basket and the bowl, just in front of the case's left corner.
 */
export const DESK_PROPS: BasketProps = { ...AROUND, bowl: [0.52, 0.06], toys: [0.8, 0.06], envelope: [-0.45, -0.07] }
/**
 * Beside the computer's alcove (D-0166): the basket stands further forward, so its things lie right of
 * it instead of before it, where the bottom of the screen would cut them off. The bowl and the toys
 * keep their places in front of the case's left foot. By day she steps out right of her basket, before the
 * lamp; in the evening her pillow and tray lie there and she stays in it (dogMove's `inside`).
 */
export const BUILT_IN_PROPS: BasketProps = { bowl: [0.585, -0.32], toys: [0.865, -0.32], envelope: [-0.415, 0.102], ball: [0.69, -0.07], out: [0.32, 0.14], tub: [0, 0], biscuit: [0.32, 0.14], book: [-0.33, 0.075] }
/** On an upright phone: how far right of the case's left side the basket's centre stands at least. */
export const BASKET_IN = 0.12
/** On an upright phone: how far in front of the case's front the basket stands (its back clears the case's foot). */
export const BASKET_BACK_PHONE = 0.2
/** Logging pages: she turns this way in her basket, towards the books (0 faces the room, π/2 the case). */
export const LOGGED_FACING = 0.95

/** Logging pages (Hanna, 30 Nov): she sits up in her basket, ears up, wagging, looking towards the books. */
export function loggedFrame(k: number, t: number, from: DogPose = 'lie'): DogFrame {
  // up into a sit and back down to her rest, a short ease at each end
  const up = Math.min(1, k * 5, (1 - k) * 5)
  // ...and tilts her big head to one side at the books, curious
  return { pose: from, to: 'sit', mix: up, wag: 1, wagT: t, t, earsUp: 0.6 * up, lookYaw: 0.6 * up, lookPitch: -0.1 * up, headTilt: 0.75 * up }
}
/** On an upright phone she and her things are drawn at this size: about 0.8 was asked, but her resting pose then took 60 % of a 390 px screen; at 0.65 it is about 48 % (curled less), near the 45 % asked. */
export const PHONE_SCALE = 0.65
/** the round 📖 button's right edge (1rem + 44 px + 0.5rem) and 12 px more */
export const QUICK_CLEAR_PX = 16 + 52 + 12
/** half the basket's width as it stands (turned 0.35), drawn at the phone's size, and a little margin */
const BASKET_HALF = 0.25 * PHONE_SCALE

/**
 * Where the basket stands on an upright phone: its left edge at least 12 px right of the 📖
 * button's column, at the depth it stands (the camera looks straight ahead). Never left of
 * where it stands on a computer.
 */
export function clearOfQuickButton(camera: Pick<THREE.PerspectiveCamera, 'position' | 'fov' | 'aspect'>, widthPx: number, z: number, atLeast: number): number {
  const d = camera.position.z - z
  const halfW = d * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
  const left = camera.position.x + ((2 * QUICK_CLEAR_PX) / Math.max(1, widthPx) - 1) * halfW
  return Math.max(atLeast, left + BASKET_HALF)
}

/** The brought book is tappable wherever it lies (it moves from her mouth to the floor). */
function BookTapTarget({ get, onTap }: { get: () => THREE.Mesh | null; onTap: (e: ThreeEvent<MouseEvent>) => void }) {
  const box = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => new THREE.BoxGeometry(0.2, 0.06, 0.16), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), [])
  useFrame(() => {
    const m = get()
    const b = box.current
    if (!b) return
    b.visible = !!m?.parent
    if (m && b.visible) {
      m.getWorldPosition(b.position)
      b.parent?.worldToLocal(b.position)
    }
  })
  return <mesh ref={box} geometry={geo} material={mat} onClick={onTap} visible={false} />
}


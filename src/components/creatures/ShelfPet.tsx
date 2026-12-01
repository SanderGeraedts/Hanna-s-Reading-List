import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { SpeciesId } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'
import type { OutfitSlot } from '#/lib/creatures/shop'
import { creatureFor, rigOf, useReducedMotion } from './pose'
import { animalRigOf, poseAnimal } from './animalPose'
import { dressCreature } from './shopModels'
import { sparkleTexture } from './eggModel'
import { wavePose } from '#/lib/creatures/shelfPet'

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * The favourite creature on the top shelf (T-0033 §8c–§8d). Keeps a short
 * state machine of its own (sit · yawn · stretch · sleep), reacts to her
 * reading (cheer on a finish day, point at a reading book), and holds a sign
 * on streak days. Never walks the shelf. At night it nods off sitting up, with
 * a little pile of books beside it (T-0119): it never tips over.
 */

export interface ShelfPetShows {
  species: SpeciesId
  stage: Stage
  shiny: boolean
  name: string
  /** her outfit on this pet */
  dress?: Partial<Record<OutfitSlot, string>>
  /** the night mode (22:30 – 07:00 shelf) */
  night: boolean
  /** cheer once on first draw after a finish day */
  cheer: boolean
  /** called when the cheer has played (so the page sets its storage flag) */
  onCheered?: () => void
  /** goes up by one for every finishing party (T-0134): each one is a cheer of its own */
  party?: number
  /** streak day count, or 0 for no sign */
  streak: number
  /** a customer order is open: it holds a small folded note (T-0136 Design §1) */
  note?: boolean
  /** mid-day point at a reading book on another shelf, 0 for no point */
  pointAt: boolean
  /** wave once, after days without reading (T-0137); never at night */
  wave?: boolean
  /** called when the wave has played (so the page sets its storage flag) */
  onWaved?: () => void
}

const SIZE: Record<Stage, number> = { baby: 0.12, young: 0.17, grown: 0.22 }
const OUTFIT_KEYS: readonly OutfitSlot[] = ['head', 'face', 'neck', 'back']

export function ShelfPet({ shows, phone }: { shows: ShelfPetShows; phone: boolean }) {
  const q = phone ? 'low' : 'high'
  const rig = useMemo(() => rigOf(creatureFor(shows.species, shows.stage, shows.shiny, q)), [shows.species, shows.stage, shows.shiny, q])
  // the red fox and the capybara sit like the real animals, with their small idle motions on a computer (T-0148 §5)
  const animal = useMemo(() => animalRigOf(shows.species, shows.stage, rig.root), [rig, shows.species, shows.stage])
  const reduce = useReducedMotion()
  // outfits
  useEffect(() => {
    dressCreature(rig.root, shows.dress ?? {}, q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, OUTFIT_KEYS.map((k) => shows.dress?.[k] ?? '').join('|'), q])

  const scale = SIZE[shows.stage] / Math.max(0.1, rig.height)
  const holder = useRef<THREE.Group>(null)
  const blink = useRef({ next: 2 + Math.random() * 3 })
  const cheerStart = useRef<number | null>(null)
  const cheered = useRef(false)
  const partySeen = useRef(shows.party ?? 0)
  const partyCheer = useRef(false)
  const waveStart = useRef<number | null>(null)
  const waved = useRef(false)
  const armRZ = useRef<number | null>(null)

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const pose = shelfPetPose(shows.night, t)
    // breathing: slower and deeper while asleep
    if (rig.body) rig.body.scale.set(rig.base.body.x, rig.base.body.y * pose.breathe, rig.base.body.z)
    // asleep it stays sitting, head drooped forward and a little to the side: it never tips over
    if (rig.head) rig.head.rotation.set(rig.base.head.x + pose.headX, rig.base.head.y, rig.base.head.z + pose.headZ)
    // blink
    let open = 1
    if (t >= blink.current.next && !animal?.spec.idle.slowBlink) {
      if (t < blink.current.next + 0.15) open = 0.1
      else blink.current.next = t + 4 + Math.random() * 3
    }
    open = Math.min(open, pose.eyesOpen)
    if (animal) {
      // a phone: breathing and blinking only; reduce motion: still (Design §5)
      const out = poseAnimal(animal, { t, dt, pose: 'sit', stepping: false, idle: !phone && !shows.night, phone, reduce }, rig.base)
      if (out.blink !== null && !shows.night) open = Math.min(open, out.blink)
    }
    if (rig.eyes) rig.eyes.scale.set(rig.base.eyes.x, rig.base.eyes.y * open, rig.base.eyes.z)

    // arms back where they were built, before a cheer or a point raises one
    const armL = rig.root.getObjectByName('part:armL')
    const armR = rig.root.getObjectByName('part:armR')
    if (armL) armL.rotation.x = 0
    if (armR) armR.rotation.x = 0
    if (armR && armRZ.current === null) armRZ.current = armR.rotation.z
    if (armR) armR.rotation.z = armRZ.current ?? 0
    if (holder.current) holder.current.position.y = 0

    // a finishing party: one more cheer, even on a day it has cheered already (T-0134)
    if ((shows.party ?? 0) !== partySeen.current) {
      partySeen.current = shows.party ?? 0
      partyCheer.current = true
      cheered.current = false
      cheerStart.current = null
    }
    // cheer: hop + arms up for 0.5 s
    if ((shows.cheer || partyCheer.current) && !cheered.current) {
      if (cheerStart.current === null) cheerStart.current = t
      const k = t - cheerStart.current
      if (k < 0.5) {
        if (holder.current) holder.current.position.y = Math.sin((k / 0.5) * Math.PI) * 0.06
        if (armL) armL.rotation.x = -1.0
        if (armR) armR.rotation.x = -1.0
      } else {
        cheered.current = true
        partyCheer.current = false
        shows.onCheered?.()
      }
    } else if (shows.wave && !waved.current && !shows.night) {
      // the welcome wave (T-0137): the right paw up, swinging side to side, the head tipped a little
      if (waveStart.current === null) waveStart.current = t
      const w = wavePose(t - waveStart.current, reducedMotion())
      if (w.done) {
        waved.current = true
        shows.onWaved?.()
      } else {
        if (armR) {
          armR.rotation.x = w.armX
          armR.rotation.z = (armRZ.current ?? 0) + w.armZ
        }
        if (rig.head) rig.head.rotation.z += w.headZ
      }
    } else if (shows.pointAt && !shows.night) {
      // point at the reading book: right paw raised (not in its sleep)
      if (armR) armR.rotation.x = -0.9
    }
  })

  return (
    <>
      <group ref={holder} scale={scale}>
        <primitive object={rig.root} />
        {shows.streak > 0 && <StreakSign n={shows.streak} />}
        {shows.shiny && <ShelfSparkles height={rig.height} />}
      </group>
      {/* beside the pet on the shelf, in shelf units: not scaled with the pet, not under it */}
      {shows.night && <BookPile phone={phone} />}
      {shows.note && <OrderNote />}
    </>
  )
}

/**
 * How the pet holds itself (T-0119): awake it sits up and breathes gently; asleep it still
 * sits, head drooped forward and tipped a little to one side with a slow nod, eyes shut,
 * and slower, deeper breaths. Rotations in radians, added to the pose it was built with.
 */
export function shelfPetPose(night: boolean, t: number): { headX: number; headZ: number; breathe: number; eyesOpen: number } {
  if (!night) return { headX: 0, headZ: 0, breathe: 1 + 0.015 * Math.sin((t / 4) * Math.PI * 2), eyesOpen: 1 }
  const nod = Math.sin((t / 6) * Math.PI * 2)
  return { headX: 0.38 + 0.04 * nod, headZ: 0.16, breathe: 1 + 0.03 * nod, eyesOpen: 0.05 }
}

/** Where the night book pile sits, in shelf units: behind the pet and to its right, on the shelf. */
export const BOOK_PILE_AT: readonly [number, number, number] = [0.045, 0, -0.075]

function BookPile({ phone }: { phone: boolean }) {
  const colors = ['#b85a3a', '#5a7fb2', '#b29149'] as const
  const boxes = phone ? 1 : 3
  return (
    <group position={BOOK_PILE_AT} rotation={[0, 0.35, 0]}>
      {Array.from({ length: boxes }, (_, i) => (
        <mesh key={i} position={[0.004 * (i % 2), 0.012 * (i + 0.5), 0]} rotation={[0, i * 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 0.012, 0.05]} />
          <meshStandardMaterial color={colors[i % colors.length]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Where the order note stands, in shelf units (T-0136 review): in front of the pet's paws, on
 * the side away from the night book pile, leaning back, not scaled with the pet, so it reads as a paper
 * note at the normal shelf zoom on a computer and a phone (a baby pet is 0.12 tall).
 */
export const ORDER_NOTE_AT: readonly [number, number, number] = [-0.03, 0.026, 0.07]
/** width × height of the note, in shelf units */
export const ORDER_NOTE_SIZE: readonly [number, number] = [0.06, 0.042]

/** The order note it holds (T-0136): a folded paper card tied with string, no text on it. */
function OrderNote() {
  const [w, h] = ORDER_NOTE_SIZE
  return (
    <group position={ORDER_NOTE_AT} rotation={[-0.3, 0.3, -0.08]}>
      <mesh castShadow>
        <boxGeometry args={[w, h, 0.004]} />
        <meshStandardMaterial color="#f6ead2" roughness={0.95} />
      </mesh>
      {/* the fold and the string */}
      <mesh position={[0, h * 0.18, 0.0025]}>
        <boxGeometry args={[w, 0.002, 0.001]} />
        <meshStandardMaterial color="#c9b48c" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0.003]}>
        <boxGeometry args={[0.003, h, 0.001]} />
        <meshStandardMaterial color="#a0522d" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0.003]}>
        <boxGeometry args={[w, 0.003, 0.001]} />
        <meshStandardMaterial color="#a0522d" roughness={1} />
      </mesh>
    </group>
  )
}

function StreakSign({ n }: { n: number }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 64
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#f4efe6'
    ctx.fillRect(0, 0, 64, 64)
    ctx.fillStyle = '#332b24'
    ctx.font = '700 36px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(n), 32, 36)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [n])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group position={[0.05, 0.08, 0.02]} rotation={[0, -0.2, 0]}>
      <mesh>
        <boxGeometry args={[0.04, 0.04, 0.003]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
    </group>
  )
}

function ShelfSparkles({ height }: { height: number }) {
  const tex = sparkleTexture()
  return (
    <sprite position={[0, height * 0.9, 0]} scale={[0.04, 0.04, 1]}>
      <spriteMaterial map={tex} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

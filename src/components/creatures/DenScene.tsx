import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Mood, Pet, Stage } from '#/lib/creatures/creature'
import type { SpeciesId, Tier } from '#/lib/creatures/species'
import type { DenSlot, HabitatId, OutfitSlot } from '#/lib/creatures/shop'
import { WalkingPets } from './WalkingPets'
import { DragFeed } from './DragFeed'
import { skyAt, weatherAt } from '#/lib/creatures/weather'
import { CURRENT_RANGE, GENTLE_RANGE, GENTLE_WALK, HOP, WALK, gentleTarget, isHopper, pickCurrentRoam, roamTarget } from '#/lib/creatures/denRoam'
import type { RoamRange, RoamState } from '#/lib/creatures/denRoam'
import { bedTopAt, clearTarget, clearanceFor, denFootprints, insideAny, offBed, pushOutOf, stepAround } from '#/lib/creatures/denProps'
import { playPlace, playingAt } from '#/lib/creatures/denPlay'
import type { PetLike } from '#/lib/creatures/personality'
import { localDay } from '#/lib/library'
import { stepPlay } from './denPlayMove'
import { creatureFor, eyeOpen, headTilt, rigOf, usePageVisible } from './pose'
import { animalRigOf, poseAnimal } from './animalPose'
import { SPARKLE_SPOTS, glowTex, makeEgg, sparkleTexture } from './eggModel'
import type { Rig } from './pose'
import type { CreatureQuality } from './model'
import {
  DEN_CAMERA,
  DEN_FILL,
  DEN_FOV,
  DEN_LOOK,
  DEN_SPOTS,
  DEN_VIEW_H,
  HABITAT_BACK,
  buildBowl,
  denBed,
  denItem,
  denRoom,
  denRug,
  dressCreature,
  seatYOf,
} from './shopModels'

/**
 * The den (T-0029 Design §5): a cosy corner seen about 10° from above and ¾
 * turned, a rug, a gold cushion where the creature (or the welcome egg) sits
 * and a small food bowl with one 3D cookie per 5 🍪 up to 5. Also the crack
 * of the welcome egg (§3c) and the reactions to a feed (§5) and a level-up (§6).
 *
 * How much moves (§12): on a phone only breathing and blinking, rendered on
 * demand about 20 times a second, `low` quality, no shadow maps; on a computer
 * also a look to the side now and then and the egg's rocking, 60 fps, shadows;
 * with reduce motion nothing idles. It stops (`frameloop="never"`) when the
 * page is hidden or `paused` (the book panel or a sheet over it); leaving the
 * tab unmounts it.
 */

export type DenShows =
  | { kind: 'egg'; tier?: Tier }
  | { kind: 'crack'; species: SpeciesId; shiny: boolean; tier?: Tier }
  | { kind: 'creature'; species: SpeciesId; shiny: boolean; stage: Stage; mood: Mood | null }

/** What she bought for the den (T-0031): the habitat and what stands in each spot. */
export interface DenSetup {
  habitat: HabitatId
  placed: Partial<Record<DenSlot, string>>
}

/** A tap reaction: a new `n` starts it again. */
export interface Reaction {
  kind: 'feed' | 'levelup' | 'trick' | 'pet'
  n: number
  /** which trick when `kind === 'trick'` */
  trick?: string
}

interface Props {
  shows: DenShows
  /** cookies in the bowl */
  cookies: number
  phone: boolean
  reduce: boolean
  /** something is over the den (the book panel, a sheet) */
  paused?: boolean
  reaction?: Reaction | null
  /** the crack has played (or faded) */
  onCrackDone?: () => void
  /** what the creature wears, per slot (T-0031) */
  dress?: Partial<Record<OutfitSlot, string>>
  /** the habitat and the den's spots (T-0031) */
  den?: DenSetup
  /** the device clock, for the window's sky and weather (a test clock in a test) */
  now?: Date
  /** every pet she has — for the desktop den's roaming extras (T-0032 §4) */
  pets?: readonly Pet[]
  /** the current pet (shown on the cushion) — the others roam the floor */
  currentPetId?: string | null
  /** what each pet wears (T-0031 §7), keyed by pet id */
  dressOf?: (petId: string) => Partial<Record<OutfitSlot, string>>
  /** drag-to-feed landing on a pet — same call as the Feed button (T-0032 §6b) */
  onFeed?: (petId: string) => void
  /** tap on a pet — pet reaction (T-0032 §6a) */
  onTap?: (pet: Pet) => void
  /**
   * The current pet roams the den too (T-0046, D-0040): freely on a computer, a
   * short gentle wander now and then on a phone. Off during a hatch, a crack, a
   * reveal and the Shop's preview, where the creature is a picture, not a pet at
   * home. Reduce motion keeps it on the cushion whatever this says.
   */
  roamCurrent?: boolean
}

/** Share of the canvas height a creature fills, per stage (Design §5), before the 10 % pull-back of T-0031. */
const FILL: Record<Stage, number> = DEN_FILL
const FOV = DEN_FOV
const VIEW_H = DEN_VIEW_H
const LOOK = DEN_LOOK
const CAMERA = DEN_CAMERA
const NO_DEN: DenSetup = { habitat: 'cosy', placed: {} }
// The den's floor, where a roaming pet stands, is `FLOOR_Y` in denProps.ts (T-0032 Design §3).
// Where the creature and the egg sit (world y): each bed has its own, from `seatYOf` in
// shopModels.ts. The gold cushion is 0.18, the cloud cushion 0.22, the basket bed 0.14
// (review 2026-11-23; closes backlog F14).

export function DenScene({ shows, cookies, phone, reduce, paused, reaction, onCrackDone, dress, den = NO_DEN, now, pets, currentPetId, dressOf, onFeed, onTap, roamCurrent }: Props) {
  const visible = usePageVisible()
  // one seed per mount, so the den isn't choreographed between sessions but doesn't re-roll while she watches
  const session = useRef(Math.floor((now?.getTime() ?? Date.now()) / 60_000)).current
  const q: CreatureQuality = phone ? 'low' : 'high'
  const wall = HABITAT_BACK[den.habitat]
  // the clock is read per render: the page re-renders every minute (moods), so the sky follows
  const clock = now ?? new Date()
  const sky = skyAt(clock)
  const weather = weatherAt(clock)
  const stopped = paused || !visible
  // a phone or reduce motion: render on demand (the idle asks for frames itself); a computer: every frame
  const frameloop = stopped ? 'never' : phone || reduce ? 'demand' : 'always'
  // her pets play together (Hanna, 3 Dec 2026): on a computer, where they walk the den, never with
  // reduce motion; the pet on the cushion joins in only while it may roam
  const today = localDay(clock)
  const players = useMemo(
    () => (phone || reduce || !pets || pets.length < 2 || !dressOf ? undefined : pets.filter((p) => p.id !== currentPetId || (roamCurrent && shows.kind === 'creature'))),
    [phone, reduce, pets, dressOf, currentPetId, roamCurrent, shows.kind],
  )
  return (
    <Canvas
      className="den-canvas"
      aria-hidden="true"
      tabIndex={-1}
      frameloop={frameloop}
      shadows={!phone}
      dpr={phone ? [1, 1.5] : [1, 2]}
      camera={{ fov: FOV, position: CAMERA, near: 0.1, far: 30 }}
      gl={{ antialias: !phone, toneMapping: THREE.ACESFilmicToneMapping }}
      style={{ background: wall }}
    >
      <LookAt />
      <color attach="background" args={[wall]} />
      <hemisphereLight args={['#ffe8cc', '#4a2f1e', 1.3]} />
      <ambientLight intensity={0.55} color="#ffdcb4" />
      <directionalLight
        position={[-2.5, 4, 3]}
        intensity={2.2}
        color="#ffdcae"
        castShadow={!phone}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <directionalLight position={[0, 3, -4]} intensity={0.5} color="#fff3e0" />
      <Room habitat={den.habitat} q={q} phone={phone} />
      <Spots placed={den.placed} q={q} sky={sky} weather={weather} moving={!phone && !reduce} reduce={reduce} />
      <Bowl cookies={cookies} q={q} />
      {shows.kind === 'egg' && <Egg key={shows.tier ?? 'common'} tier={shows.tier ?? 'common'} phone={phone} rock={!phone && !reduce} seat={seatYOf(den.placed.bed)} />}
      {shows.kind === 'crack' && (
        <Crack
          key={`${shows.species}|${shows.tier ?? 'common'}`}
          species={shows.species}
          shiny={shows.shiny}
          tier={shows.tier ?? 'common'}
          phone={phone}
          reduce={reduce}
          seat={seatYOf(den.placed.bed)}
          onDone={onCrackDone}
        />
      )}
      {shows.kind === 'creature' && (
        <Creature
          key={`${shows.species}|${shows.stage}|${shows.shiny}`}
          species={shows.species}
          shiny={shows.shiny}
          stage={shows.stage}
          mood={shows.mood}
          phone={phone}
          reduce={reduce}
          reaction={reaction ?? null}
          dress={dress}
          seat={seatYOf(den.placed.bed)}
          placed={den.placed}
          petId={currentPetId ?? null}
          roam={!!roamCurrent && !!currentPetId}
          session={session}
          players={players}
          today={today}
          onTap={() => currentPetId && pets && onTap?.(pets.find((p) => p.id === currentPetId)!)}
        />
      )}
      {/* roaming secondary pets on desktop only (T-0032 §4) */}
      {!phone && !reduce && pets && pets.length > 1 && dressOf && (
        <WalkingPets
          pets={pets.filter((p) => p.id !== currentPetId)}
          dressOf={dressOf}
          placed={den.placed}
          session={session}
          onTap={onTap}
          onFeed={(p) => onFeed?.(p.id)}
          players={players}
          today={today}
        />
      )}
      {/* drag-to-feed: a cookie lifts from the bowl and follows the pointer */}
      {onFeed && <DragFeed cookies={cookies} onFeed={onFeed} disabled={phone && (!pets || pets.length === 0)} />}
      {(phone || reduce) && !stopped && <Idle on={!reduce} />}
    </Canvas>
  )
}

function LookAt() {
  const { camera } = useThree()
  useLayoutEffect(() => {
    camera.lookAt(LOOK)
  }, [camera])
  return null
}

/** On demand: asks for about 20 frames a second while the idle may move (a phone without reduce motion). */
function Idle({ on }: { on: boolean }) {
  const { invalidate } = useThree()
  useEffect(() => {
    invalidate()
    if (!on) return
    const t = setInterval(() => invalidate(), 50)
    return () => clearInterval(t)
  }, [invalidate, on])
  return null
}

/**
 * The corner in her habitat (T-0031 §9; the Cosy den is T-0029's): walls, floor and the habitat's
 * props, and on a phone a soft dark disc that fakes the creature's shadow. Built once per habitat.
 */
function Room({ habitat, q, phone }: { habitat: HabitatId; q: CreatureQuality; phone: boolean }) {
  const room = useMemo(() => denRoom(habitat, q), [habitat, q])
  return (
    <group>
      <primitive object={room} />
      {phone && (
        <mesh position={[0.04, 0.014, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.62, 32]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/**
 * The six spots (T-0031 §8): the bed (T-0029's gold cushion unless she placed one), the rug (the
 * plum one unless she placed one), the wall, the two corners and the toy. A new item fades in
 * (here: grows from 90 % in 200 ms; at once with reduce motion).
 */
function Spots({
  placed,
  q,
  sky,
  weather,
  moving,
  reduce,
}: {
  placed: Partial<Record<DenSlot, string>>
  q: CreatureQuality
  sky: ReturnType<typeof skyAt>
  weather: ReturnType<typeof weatherAt>
  moving: boolean
  reduce: boolean
}) {
  return (
    <>
      <Spot key={`bed|${placed.bed ?? '-'}`} slot="bed" id={placed.bed} q={q} reduce={reduce} />
      <Spot key={`rug|${placed.rug ?? '-'}`} slot="rug" id={placed.rug} q={q} reduce={reduce} />
      {(['wall', 'left', 'right', 'toy'] as const).map((slot) =>
        placed[slot] ? (
          <Spot key={`${slot}|${placed[slot]}`} slot={slot} id={placed[slot]} q={q} sky={sky} weather={weather} moving={moving} reduce={reduce} />
        ) : null,
      )}
    </>
  )
}

function Spot({
  slot,
  id,
  q,
  sky,
  weather,
  moving = false,
  reduce,
}: {
  slot: DenSlot
  id?: string
  q: CreatureQuality
  sky?: ReturnType<typeof skyAt>
  weather?: ReturnType<typeof weatherAt>
  moving?: boolean
  reduce: boolean
}) {
  const g = useMemo(() => {
    if (!id) return slot === 'bed' ? denBed(q) : denRug(q)
    return denItem(id, q, { sky, weather, moving })
  }, [id, slot, q, sky, weather, moving])
  const holder = useRef<THREE.Group>(null)
  const start = useRef<number | null>(null)
  const { invalidate } = useThree()
  // only items she placed grow in; the den's own cushion and rug are just there
  const grow = !!id && !reduce
  useFrame(({ clock }) => {
    const h = holder.current
    if (!h) return
    if (grow) {
      if (start.current === null) start.current = clock.elapsedTime
      const k = Math.min(1, (clock.elapsedTime - start.current) / 0.2)
      h.scale.setScalar(0.9 + 0.1 * k)
      if (k < 1) invalidate()
    }
    if (!moving) return
    // on a computer the weather falls or drifts and the fairy lights twinkle slowly (Design §8)
    const t = clock.elapsedTime
    g.traverse((o) => {
      const pts = o as THREE.Points
      if (pts.isPoints && pts.userData.moving) {
        const pos = pts.geometry.attributes.position as THREE.BufferAttribute
        const { bottom, top, width, kind, archTop, archR } = pts.userData as { bottom: number; top: number; width: number; kind: string; archTop: number; archR: number }
        const speed = kind === 'rain' ? 0.5 : 0.08
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - speed / 60
          let x = pos.getX(i)
          if (y < bottom) y = top
          // after wrapping to the top, keep inside the arched pane (review 2026-11-23)
          const dy = y - archTop
          if (dy > 0) {
            const limit = Math.sqrt(Math.max(0, archR * archR * 0.9 - dy * dy))
            if (x > limit) x = limit
            else if (x < -limit) x = -limit
          }
          if (kind === 'snow') x = Math.max(-width / 2, Math.min(width / 2, x + Math.sin(t + i) * 0.0004))
          pos.setY(i, y)
          pos.setX(i, x)
        }
        pos.needsUpdate = true
      }
      const m = o as THREE.Mesh
      if (m.isMesh && m.userData.twinkle) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 1.3)
    })
  })
  return (
    <group ref={holder} position={DEN_SPOTS[slot]} scale={grow ? 0.9 : 1}>
      <primitive object={g} />
    </group>
  )
}

/** The wooden food bowl beside the cushion, with one cookie per 5 🍪 up to 5 (none at 0 or below). */
function Bowl({ cookies, q }: { cookies: number; q: CreatureQuality }) {
  const n = Math.max(0, Math.min(5, Math.ceil(cookies / 5)))
  const bowl = useMemo(() => buildBowl(n * 5, q), [n, q])
  return <primitive object={bowl} />
}

// ---- the egg ------------------------------------------------------------------------------

/** The egg on the cushion: tilted 6°; on a computer it rocks ±4° for 0.8 s about every 6 s. */
function Egg({ tier, phone, rock, seat }: { tier: Tier; phone: boolean; rock: boolean; seat: number }) {
  const g = useRef<THREE.Group>(null)
  const egg = useMemo(() => makeEgg(tier, phone), [tier, phone])
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime % 6
    const r = rock && t < 0.8 ? Math.sin((t / 0.8) * Math.PI * 2) * ((4 * Math.PI) / 180) : 0
    g.current.rotation.z = (6 * Math.PI) / 180 + r
  })
  return (
    <group position={[0, seat, 0]}>
      <group ref={g} rotation={[0, 0, (6 * Math.PI) / 180]}>
        <primitive object={egg.root} />
      </group>
    </group>
  )
}

// ---- the crack ----------------------------------------------------------------------------

const WOBBLE = 0.9
const SPLIT = 0.4
const POP = 0.3
/** the egg is shown big while it cracks */
const BIG = 1.7

/**
 * The crack (Design §3c), on her tap only: the egg wobbles three times
 * (0.9 s), splits in two halves that tip away (0.4 s) and the baby pops up
 * (0.6 → 1 in 0.3 s, a small overshoot). With reduce motion a 200 ms
 * cross-fade from egg to baby.
 */
function Crack({
  species,
  shiny,
  tier,
  phone,
  reduce,
  seat,
  onDone,
}: {
  species: SpeciesId
  shiny: boolean
  tier: Tier
  phone: boolean
  reduce: boolean
  seat: number
  onDone?: () => void
}) {
  const egg = useRef<THREE.Group>(null)
  const parts = useMemo(() => makeEgg(tier, phone), [tier, phone])
  const topHalf = useRef<THREE.Group>(parts.top)
  const bottomHalf = useRef<THREE.Group>(parts.bottom)
  const baby = useRef<THREE.Group>(null)
  const glow = useRef<THREE.Sprite>(null)
  const ring = useRef<THREE.Group>(null)
  // rarity in the moment (T-0030 Design §3): a glow for rare and up, also a ring of sparkles for epic and up
  const glows = tier === 'rare' || tier === 'very rare' || tier === 'epic' || tier === 'legendary'
  const rings = tier === 'epic' || tier === 'legendary'
  const start = useRef<number | null>(null)
  const done = useRef(false)
  const { invalidate } = useThree()
  const rig = useMemo(() => rigOf(creatureFor(species, 'baby', shiny, phone ? 'low' : 'high')), [species, shiny, phone])
  const scale = (FILL.baby * VIEW_H) / rig.height
  const fade = 0.2
  const total = reduce ? fade : WOBBLE + SPLIT + POP

  useFrame(({ clock }) => {
    if (start.current === null) start.current = clock.elapsedTime
    const t = clock.elapsedTime - start.current
    if (egg.current && topHalf.current && bottomHalf.current && baby.current) {
      if (reduce) {
        const k = Math.min(1, t / fade)
        setOpacity(egg.current, 1 - k)
        setOpacity(baby.current, k)
        baby.current.scale.setScalar(scale)
      } else {
        // wobble three times
        const w = Math.min(t, WOBBLE)
        egg.current.rotation.z = t < WOBBLE ? Math.sin((w / WOBBLE) * Math.PI * 6) * 0.18 * (1 - w / WOBBLE / 2) : 0
        // split: the halves tip away and fade
        const s = Math.max(0, Math.min(1, (t - WOBBLE) / SPLIT))
        topHalf.current.position.set(-0.12 * s, 0.1 * s, 0)
        topHalf.current.rotation.z = 0.9 * s
        bottomHalf.current.position.set(0.1 * s, 0, 0)
        bottomHalf.current.rotation.z = -0.5 * s
        setOpacity(egg.current, 1 - Math.max(0, (t - WOBBLE - SPLIT * 0.5) / (SPLIT * 0.5 + POP)))
        // the baby pops up with a small overshoot
        const p = Math.max(0, Math.min(1, (t - WOBBLE - SPLIT * 0.6) / POP))
        const over = p < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - p, 3)) + Math.sin(p * Math.PI) * 0.12 : 1
        baby.current.visible = p > 0
        baby.current.scale.setScalar(scale * over)
        // the glow behind the baby while it pops (0.6 s), the ring drifting out and fading (1 s)
        const g = t - WOBBLE - SPLIT * 0.6
        if (glow.current) {
          const k = g < 0 ? 0 : g < 0.6 ? Math.sin((g / 0.6) * Math.PI) : 0
          glow.current.visible = k > 0
          glow.current.material.opacity = k
        }
        if (ring.current) {
          const k = g < 0 ? -1 : g
          ring.current.visible = k >= 0 && k < 1
          ring.current.children.forEach((child, i) => {
            const an = (i / 12) * Math.PI * 2
            const r = 0.25 + 0.55 * Math.max(0, k)
            child.position.set(Math.cos(an) * r, 0.35 + Math.sin(an) * r * 0.6, 0.2)
            ;((child as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - k)
          })
        }
      }
    }
    if (t < total + 0.05) invalidate()
    else if (!done.current) {
      done.current = true
      onDone?.()
    }
  })

  return (
    <group position={[0, seat, 0]}>
      <group ref={egg} scale={BIG}>
        <primitive object={parts.root} />
      </group>
      {glows && !reduce && (
        <sprite ref={glow} position={[0, 0.32, -0.25]} scale={[1.1, 1.1, 1]} visible={false}>
          <spriteMaterial map={glowTex()} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </sprite>
      )}
      {rings && !reduce && (
        <group ref={ring} visible={false}>
          {Array.from({ length: 12 }, (_, i) => (
            <sprite key={i} scale={[0.07, 0.07, 1]}>
              <spriteMaterial map={sparkleTexture()} transparent opacity={0} depthWrite={false} toneMapped={false} />
            </sprite>
          ))}
        </group>
      )}
      <group ref={baby} visible={reduce} scale={reduce ? scale : scale * 0.6}>
        <primitive object={rig.root} />
        {shiny && <Sparkles height={rig.height} twinkle={false} />}
      </group>
    </group>
  )
}

function setOpacity(obj: THREE.Object3D, opacity: number) {
  obj.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined
    if (!m || !(o as THREE.Mesh).isMesh) return
    // the creature's materials are shared: give this mesh its own copy the first time
    if (!o.userData.ownMaterial) {
      ;(o as THREE.Mesh).material = m.clone()
      o.userData.ownMaterial = true
    }
    const own = (o as THREE.Mesh).material as THREE.Material
    own.transparent = opacity < 1
    own.opacity = Math.max(0, opacity)
  })
  obj.visible = opacity > 0.001
}

// ---- the creature -------------------------------------------------------------------------

const OUTFIT_KEYS: readonly OutfitSlot[] = ['head', 'face', 'neck', 'back']

/** Seconds a feed reaction lasts: the happy squint (^ ^). */
const HAPPY = 0.8

/**
 * The creature on its cushion, ¾ turned toward her (the camera does the
 * turning), at its stage's size. Idle: breathing (body scale y ±1.5 %, 4 s; 6 s
 * with a mood) and a blink every 4–7 s; on a computer a small look to the side
 * about every 8 s. A mood squashes the eyes and tips the head (Design §7).
 */
function Creature({
  species,
  shiny,
  stage,
  mood,
  phone,
  reduce,
  reaction,
  dress,
  seat,
  placed,
  petId,
  roam = false,
  session = 0,
  players,
  today,
  onTap,
}: {
  species: SpeciesId
  shiny: boolean
  stage: Stage
  mood: Mood | null
  phone: boolean
  reduce: boolean
  reaction: Reaction | null
  dress?: Partial<Record<OutfitSlot, string>>
  seat: number
  /** what stands in the den's spots, so the walk can keep out of it (T-0050, D-0043) */
  placed?: Partial<Record<DenSlot, string>>
  petId?: string | null
  /** this pet roams the den (T-0046, D-0040); never with reduce motion */
  roam?: boolean
  /** the den's seed for this session, so the walk isn't choreographed */
  session?: number
  /** the pets that may play together (denPlay.ts) and today; left out: no games */
  players?: readonly PetLike[]
  today?: string
  onTap?: () => void
}) {
  const q: CreatureQuality = phone ? 'low' : 'high'
  const rig = useMemo<Rig>(() => rigOf(creatureFor(species, stage, shiny, q)), [species, stage, shiny, q])
  // the red fox and the capybara sit, walk and sleep like the real animals (T-0148, D-0114)
  const animal = useMemo(() => animalRigOf(species, stage, rig.root), [rig, species, stage])
  // outfits on their anchors (T-0031 §7): a new piece pops in (0.8 → 1 in 200 ms; none with reduce motion)
  const dressKey = OUTFIT_KEYS.map((s) => dress?.[s] ?? '').join('|')
  const wore = useRef<Partial<Record<OutfitSlot, string>>>({})
  const pops = useRef<Array<{ m: THREE.Object3D; base: number; at: number | null }>>([])
  useLayoutEffect(() => {
    const before = wore.current
    const pieces = dressCreature(rig.root, dress ?? {}, q)
    wore.current = { ...(dress ?? {}) }
    if (!reduce)
      pops.current = pieces
        .filter((m) => before[m.userData.slot as OutfitSlot] !== dress?.[m.userData.slot as OutfitSlot])
        .map((m) => ({ m, base: m.scale.x, at: null }))
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, dressKey, q])
  const scale = (FILL[stage] * VIEW_H) / rig.height
  const holder = useRef<THREE.Group>(null)
  const { invalidate } = useThree()
  const blink = useRef({ next: 2 + Math.random() * 3 })
  const react = useRef<{ kind: Reaction['kind']; at: number | null } | null>(null)
  const seen = useRef<number | null>(reaction?.n ?? null)
  // roaming (T-0046 Design §2–§4): where the pet stands, which way it faces, and its clock
  const walking = roam && !reduce
  const hop = isHopper(species)
  // what it walks around, what it walks on, and how far its body keeps clear (T-0050, D-0043)
  const placedKey = (['bed', 'toy', 'left', 'right'] as const).map((s) => placed?.[s] ?? '').join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const props = useMemo(() => denFootprints(placed ?? {}), [placedKey])
  const clear = clearanceFor(FILL[stage] * VIEW_H)
  const range: RoamRange = phone ? GENTLE_RANGE : CURRENT_RANGE
  const roamState = useRef<{ s: RoamState; until: number; target: THREE.Vector3; counter: number } | null>(null)
  const pos = useRef(new THREE.Vector3(0, 0, 0))
  const facing = useRef(0)
  const lift = useRef(seat)
  /** seconds spent frozen by a reaction: the state clock pauses with the walk (D-0040 guidance) */
  const frozen = useRef(0)

  useEffect(() => {
    if (!reaction || reaction.n === seen.current) return
    seen.current = reaction.n
    react.current = { kind: reaction.kind, at: null }
    invalidate()
  }, [reaction, invalidate])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const d = Math.min(dt, 0.1)
    const tilt = headTilt(mood)
    const idle = !reduce
    /** the trick's own turn, added on top of the way the pet faces (T-0046 §5) */
    let spin = 0
    let flip = 0
    // breathing (+2 % y when happy, T-0032 Design §7)
    if (rig.body) {
      const period = mood ? 6 : 4
      const b = idle ? 1 + 0.015 * Math.sin((t / period) * Math.PI * 2) : 1
      const happy = mood === 'happy' ? 1.02 : 1
      rig.body.scale.set(rig.base.body.x, rig.base.body.y * b * happy, rig.base.body.z)
      // sleepy: small body sway; otherwise reset rotation.z
      rig.body.rotation.z = mood === 'sleepy' ? Math.sin((t / 2.5) * Math.PI * 2) * 0.035 : 0
    }
    /** the bow's forward tip of the body (a trick) */
    let bowX = 0
    /** the wave's raised front paw (a trick) */
    let paw: { x: number; z: number } | undefined
    // missing-you: arms down along the sides (T-0032 §7); other moods: natural rest
    if (mood === 'missing' && !animal) {
      const armL = rig.root.getObjectByName('part:armL')
      const armR = rig.root.getObjectByName('part:armR')
      if (armL) armL.rotation.set(0, 0, 0)
      if (armR) armR.rotation.set(0, 0, 0)
    }
    // eyes: the mood's opening, a blink now and then, a happy squint after a feed
    let open = eyeOpen(mood)
    if (mood === 'happy') open = Math.min(open, 0.75)
    // the capybara's own slow blink replaces the quick one (T-0148 §4.3)
    if (idle && t >= blink.current.next && !animal?.spec.idle.slowBlink) {
      if (t < blink.current.next + 0.15) open = Math.min(open, 0.1)
      else blink.current.next = t + 4 + Math.random() * 3
    }
    let bob = 0
    // trick animations (T-0032 §5b): wave, spin, somersault, bow, toy
    const r = react.current
    if (r) {
      if (r.at === null) r.at = t
      const k = t - r.at
      const tr = (r as { trick?: string }).trick ?? ''
      if (r.kind === 'trick' && !reduce) {
        if (tr === 'wave' && k < 1.0) {
          const armR = rig.root.getObjectByName('part:armR')
          if (armR) {
            armR.rotation.x = -1.2
            armR.rotation.z = Math.sin((k / 1.0) * Math.PI * 4) * 0.6
            paw = { x: armR.rotation.x, z: armR.rotation.z }
          }
          invalidate()
        } else if (tr === 'spin' && k < 0.9) {
          spin = (k / 0.9) * Math.PI * 2
          bob = Math.sin((k / 0.9) * Math.PI) * 0.06
          invalidate()
        } else if (tr === 'somersault' && k < 1.0) {
          flip = (k / 1.0) * Math.PI * 2
          bob = Math.sin((k / 1.0) * Math.PI) * 0.09
          invalidate()
        } else if ((tr === 'bow' || tr.startsWith('toy:')) && k < 0.7) {
          bowX = Math.sin((k / 0.7) * Math.PI) * 0.5
          invalidate()
        } else if (k >= 1.1) {
          react.current = null
        } else {
          invalidate()
        }
      } else if (k < HAPPY) {
        open = Math.min(open, 0.35)
        // a bob (a bigger one for a level-up); none with reduce motion
        if (!reduce && k < 0.5) bob = Math.sin((k / 0.5) * Math.PI) * (r.kind === 'levelup' ? 0.12 : 0.06)
        invalidate()
      } else react.current = null
    }
    if (rig.eyes) rig.eyes.scale.set(rig.base.eyes.x, rig.base.eyes.y * open, rig.base.eyes.z)
    // head: the mood's tilt; on a computer a small look to the side about every 8 s
    if (rig.head) {
      const c = t % 8
      const look = idle && !phone && !mood && c > 6 ? Math.sin(((c - 6) / 2) * Math.PI) * 0.3 : 0
      rig.head.rotation.set(rig.base.head.x + tilt.x, rig.base.head.y + look, rig.base.head.z + tilt.z)
    }
    // ---- roaming (T-0046 Design §2–§5, D-0040) ----
    let stepping = false
    // playing with another pet (denPlay.ts, Hanna 3 Dec 2026): on the den's own clock, so both play in step
    const playing = walking && players && today && petId && !react.current ? playingAt(players, today, petId, t) : null
    const place = playing ? playPlace(playing.m, petId!, playing.k) : null
    let asleep = false
    let waving = false
    if (walking && place) {
      const step = stepPlay(pos.current, facing, place, hop ? HOP : WALK, d)
      stepping = step.moved
      asleep = place.pose === 'sleep' && step.there
      waving = place.pose === 'wave' && step.there
      lift.current = bedTopAt(Math.hypot(pos.current.x - props.bed.x, pos.current.z - props.bed.z), seat, props.bed.r)
      if (!animal) {
        const armL = rig.root.getObjectByName('part:armL')
        const armR = rig.root.getObjectByName('part:armR')
        const ease = 1 - Math.min(1, 6 * d)
        if (armL) armL.rotation.x = stepping ? Math.sin(t * Math.PI * 6) * 0.4 : armL.rotation.x * ease
        if (armR && waving) armR.rotation.set(-1.2, armR.rotation.y, Math.sin(t * Math.PI * 4) * 0.6)
        else if (armR) {
          armR.rotation.x = stepping ? -Math.sin(t * Math.PI * 6) * 0.4 : armR.rotation.x * ease
          armR.rotation.z *= ease
        }
      }
      if (stepping) bob += hop ? 0.04 * Math.abs(Math.sin(t * Math.PI * 3)) : 0.015 * Math.abs(Math.sin(t * Math.PI * 5))
      if (asleep && rig.eyes) rig.eyes.scale.y = rig.base.eyes.y * 0.05
      if (rig.head && asleep) rig.head.rotation.x = rig.base.head.x + 0.25
      if (rig.head && waving) rig.head.rotation.z = rig.base.head.z + Math.sin(t * Math.PI * 2) * 0.12
    } else if (walking) {
      // a reaction (pet, feed, level-up, trick) freezes the walk and its clock
      const busy = react.current !== null
      if (busy) frozen.current += d
      const now = t - frozen.current
      let s = roamState.current
      if (!s || now > s.until) {
        const counter = (s?.counter ?? 0) + 1
        const pick = pickCurrentRoam(
          { petId: petId ?? 'current', session, phone, reduce, current: true, toyFree: false, pairFree: false, mood, hour: new Date().getHours() },
          counter,
        )
        // `cushion` and `sleep` walk home to the middle of the bed; `rest` stays where it is.
        // A wander's target is repaired against the den's props (T-0050, D-0043): off the bed
        // when there is floor to go to, and always outside the bowl and the toys.
        let go: { x: number; z: number }
        if (pick.state === 'roam') {
          const seeded = phone ? gentleTarget(petId ?? 'current', session, counter) : roamTarget(petId ?? 'current', session, counter, range)
          const off = offBed(seeded.x, seeded.z, props.bed, clear, props.hard, range)
          go = clearTarget(off.x, off.z, props.hard, clear, range)
        } else if (pick.state === 'rest') {
          go = { x: pos.current.x, z: pos.current.z }
        } else {
          go = { x: props.bed.x, z: props.bed.z }
        }
        roamState.current = s = { s: pick.state, until: now + pick.secs, target: new THREE.Vector3(go.x, 0, go.z), counter }
        invalidate()
      }
      if (!busy) {
        const speed = phone ? GENTLE_WALK : hop ? HOP : WALK
        // she placed a toy where the pet stands: ease it out at its own walking speed
        if (insideAny(pos.current.x, pos.current.z, props.hard, clear)) {
          const free = pushOutOf(pos.current.x, pos.current.z, props.hard, clear, speed * d)
          pos.current.x = free.x
          pos.current.z = free.z
          stepping = true
        }
        const dx = s.target.x - pos.current.x
        const dz = s.target.z - pos.current.z
        const dist = Math.sqrt(dx * dx + dz * dz)
        if (dist > 0.02) {
          // the step walks round a prop instead of through it (D-0043 §2)
          const next = stepAround({ x: pos.current.x, z: pos.current.z }, { x: s.target.x, z: s.target.z }, Math.min(dist, speed * d), props.hard, clear)
          const wentX = next.x - pos.current.x
          const wentZ = next.z - pos.current.z
          pos.current.x = next.x
          pos.current.z = next.z
          if (Math.hypot(wentX, wentZ) > 1e-5) {
            const want = Math.atan2(wentX, wentZ)
            const diff = THREE.MathUtils.euclideanModulo(want - facing.current + Math.PI, Math.PI * 2) - Math.PI
            facing.current += diff * Math.min(1, 8 * d)
            stepping = true
          }
        } else if (!stepping) {
          // standing: turn smoothly back to the ¾ view she knows
          facing.current += (0 - facing.current) * Math.min(1, 4 * d)
        }
      }
      // the bed is walked on, not through: the pet's height is the bed's own top under it, so it
      // climbs onto its cushion and down off it again and its feet are never swallowed (D-0043 §3)
      lift.current = bedTopAt(Math.hypot(pos.current.x - props.bed.x, pos.current.z - props.bed.z), seat, props.bed.r)
      if (animal) {
        // the fox and the capybara: their own gait, played by `poseAnimal` below
      } else if (stepping) {
        // arm swing and a hop or a body bob, as `WalkingPets` does (T-0032 §4b)
        const armL = rig.root.getObjectByName('part:armL')
        const armR = rig.root.getObjectByName('part:armR')
        if (armL) armL.rotation.x = Math.sin(t * Math.PI * 4) * 0.3
        if (armR) armR.rotation.x = -Math.sin(t * Math.PI * 4) * 0.3
        bob += hop ? 0.04 * Math.sin(((t * 2) % 1) * Math.PI) : 0.015 * Math.sin(t * Math.PI * 4)
      } else if (mood !== 'missing') {
        const armL = rig.root.getObjectByName('part:armL')
        const armR = rig.root.getObjectByName('part:armR')
        if (armL) armL.rotation.x *= 1 - Math.min(1, 6 * d)
        if (armR) armR.rotation.x *= 1 - Math.min(1, 6 * d)
      }
      // no invalidate per frame: on a phone the den is `demand` and the `Idle` ticker already
      // asks for ~20 frames a second — a walking pet moves on those, it never asks for more
      // (D-0040 §6, T-0046 Build notes).
    }
    if (rig.body && !animal) rig.body.rotation.x = bowX
    if (animal) {
      // sit (also for every reaction and trick), walk while stepping, sleep on the bed when
      // the den picks `sleep` and it has got there (Design §3.3, §4.3, §5)
      const st = roamState.current
      const home = st ? Math.hypot(st.target.x - pos.current.x, st.target.z - pos.current.z) <= 0.02 : false
      const pose = react.current ? 'sit' : stepping ? 'walk' : asleep || (walking && !place && st?.s === 'sleep' && home) ? 'sleep' : 'sit'
      if (waving && !paw) paw = { x: -1.1, z: Math.sin(t * Math.PI * 4) * 0.5 }
      const out = poseAnimal(animal, { t, dt: d, pose, stepping, idle, phone, reduce, paw, bodyExtra: { x: bowX, z: rig.body?.rotation.z ?? 0 } }, rig.base)
      bob += out.bob
      if (rig.eyes) {
        const shut = pose === 'sleep' ? 0.05 : (out.blink ?? 1)
        if (shut < 1) rig.eyes.scale.y = Math.min(rig.eyes.scale.y, rig.base.eyes.y * shut)
      }
    }
    if (holder.current) {
      holder.current.position.set(pos.current.x, (walking ? lift.current : seat) + bob * scale, pos.current.z)
      holder.current.rotation.y = facing.current + spin
      holder.current.rotation.x = flip
    }
    if (pops.current.length) {
      for (const p of pops.current) {
        if (p.at === null) p.at = t
        const k = Math.min(1, (t - p.at) / 0.2)
        p.m.scale.setScalar(p.base * (0.8 + 0.2 * k))
      }
      pops.current = pops.current.filter((p) => t - (p.at ?? t) < 0.2)
      invalidate()
    }
  })

  return (
    <group
      ref={holder}
      position={[0, seat, 0]}
      scale={scale}
      userData={{ isPet: !!petId, petId: petId ?? undefined }}
      onPointerDown={(e) => {
        e.stopPropagation()
        onTap?.()
      }}
    >
      <primitive object={rig.root} />
      {shiny && <Sparkles height={rig.height} twinkle={!phone && !reduce} />}
    </group>
  )
}

/** An egg standing still (the dashboard block's picture): 0.55 model units tall, tilted 6°. */
export function StillEgg({ phone, tier = 'common' }: { phone: boolean; tier?: Tier }) {
  const egg = useMemo(() => makeEgg(tier, phone), [tier, phone])
  return (
    <group rotation={[0, 0, (6 * Math.PI) / 180]}>
      <primitive object={egg.root} />
    </group>
  )
}

/**
 * The shiny sparkle (T-0030 Design §4): 8 tiny four-point stars in #f4d68c on a loose ring at head
 * and shoulder height. On a computer they twinkle (each in its own 2–3 s) and drift round once in
 * about 20 s; on a phone and with reduce motion they stand still at 70 %.
 */
function Sparkles({ height, twinkle }: { height: number; twinkle: boolean }) {
  const g = useRef<THREE.Group>(null)
  const tex = sparkleTexture()
  useFrame(({ clock }) => {
    if (!twinkle || !g.current) return
    const t = clock.elapsedTime
    g.current.rotation.y = (t / 20) * Math.PI * 2
    g.current.children.forEach((child, i) => {
      const period = 2 + (i % 3) * 0.5
      ;((child as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.65 + 0.35 * Math.sin((t / period) * Math.PI * 2 + i)
    })
  })
  const r = height * 0.55
  return (
    <group ref={g}>
      {SPARKLE_SPOTS.map((sp, i) => (
        <sprite
          key={i}
          position={[Math.cos(sp.angle) * r, sp.y * height, Math.sin(sp.angle) * r]}
          scale={[sp.size * height * 1.4, sp.size * height * 1.4, 1]}
        >
          <spriteMaterial map={tex} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  )
}

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { Pet, Stage } from '#/lib/creatures/creature'
import type { DenSlot, OutfitSlot } from '#/lib/creatures/shop'
import { creatureFor, eyeOpen, headTilt, rigOf } from './pose'
import { animalRigOf, poseAnimal } from './animalPose'
import type { Rig } from './pose'
import { DEN_FILL, DEN_VIEW_H, dressCreature } from './shopModels'
import { ROAM_RANGE, HOP, WALK, isHopper, pickRoam, roamTarget } from '#/lib/creatures/denRoam'
import type { RoamState } from '#/lib/creatures/denRoam'
import { FLOOR_Y, clearTarget, clearanceFor, denFootprints, insideAny, pushOutOf, stepAround } from '#/lib/creatures/denProps'
import type { Footprint } from '#/lib/creatures/denProps'
import { bedTopAt } from '#/lib/creatures/denProps'
import { playPlace, playingAt } from '#/lib/creatures/denPlay'
import type { PetLike } from '#/lib/creatures/personality'
import { stepPlay } from './denPlayMove'

/**
 * Secondary pets that roam the den on desktop (T-0032 Design §4). The current
 * pet keeps its cushion spot in `<Creature>`; these are her other pets.
 * Deterministic per `(petId, session)` so a re-render re-plays. No path finding,
 * but since T-0050 (D-0043) they do keep out of the den's props: the bed, the
 * bowl and whatever she placed. They never walk home to the bed, so for them it
 * is a plain keep-out rather than something to stand on.
 */

/**
 * How tall a roaming pet stands, in world units (T-0120): its own age's height on the
 * cushion, a little smaller so the floor doesn't crowd. Before this every roaming pet was
 * 0.3 whatever its age, so a baby on the cushion stood twice as tall as a grown pet passing by.
 */
const ROAM_SHARE = 0.6
export const roamHeight = (stage: Stage): number => DEN_FILL[stage] * DEN_VIEW_H * ROAM_SHARE

interface Props {
  pets: readonly Pet[]
  dressOf: (petId: string) => Partial<Record<OutfitSlot, string>>
  /** what stands in the den's spots, so the walk can keep out of it (T-0050, D-0043) */
  placed?: Partial<Record<DenSlot, string>>
  session: number
  /** called when a pet is tapped (pet-to-pet) */
  onTap?: (pet: Pet) => void
  /** called when a dragged cookie is dropped on a pet */
  onFeed?: (pet: Pet) => void
  /** the pets that may play together right now (Hanna, 3 Dec 2026: `denPlay.ts`), and today */
  players?: readonly PetLike[]
  today?: string
}

export function WalkingPets({ pets, dressOf, placed, session, onTap, onFeed, players, today }: Props) {
  // roaming positions and toy locks are shared; lift them to a single state
  const positions = useRef(new Map<string, THREE.Vector3>())
  // for these small pets the bed is a keep-out like any other prop (D-0043 §5)
  const placedKey = (['bed', 'toy', 'left', 'right'] as const).map((s) => placed?.[s] ?? '').join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { props, bed } = useMemo(() => {
    const f = denFootprints(placed ?? {})
    return { props: [...f.hard, { x: f.bed.x, z: f.bed.z, r: f.bed.r }] as Footprint[], bed: f.bed }
  }, [placedKey])
  return (
    <group name="walking-pets">
      {pets.map((p, i) => (
        <WalkingPet
          key={p.id}
          pet={p}
          dress={dressOf(p.id)}
          session={session + i}
          positions={positions}
          props={props}
          bed={bed}
          players={players}
          today={today}
          onTap={() => onTap?.(p)}
          onFeed={() => onFeed?.(p)}
        />
      ))}
    </group>
  )
}

function WalkingPet({
  pet,
  dress,
  session,
  positions,
  props,
  bed,
  players,
  today,
  onTap,
  onFeed,
}: {
  pet: Pet
  dress: Partial<Record<OutfitSlot, string>>
  session: number
  positions: React.MutableRefObject<Map<string, THREE.Vector3>>
  props: readonly Footprint[]
  bed: Footprint & { seat: number }
  players?: readonly PetLike[]
  today?: string
  onTap: () => void
  onFeed: () => void
}) {
  const rig = useMemo<Rig>(() => rigOf(creatureFor(pet.species, pet.stage, pet.shiny, 'high')), [pet.species, pet.stage, pet.shiny])
  // the red fox and the capybara walk, sit and sleep like the real animals (T-0148, D-0114)
  const animal = useMemo(() => animalRigOf(pet.species, pet.stage, rig.root), [rig, pet.species, pet.stage])
  useEffect(() => {
    dressCreature(rig.root, dress ?? {}, 'high')
  }, [rig, dress])
  const size = roamHeight(pet.stage)
  const scale = size / Math.max(0.1, rig.height)
  const clear = clearanceFor(size)
  const holder = useRef<THREE.Group>(null)
  const blink = useRef({ next: 2 + Math.random() * 3 })
  const state = useRef<{ s: RoamState; until: number; target: THREE.Vector3; counter: number } | null>(null)
  const pos = useRef<THREE.Vector3>(
    positions.current.get(pet.id) ??
      (() => {
        // start near a seeded point in the walkable rectangle, clear of the den's props
        const t = roamTarget(pet.id, session, 0)
        const c = clearTarget(t.x, t.z, props, clear, ROAM_RANGE)
        const v = new THREE.Vector3(c.x, FLOOR_Y, c.z)
        positions.current.set(pet.id, v)
        return v
      })(),
  )
  const facing = useRef(0)
  const hop = isHopper(pet.species)
  const { invalidate } = useThree()

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const d = Math.min(dt, 0.05)
    let s = state.current
    if (!s || t > s.until) {
      const counter = (s?.counter ?? 0) + 1
      const pick = pickRoam(
        {
          petId: pet.id,
          session,
          phone: false,
          reduce: false,
          current: false,
          toyFree: true,
          pairFree: false,
          mood: pet.mood,
          hour: new Date().getHours(),
        },
        counter,
      )
      const seeded = roamTarget(pet.id, session, counter)
      // repaired against the den's props, so the pet never walks to a spot inside one (D-0043)
      const tgt = clearTarget(seeded.x, seeded.z, props, clear, ROAM_RANGE)
      state.current = s = {
        s: pick.state,
        until: t + pick.secs,
        target: new THREE.Vector3(tgt.x, FLOOR_Y, tgt.z),
        counter,
      }
      invalidate()
    }

    const h = holder.current
    if (!h) return

    // playing with another pet (denPlay.ts): trot over, then chase, share the cushion, nap or wave
    const playing = players && today ? playingAt(players, today, pet.id, t) : null
    if (playing) {
      const place = playPlace(playing.m, pet.id, playing.k)
      const step = stepPlay(pos.current, facing, place, hop ? HOP : WALK, d)
      // the cushion is climbed onto, as the current pet does (D-0043 §3)
      const lift = playing.m.kind === 'cushion' ? bedTopAt(Math.hypot(pos.current.x - bed.x, pos.current.z - bed.z), bed.seat, bed.r) : pos.current.y
      const asleep = place.pose === 'sleep' && step.there
      const waving = place.pose === 'wave' && step.there
      const bounce = step.moved ? (hop ? 0.04 * Math.abs(Math.sin(t * Math.PI * 3)) : 0.015 * Math.abs(Math.sin(t * Math.PI * 5))) : 0
      h.position.set(pos.current.x, lift + bounce, pos.current.z)
      h.rotation.y = facing.current
      if (!animal) {
        const armL = rig.root.getObjectByName('part:armL')
        const armR = rig.root.getObjectByName('part:armR')
        const ease = 1 - Math.min(1, 6 * d)
        if (armL) armL.rotation.x = step.moved ? Math.sin(t * Math.PI * 6) * 0.4 : armL.rotation.x * ease
        if (armR && waving) armR.rotation.set(-1.2, armR.rotation.y, Math.sin(t * Math.PI * 4) * 0.6)
        else if (armR) {
          armR.rotation.x = step.moved ? -Math.sin(t * Math.PI * 6) * 0.4 : armR.rotation.x * ease
          armR.rotation.z *= ease
        }
      }
      if (rig.body) {
        const b = asleep ? 1 + 0.03 * Math.sin(t * Math.PI * 0.5) : 1 + 0.015 * Math.sin((t / 4) * Math.PI * 2)
        rig.body.scale.set(rig.base.body.x, rig.base.body.y * b, rig.base.body.z)
      }
      if (rig.eyes) rig.eyes.scale.set(rig.base.eyes.x, rig.base.eyes.y * (asleep ? 0.05 : eyeOpen(pet.mood)), rig.base.eyes.z)
      if (rig.head) rig.head.rotation.set(rig.base.head.x + (asleep ? 0.25 : 0), rig.base.head.y, rig.base.head.z + (waving ? Math.sin(t * Math.PI * 2) * 0.12 : 0))
      if (animal) {
        const paw = waving ? { x: -1.1, z: Math.sin(t * Math.PI * 4) * 0.5 } : undefined
        const out = poseAnimal(animal, { t, dt: d, pose: step.moved ? 'walk' : asleep ? 'sleep' : 'sit', stepping: step.moved, idle: true, phone: false, reduce: false, paw }, rig.base)
        if (step.moved) h.position.y = lift + out.bob * scale
      }
      return
    }

    // a prop placed where the pet stands: ease it out at its own walking speed (D-0043 §2)
    const speed = hop ? HOP : WALK
    if (insideAny(pos.current.x, pos.current.z, props, clear)) {
      const free = pushOutOf(pos.current.x, pos.current.z, props, clear, speed * d)
      pos.current.x = free.x
      pos.current.z = free.z
    }
    /** it stepped this frame (the fox's trot, the capybara's plod) */
    let moved = false
    // walk toward target when roaming (hoppers hop)
    if (s.s === 'roam') {
      const dist = Math.hypot(s.target.x - pos.current.x, s.target.z - pos.current.z)
      if (dist > 0.02) {
        // the step walks round a prop instead of through it (D-0043 §2)
        const next = stepAround({ x: pos.current.x, z: pos.current.z }, { x: s.target.x, z: s.target.z }, Math.min(dist, speed * d), props, clear)
        const wentX = next.x - pos.current.x
        const wentZ = next.z - pos.current.z
        pos.current.x = next.x
        pos.current.z = next.z
        // face direction
        const desired = Math.atan2(wentX, wentZ)
        const diff = THREE.MathUtils.euclideanModulo(desired - facing.current + Math.PI, Math.PI * 2) - Math.PI
        if (Math.hypot(wentX, wentZ) > 1e-5) facing.current += diff * Math.min(1, 8 * d)
        moved = Math.hypot(wentX, wentZ) > 1e-5
        // arm swing + body bob while walking
        const armL = rig.root.getObjectByName('part:armL')
        const armR = rig.root.getObjectByName('part:armR')
        if (armL && !animal) armL.rotation.x = Math.sin(t * 2 * Math.PI * 2) * 0.3
        if (armR && !animal) armR.rotation.x = -Math.sin(t * 2 * Math.PI * 2) * 0.3
        // hop parabola
        if (hop) {
          const phase = (t * 2) % 1
          h.position.y = pos.current.y + 0.04 * Math.sin(phase * Math.PI)
        } else {
          h.position.y = pos.current.y + 0.015 * Math.sin(t * 2 * Math.PI * 2)
        }
      }
    } else {
      // reset arms to rest for non-walking states
      const armL = rig.root.getObjectByName('part:armL')
      const armR = rig.root.getObjectByName('part:armR')
      if (armL) armL.rotation.x *= 1 - Math.min(1, 6 * d)
      if (armR) armR.rotation.x *= 1 - Math.min(1, 6 * d)
      h.position.y = pos.current.y + (s.s === 'sleep' ? 0.005 : 0.01 * Math.sin(t * Math.PI * 0.5))
    }

    // pair-play: arms up when state is pair
    if (s.s === 'pair' && !animal) {
      const armL = rig.root.getObjectByName('part:armL')
      const armR = rig.root.getObjectByName('part:armR')
      if (armL) armL.rotation.x = -1.0
      if (armR) armR.rotation.x = -1.0
    }

    h.position.x = pos.current.x
    h.position.z = pos.current.z
    h.rotation.y = facing.current

    // breathing
    if (rig.body) {
      const b = 1 + 0.015 * Math.sin((t / 4) * Math.PI * 2)
      const happy = pet.mood === 'happy' ? 1.02 : 1
      rig.body.scale.set(rig.base.body.x, rig.base.body.y * b * happy, rig.base.body.z)
    }
    // eyes: mood + blink + sleep
    let open = eyeOpen(pet.mood)
    if (s.s === 'sleep') open = Math.min(open, 0.05)
    if (t >= blink.current.next && !animal?.spec.idle.slowBlink) {
      if (t < blink.current.next + 0.15) open = Math.min(open, 0.1)
      else blink.current.next = t + 4 + Math.random() * 3
    }
    if (rig.eyes) rig.eyes.scale.set(rig.base.eyes.x, rig.base.eyes.y * open, rig.base.eyes.z)
    // head tilt per mood
    const tilt = headTilt(pet.mood)
    if (rig.head) rig.head.rotation.set(rig.base.head.x + tilt.x, rig.base.head.y, rig.base.head.z + tilt.z)
    // sleepy body sway
    if (pet.mood === 'sleepy' && rig.body) rig.body.rotation.z = Math.sin(t * 0.4 * Math.PI * 2) * 0.03
    if (animal) {
      const pose = moved ? 'walk' : s.s === 'sleep' ? 'sleep' : 'sit'
      const sway = pet.mood === 'sleepy' ? Math.sin(t * 0.4 * Math.PI * 2) * 0.03 : 0
      const out = poseAnimal(animal, { t, dt: d, pose, stepping: moved, idle: true, phone: false, reduce: false, bodyExtra: { x: 0, z: sway } }, rig.base)
      if (moved) h.position.y = pos.current.y + out.bob * scale
      if (rig.eyes && out.blink !== null && out.blink < 1) rig.eyes.scale.y = Math.min(rig.eyes.scale.y, rig.base.eyes.y * out.blink)
    }
  })

  // save position across re-renders
  useEffect(() => {
    return () => {
      positions.current.set(pet.id, pos.current.clone())
    }
  }, [pet.id, positions])

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onTap()
  }
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    // feed when something is dragged onto us (buttons !== 0 means still dragging)
    if (e.nativeEvent.buttons !== 0) {
      e.stopPropagation()
      onFeed()
    }
  }

  return (
    <group
      ref={holder}
      position={[pos.current.x, 0.01, pos.current.z]}
      scale={scale}
      onPointerDown={onDown}
      onPointerUp={onUp}
      userData={{ petId: pet.id, isPet: true }}
    >
      <primitive object={rig.root} />
    </group>
  )
}

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { YearGarden } from '#/lib/garden/garden'
import { DETAILED_PLANTS } from '#/lib/garden/numbers'
import type { Season } from '#/lib/garden/seasons'
import type { GardenWeather } from '#/lib/garden/weather'
import type { SceneryId } from '#/lib/garden/scenery'
import { SCENE_ELEVATION, slotPoint, spotPoint } from '#/lib/garden/view'
import { pathFit, yearLayout } from '#/lib/garden/pathView'
import type { GardenPath } from '#/lib/garden/path'
import { buildPath } from './pathModel'
import type { YearMusic } from '#/lib/garden/music'
import { hasMusic } from '#/lib/garden/music'
import { givesTheA, musicPlaces, seats3d, MUSICIAN_SIZE } from '#/lib/garden/musicView'
import { buildMusic } from './musicModel'
import type { YearCorner } from '#/lib/garden/corner'
import { cornerPlaces } from '#/lib/garden/cornerView'
import { buildCorner } from './cornerModel'
import type { Today } from './cornerModel'
import { walkAt } from '#/lib/garden/dayView'
import type { WalkStop } from '#/lib/garden/dayView'
import { itemSlotsFor } from '#/lib/garden/numbers'
import { usePageVisible } from '../creatures/pose'
import { buildBeds, buildGround, buildItem, buildPlant, buildPlantField, buildScenery, buildShadows, buildVisitors, buildWeather, lookOf } from './plantModel'
import { sceneColumns, sceneView, NOMINAL_W } from './gardenView'
import { visitPose } from '#/lib/garden/creatureVisits'
import type { VisitPlace } from '#/lib/garden/creatureVisits'
import type { Stage } from '#/lib/creatures/creature'
import type { SpeciesId } from '#/lib/creatures/species'
import { buildVisitor } from './creatureModel'
import { buildNightSky } from './skyModel'
import type { SkyDot } from './skyModel'
import { SheepHill } from './SheepHill'
import type { SheepHillProps } from './SheepHill'

/** One of her creatures out in the garden today: where and what (`creatureVisits.ts`), and which model. */
export interface GardenVisitor {
  place: VisitPlace
  species: SpeciesId
  stage: Stage
  shiny: boolean
}

/**
 * The cosy 3D garden (T-0062): the same garden as the flat view, seen from a
 * fixed low angle through an orthographic camera — which is what lets the spot
 * buttons sit exactly over the plants, because the view's own arithmetic
 * (`sceneView`) and the camera agree.
 *
 * The scene is built once per garden and season and then only moved: nothing is
 * rebuilt while a bee flies. It stops rendering when the page is hidden or
 * something is over it, like the den.
 */

export interface GardenSceneProps {
  year: YearGarden
  season: Season
  /** after dark: moonlight instead of sun, and the night-bloomers show (D-0071) */
  night?: boolean
  reduce?: boolean
  /** something is over the page: stop rendering */
  paused?: boolean
  /** the day's weather, invented from the day (D-0083 §1) */
  weather?: GardenWeather
  /** the scenery that has arrived with her reading (D-0083 §2) */
  scenery?: readonly SceneryId[]
  /** the year's stepping-stone path (T-0135); left out: none (a closer look at one bed) */
  path?: GardenPath | null
  /** the bandstand and the orchestra (T-0156); left out: none */
  music?: YearMusic | null
  /** a join concert is playing (Design B2): about 6 s, silent */
  concert?: boolean
  /** the bandstand rises into place, once (Design A6) */
  rising?: boolean
  /** the reading tree, the pond and the bench (Garden part 1); left out: none (a closer look at one bed) */
  corner?: YearCorner | null
  /** her dog's colours when she is in the garden, lying by the bench; left out: no dog */
  dog?: readonly string[] | null
  /** today's surprise, visitor and what her dog is up to (Garden part 2); left out: none */
  today?: Today | null
  /** her creatures visiting today (Hanna, 3 Dec 2026); left out: none */
  creatures?: readonly GardenVisitor[] | null
  /** her star sky (TODO LIST parts 12–13): tonight's season's stars, drawn only at night; left out: none */
  stars?: readonly SkyDot[] | null
  /** counting sheep: the flock on its hill beyond the back hedge (TODO LIST part 11); left out: none */
  sheep?: SheepHillProps | null
}

/**
 * The renderer's settings. `preserveDrawingBuffer` keeps the last frame readable, so Share
 * can draw the garden into its picture (T-0147: it came out empty). Only the computer
 * draws this 3D garden; the phone has the flat one, so the phone pays nothing for it.
 */
export const GARDEN_GL = {
  antialias: true,
  alpha: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  preserveDrawingBuffer: true,
} as const

export function GardenScene({ year, season, night, reduce, paused, weather, scenery, path, music, concert, rising, corner, dog, today, creatures, stars, sheep }: GardenSceneProps) {
  const columns = sceneColumns(year.beds)
  const lawn = hasMusic(music ?? undefined)
  const layout = useMemo(() => yearLayout(year.beds, columns, !!path?.stones.length, true, lawn, !!corner), [year.beds, columns, path, lawn, corner])
  const view = useMemo(() => sceneView(layout), [layout])
  const target = useMemo(() => new THREE.Vector3(layout.width / 2, 0, layout.depth / 2), [layout])
  // how much of the sun gets through: a bright day is a bright day, rain is grey
  const dim = weather === 'sun' ? 1.08 : weather === 'cloud' || weather === 'shower' ? 0.82 : weather === 'rain' || weather === 'mist' ? 0.7 : 1
  return (
    <Canvas
      className="garden-canvas"
      aria-hidden="true"
      tabIndex={-1}
      orthographic
      shadows={false}
      dpr={[1, 2]}
      camera={{ position: [target.x, 6, target.z + 6], near: -50, far: 100, zoom: 40 }}
      gl={GARDEN_GL}
    >
      <Rig target={target} scale={view.scale} />
      {night ? (
        <>
          {/* moonlit, but light enough to tell the plants apart (T-0120): it was nearly black */}
          <hemisphereLight args={['#aebbe6', '#2a3044', 0.85]} />
          <ambientLight intensity={0.4} color="#9fb0dd" />
          {/* the moon, low and cool, and a last warm glow from the house */}
          <directionalLight position={[-4, 7, 4]} intensity={1.1} color="#c3cff2" />
          <directionalLight position={[3, 4, -5]} intensity={0.25} color="#e8c58a" />
        </>
      ) : (
        <>
          {/* the weather is the day's light as much as its drops: a grey sky is simply flatter (D-0083 §1) */}
          <hemisphereLight args={['#ffe8cc', '#4a3a2a', 1.15 * dim]} />
          <ambientLight intensity={0.3 * (weather === 'mist' ? 1.5 : 1)} color={weather === 'mist' ? '#e8edf5' : '#ffdcb4'} />
          <directionalLight position={[-4, 7, 4]} intensity={1.7 * dim} color={weather === 'sun' ? '#ffe3b4' : '#ffdcae'} />
          <directionalLight position={[3, 4, -5]} intensity={0.4} color="#e8e4ff" />
        </>
      )}
      <Garden year={year} season={season} night={night} reduce={reduce} paused={paused} weather={weather} scenery={scenery} path={path} music={music} concert={concert} rising={rising} corner={corner} dog={dog} today={today} creatures={creatures} stars={stars} />
      {sheep && <SheepHill width={layout.width} kinds={sheep.kinds} jumper={sheep.jumper} reduce={reduce} paused={paused} />}
    </Canvas>
  )
}

/** The orthographic camera, pointed at the garden from the view's own angle. */
function Rig({ target, scale }: { target: THREE.Vector3; scale: number }) {
  const { camera, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera
    const dist = 30
    cam.position.set(target.x, Math.sin(SCENE_ELEVATION) * dist, target.z + Math.cos(SCENE_ELEVATION) * dist)
    cam.up.set(0, 1, 0)
    cam.lookAt(target)
    // the same pixels-per-unit the spot buttons are placed with
    cam.zoom = (size.width / NOMINAL_W) * scale
    cam.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, size.height, target, scale, invalidate])
  return null
}

function Garden({ year, season, night, reduce, paused, weather, scenery, path, music, concert, rising, corner, dog, today, creatures, stars }: GardenSceneProps) {
  const visible = usePageVisible()
  const columns = sceneColumns(year.beds)
  const lawn = hasMusic(music ?? undefined)
  const layout = useMemo(() => yearLayout(year.beds, columns, !!path?.stones.length, true, lawn, !!corner), [year.beds, columns, path, lawn, corner])
  // the reading corner (Garden part 1): built apart from the garden, so her dog's colours never rebuild the beds
  const dogKey = dog ? dog.join() : ''
  const nook = useMemo(
    () => buildCorner(corner, cornerPlaces(layout, lawn), season, night, dogKey ? dogKey.split(',') : null, today ?? null),
    [corner, layout, lawn, season, night, dogKey, today],
  )
  // the bandstand and the orchestra (T-0156): built apart from the garden, so a concert never rebuilds it
  const tunes = useMemo(() => {
    const places = lawn ? musicPlaces(layout, music!) : null
    const group = buildMusic(places)
    // the floating notes of a concert: a few sprites, only while it plays
    const notes = places && group ? concertNotes(places) : []
    for (const n of notes) group!.add(n)
    return { group, notes }
  }, [lawn, layout, music])
  // her creatures out in the garden: one small mesh each, built apart so a visit never rebuilds the garden
  const visitors3d = useMemo(() => {
    if (!creatures?.length) return null
    const g = new THREE.Group()
    g.name = 'garden-creatures'
    for (const c of creatures) {
      const m = buildVisitor(c.species, c.stage, c.shiny, c.place.doing, season)
      m.userData.place = c.place
      m.userData.base = m.scale.x
      // turned first, then dipped and rolled about its own body
      m.rotation.order = 'YXZ'
      placeVisitor(m, c.place, 0)
      g.add(m)
    }
    return g
  }, [creatures, season])
  // her star sky at night: one Points mesh, built apart so a new star never rebuilds the garden
  const nightSky = useMemo(() => (night && stars?.length ? buildNightSky(layout, stars) : null), [night, stars, layout])
  const concertStart = useRef<number | null>(null)
  const { invalidate, scene } = useThree()
  const group = useRef<THREE.Group>(null)
  const visitors = useRef<THREE.Points | null>(null)
  const skyRef = useRef<THREE.Points | null>(null)
  const sway = useRef<THREE.Object3D[]>([])

  // built once per garden and season
  const built = useMemo(() => {
    const root = new THREE.Group()
    root.add(buildGround(layout, season))
    root.add(buildBeds(layout, season))
    // everything her reading has brought, in one mesh (D-0083 §2)
    const around = buildScenery(layout, scenery ?? [], season)
    // the stepping-stone path, over the grass and under the plants (T-0135)
    const stones = path?.stones.length ? buildPath(pathFit(year.beds, columns), path, season, night) : null
    if (stones) root.add(stones)
    if (around) root.add(around)
    const shadows: Array<{ x: number; z: number; r: number }> = []
    const swaying: THREE.Object3D[] = []
    // the plants nearest the front are the detailed ones; the rest are the simplest shape of
    // their family, so a hundred plants stay inside the budget (T-0062 §4)
    const order = [...year.plants].sort((a, b) => b.bed - a.bed || b.spot - a.spot)
    const field: Array<{ look: ReturnType<typeof lookOf>; x: number; z: number }> = []
    order.forEach((p, i) => {
      const at = spotPoint(layout, p.bed, p.spot)
      shadows.push({ x: at.x, z: at.z, r: 0.3 + p.scale * 0.25 })
      if (i < DETAILED_PLANTS) {
        // the plants at the front: their own mesh, so they can sway
        const mesh = buildPlant(lookOf(p, season), 'high')
        mesh.position.set(at.x, 0.13, at.z)
        root.add(mesh)
        swaying.push(mesh)
      } else {
        // everything behind them: the simplest shape of its family, all in one mesh
        field.push({ look: lookOf(p, season, true), x: at.x, z: at.z })
      }
    })
    const behind = buildPlantField(field)
    if (behind) root.add(behind)
    root.add(buildShadows(shadows))
    for (const [item, slot] of year.items) {
      const at = slotPoint(layout, slot, itemSlotsFor(year.beds))
      const mesh = buildItem(item, season)
      mesh.position.set(at.x, 0, at.z)
      root.add(mesh)
    }
    const guests: Array<{ x: number; y: number; z: number; colour: string }> = []
    const push = (n: number, colour: string, y: number) => {
      for (let i = 0; i < n; i++)
        guests.push({ x: layout.width * (0.2 + ((guests.length * 0.23) % 0.6)), y, z: layout.depth * (0.2 + ((guests.length * 0.31) % 0.6)), colour })
    }
    push(year.visitors.bees, '#e2c05a', 1.1)
    push(year.visitors.butterflies, '#e4a0c8', 1.3)
    push(year.visitors.birds, '#8d7f9c', 1.6)
    const flyers = buildVisitors(guests)
    if (flyers) root.add(flyers)
    // falling rain, leaves and snow only when motion is welcome and the garden is not already full
    const sky = reduce || year.plants.length > 60 ? null : buildWeather(layout, season, weather)
    if (sky) root.add(sky)
    // rain comes down; snow and leaves take their time
    const speed = weather === 'rain' ? 2.2 : weather === 'shower' ? 1.6 : 0.35
    return { root, flyers, sky, swaying, speed }
  }, [layout, season, year, reduce, weather, scenery, path, columns, night])

  useLayoutEffect(() => {
    const g = group.current
    if (!g) return
    g.clear()
    g.add(built.root)
    if (tunes.group) g.add(tunes.group)
    if (nook) g.add(nook)
    if (visitors3d) g.add(visitors3d)
    if (nightSky) g.add(nightSky)
    visitors.current = built.flyers
    skyRef.current = built.sky
    sway.current = built.swaying
    invalidate()
    return () => {
      g.clear()
    }
  }, [built, tunes, nook, visitors3d, nightSky, invalidate, scene])

  // a concert or the bandstand rising starts its clock; with reduce motion the orchestra bows, still
  useLayoutEffect(() => {
    concertStart.current = concert || rising ? -1 : null
    const band = tunes.group?.getObjectByName('orchestra')
    const stand = tunes.group?.getObjectByName('bandstand')
    if (band) band.scale.y = reduce && concert ? 0.92 : 1
    if (stand) stand.scale.y = 1
    for (const n of tunes.notes) n.visible = false
    invalidate()
  }, [concert, rising, reduce, tunes, invalidate])

  useFrame((state, delta) => {
    if (reduce || paused || !visible) return
    const t = state.clock.elapsedTime
    // the orchestra sways gently; in a concert it plays, the notes float up and all bow at the end
    const band = tunes.group?.getObjectByName('orchestra')
    if (band) {
      if (concertStart.current === -1) concertStart.current = t
      const c = concertStart.current === null ? -1 : t - concertStart.current
      if (concert && c >= 0 && c < 6) {
        band.position.y = c < 4.5 ? Math.abs(Math.sin(c * 5)) * 0.02 : 0
        band.scale.y = c > 4.6 && c < 5.6 ? 0.9 : 1
        tunes.notes.forEach((n, i) => {
          const at = c - 0.6 - i * 0.35
          n.visible = at > 0 && at < 2.4
          if (n.visible) {
            n.position.y = (n.userData.y as number) + at * 0.25
            ;(n.material as THREE.SpriteMaterial).opacity = Math.min(1, 2.4 - at)
          }
        })
      } else {
        band.position.y = Math.sin(t * 1.2) * 0.006
        band.scale.y = 1
        for (const n of tunes.notes) n.visible = false
      }
      const stand = tunes.group?.getObjectByName('bandstand')
      if (stand && rising && c >= 0) stand.scale.y = Math.min(1, 0.2 + (c / 1.6) * 0.8)
    }
    for (const [i, mesh] of sway.current.entries()) mesh.rotation.z = Math.sin(t * 0.7 + i) * 0.02
    // her dog (Garden part 2): walks, plays, digs, wags or breathes; held still with less motion
    const pup = nook?.getObjectByName('garden-dog')
    if (pup) moveDog(pup, nook!.getObjectByName('garden-butterfly') ?? null, t)
    // her creatures: sniffing, splashing, sitting, playing with her dog or helping
    if (visitors3d) for (const m of visitors3d.children) placeVisitor(m, m.userData.place as VisitPlace, t)
    const flyers = visitors.current
    if (flyers) {
      const pos = flyers.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, pos.getX(i) + Math.sin(t * 0.6 + i) * delta * 0.4)
        pos.setZ(i, pos.getZ(i) + Math.cos(t * 0.5 + i * 1.7) * delta * 0.4)
        pos.setY(i, pos.getY(i) + Math.sin(t * 1.3 + i) * delta * 0.1)
      }
      pos.needsUpdate = true
    }
    const sky = skyRef.current
    if (sky) {
      const pos = sky.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) - delta * built.speed
        pos.setY(i, y < 0 ? 4 : y)
      }
      pos.needsUpdate = true
    }
  })

  return <group ref={group} />
}

/** One frame of a creature's visit (`visitPose`): walking with a little bob, hopping, dipping or rolling. */
function placeVisitor(m: THREE.Object3D, place: VisitPlace, t: number) {
  const p = visitPose(place, t)
  const size = (m.userData.base as number) ?? 0.25
  const bob = p.moving ? Math.abs(Math.sin(t * 10)) * 0.012 : 0
  // rolling on its back: lifted by its own height so it rolls on the grass, not under it
  const rolled = p.roll ? size * 0.8 : 0
  m.position.set(p.x, p.hop + bob + rolled, p.z)
  m.rotation.set(p.dip, p.turn, p.roll)
  // a soft breath while it sits
  m.scale.set(size, size * (p.moving || p.roll ? 1 : 1 + Math.sin(t * 1.6) * 0.02), size)
}

/** One frame of her dog's day; `userData` comes from `poseDog`. */
function moveDog(d: THREE.Object3D, butterfly: THREE.Object3D | null, t: number) {
  const { doing, walk, home, turn } = d.userData as { doing: string; walk: WalkStop[]; home: { x: number; y: number; z: number }; turn: number }
  if (!home) return
  if (doing === 'walk' && walk.length) {
    const w = walkAt(walk, t)
    d.position.set(w.x, home.y + (w.moving ? Math.abs(Math.sin(t * 9)) * 0.015 : 0), w.z)
    d.rotation.y = w.turn
    // on all fours while she walks, sitting up when she stops at a gold stone or today's
    d.rotation.x = w.moving ? 0 : -0.45
  } else if (doing === 'butterflies') {
    const a = t * 1.1
    d.position.set(home.x + Math.cos(a) * 0.3, home.y + Math.abs(Math.sin(t * 7)) * 0.02, home.z + Math.sin(a) * 0.16)
    d.rotation.set(0, Math.atan2(-Math.sin(a) * 0.3, Math.cos(a) * 0.16), 0)
    if (butterfly) {
      const b = a + 0.7
      butterfly.position.set(home.x + Math.cos(b) * 0.34, 0.3 + Math.sin(t * 2.3) * 0.06, home.z + Math.sin(b) * 0.2)
      butterfly.scale.x = 0.4 + Math.abs(Math.sin(t * 14)) * 0.6
    }
  } else if (doing === 'roll') d.rotation.z = 2.6 + Math.sin(t * 1.8) * 0.4
  else if (doing === 'greet') d.rotation.y = turn + Math.sin(t * 9) * 0.07
  else if (doing === 'dig') {
    d.rotation.x = 0.25 + Math.sin(t * 7) * 0.1
    d.position.y = home.y + Math.abs(Math.sin(t * 7)) * 0.015
  } else d.scale.y = 1 + Math.sin(t * 1.4) * 0.025
}

/** A ♪ (or the oboe's "A") as a small sprite above a musician, for a concert; without a canvas, none. */
function concertNotes(places: NonNullable<ReturnType<typeof musicPlaces>>): THREE.Sprite[] {
  if (typeof document === 'undefined') return []
  const seats = seats3d(places).slice(0, 6)
  const out: THREE.Sprite[] = []
  for (const s of seats) {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return []
    canvas.width = canvas.height = 64
    ctx.font = 'bold 52px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = s.id === 'her' ? '#9d84c6' : '#e2b53c'
    ctx.fillText(givesTheA(s) ? 'A' : '♪', 32, 34)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }))
    const y = MUSICIAN_SIZE * 1.3 + (places.bandstand && s.inside ? 0.11 : 0)
    sprite.position.set(s.x + 0.08, y, s.z)
    sprite.userData.y = y
    sprite.scale.setScalar(0.18)
    sprite.visible = false
    out.push(sprite)
  }
  return out
}

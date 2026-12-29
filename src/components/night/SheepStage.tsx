import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { SheepKind } from '#/lib/garden/sheep'
import { JUMP_SECONDS, JUMP_WAIT, flockLife, jumpAt } from '#/lib/night/flockMoves'
import type { SheepMove } from '#/lib/night/flockMoves'
import type { NightHill, PlacedSheep } from '#/lib/night/flockSpots'
import { disposeCreature } from '../creatures/model'
import { usePageVisible } from '../creatures/pageHooks'
import { SHEEP_CAMERA, moonlight, sheepHolder } from '../sheep/sheepLight'
import { SHEEP_TILE } from '../sheep/sheepStillPaths'
import { makeSheep, moveSheep } from '../sheep/sheepToy'

/**
 * The moving sheep on the 🌙 Night page (T-0276 Design §6, D-0153): the front five, or the front four
 * and the one that jumps, over the drawing on one see-through canvas. The Night page loads this file
 * by itself, once its pictures are there. Each sheep is drawn into a tile of its own, exactly over
 * its picture, with the pictures' camera and light; then the page fades those pictures out. Silent
 * and out of the way of a tap: the buttons are in the drawing below.
 */

export interface MovingSheep extends PlacedSheep {
  /** seconds into the lullaby it lies down */
  lie: number
}

interface Props {
  hill: NightHill
  /** back to front */
  movers: readonly MovingSheep[]
  /** the night of the one that jumps the fence */
  jumper: string | null
  lullaby: boolean
  phone: boolean
  /** something covers the hill */
  paused: boolean
  /** its first picture is there */
  onReady: () => void
  /** the 3D is gone, or never came */
  onLost: () => void
}

/** The drawn tile is this much bigger than the picture's, so a leap or a tipped sheep never meets its edge. */
const ROOM = 1.5
const PHONE_FPS = 30

export function SheepStage(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const { phone } = props
  const visible = usePageVisible()
  // what the loop reads: the newest props, without starting over
  const now = useRef({ ...props, visible })
  now.current = { ...props, visible }
  const wake = useRef<() => void>(() => {})
  useEffect(() => wake.current())

  useEffect(() => {
    const at = host.current
    if (!at) return
    // a canvas of its own each time: one that gave its 3D back can't draw again
    const canvas = document.createElement('canvas')
    at.append(canvas)
    let gone = false
    let stop = () => {}
    const lost = () => {
      if (!gone) now.current.onLost()
    }
    stage(at, canvas, phone, () => now.current, lost).then(
      (made) => {
        if (gone) return made.stop()
        stop = made.stop
        wake.current = made.wake
        made.wake()
      },
      lost,
    )
    return () => {
      gone = true
      wake.current = () => {}
      stop()
      canvas.remove()
    }
  }, [phone])

  return <div ref={host} className="night-sheep-stage" aria-hidden="true" />
}

type Now = Props & { visible: boolean }

async function stage(host: HTMLElement, canvas: HTMLCanvasElement, phone: boolean, read: () => Now, onLost: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  renderer.autoClear = false
  // the draw calls and triangles of a whole frame, not of its last sheep
  renderer.info.autoReset = false
  if (import.meta.env.DEV) (window as unknown as { __sheepGl?: THREE.WebGLRenderer }).__sheepGl = renderer

  const scene = new THREE.Scene()
  // a sheep that looks left is its picture mirrored, light and all
  const mirror = new THREE.Group()
  mirror.add(...moonlight())
  // it tips over in the picture's plane, round its own middle
  const tipped = new THREE.Group()
  tipped.position.y = 0.42
  const holder = sheepHolder()
  holder.position.y -= tipped.position.y
  tipped.add(holder)
  mirror.add(tipped)
  scene.add(mirror)
  // the pictures' camera, looking at a wider tile round the same middle
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(ROOM * Math.tan(THREE.MathUtils.degToRad(SHEEP_CAMERA.fov / 2)))), 1, 0.1, 20)
  camera.position.set(...SHEEP_CAMERA.at)
  camera.lookAt(...SHEEP_CAMERA.to)

  const free: THREE.Group[] = []
  const toys = new Map<string, THREE.Group>()
  /** One toy per mover; one that stays on keeps its own, a new one takes over a free one of its kind. */
  const cast = (movers: readonly MovingSheep[]) => {
    for (const [day, toy] of toys)
      if (!movers.some((m) => m.sheep.day === day)) {
        toys.delete(day)
        holder.remove(toy)
        free.push(toy)
      }
    for (const { sheep } of movers) if (!toys.has(sheep.day)) toys.set(sheep.day, dress(sheep.kind))
  }
  const dress = (kind: SheepKind) => {
    const i = free.findIndex((toy) => toy.name === `sheep:${kind}`)
    const toy = i < 0 ? makeSheep(kind, phone ? 'low' : 'high') : free.splice(i, 1)[0]
    toy.visible = false
    holder.add(toy)
    return toy
  }

  let frame = 0
  let going = true
  const lost = () => {
    going = false
    onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)
  const stop = () => {
    going = false
    cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost', lost)
    sizes.disconnect()
    sight.disconnect()
    window.removeEventListener('resize', place)
    for (const toy of [...toys.values(), ...free]) disposeCreature(toy)
    renderer.dispose()
    // give the graphics card back at once: she may come here many times
    renderer.forceContextLoss()
  }

  // ---- where the canvas lies: over the hill, from the highest a sheep can leap to the drawing's bottom
  const svg = host.parentElement?.querySelector<SVGSVGElement>('svg.night-scene')
  if (!svg) throw new Error('No drawing to stand on')
  /** css pixels per scene unit, the scene's height where the canvas begins, and what it was measured for */
  let scale = 0
  let from = 0
  let hill: NightHill | null = null
  const measure = () => {
    hill = read().hill
    const on = svg.getScreenCTM()
    const box = host.parentElement!.getBoundingClientRect()
    if (!on || !box.width) return
    scale = on.a
    from = Math.max(0, hill.top - 45)
    host.style.left = `${on.e - box.left}px`
    host.style.top = `${on.f + from * scale - box.top}px`
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(hill.W * scale, (hill.H - from) * scale)
  }
  const place = () => {
    measure()
    // a new size wipes the canvas: draw it again at once, also while the sheep wait
    if (ready) draw(0)
    wake()
  }

  const clock = jumpClock(svg)
  let life = { key: '', step: flockLife(0).step }
  let lulled = 0
  let last = 0
  let ready = false
  let seen = true

  const draw = (dt: number) => {
    const { movers, jumper, lullaby } = read()
    if (hill !== read().hill) measure()
    cast(movers)
    const key = movers.map((m) => m.sheep.day).join()
    if (life.key !== key) life = { key, step: flockLife(movers.length).step }
    lulled = lullaby ? lulled + dt : 0
    const moves = life.step(
      dt,
      movers.map((m) => ({ grazes: m.pose === 'graze', asleep: lullaby && lulled >= m.lie })),
    )
    renderer.info.reset()
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    const height = canvas.clientHeight
    movers.forEach((m, i) => {
      let { x, y } = m
      let move: SheepMove = moves[i]
      tipped.rotation.z = 0
      if (m.sheep.day === jumper) {
        const t = clock()
        const jump = jumpAt(t)
        x += jump.x
        y += jump.y
        tipped.rotation.z = jump.tip
        // while it jumps it does nothing else
        if (t > 0 && t < JUMP_SECONDS) move = { ...move, graze: 0, look: 0, ear: jump.y * 0.018, legs: jump.legs, squash: jump.squash, eyes: 0.5 }
      }
      const tile = (m.w / SHEEP_TILE.width) * scale
      const side = tile * ROOM
      const middleX = x * scale + (0.5 - SHEEP_TILE.footX) * tile * (m.flip ? -1 : 1)
      const middleY = (y - from) * scale + (0.5 - SHEEP_TILE.footY) * tile
      const box = [middleX - side / 2, height - middleY - side / 2, side, side] as const
      renderer.setViewport(...box)
      renderer.setScissor(...box)
      if (i) renderer.clearDepth()
      mirror.scale.x = m.flip ? -1 : 1
      const toy = toys.get(m.sheep.day)!
      moveSheep(toy, move)
      toy.visible = true
      renderer.render(scene, camera)
      toy.visible = false
    })
  }

  const wanted = () => going && seen && read().visible && !read().paused && scale > 0
  const loop = (time: number) => {
    frame = 0
    if (!wanted()) return
    frame = requestAnimationFrame(loop)
    if (phone && time - last < 1000 / PHONE_FPS - 4) return
    // after a pause it goes on where it was
    const dt = Math.min(0.1, last ? (time - last) / 1000 : 0)
    last = time
    draw(dt)
    if (ready) return
    ready = true
    read().onReady()
  }
  /** Goes on if it may, or draws nothing at all until it may again. */
  const wake = () => {
    if (frame || !wanted()) return
    last = 0
    frame = requestAnimationFrame(loop)
  }

  const sizes = new ResizeObserver(place)
  const sight = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    wake()
  })

  try {
    // one toy at a time, so the page never waits for all five
    for (const { sheep } of read().movers) {
      toys.set(sheep.day, dress(sheep.kind))
      await new Promise((r) => setTimeout(r))
    }
    for (const toy of toys.values()) toy.visible = true
    if (going) await renderer.compileAsync(scene, camera)
    for (const toy of toys.values()) toy.visible = false
  } catch (e) {
    stop()
    throw e
  }
  sizes.observe(svg)
  sight.observe(canvas)
  window.addEventListener('resize', place)
  place()
  return { stop, wake }
}

/** How far the jump in the drawing is, in seconds: its shadow, its picture and the toy share one clock. */
function jumpClock(svg: SVGSVGElement) {
  let jumper: Element | null = null
  let run: Animation | undefined
  return () => {
    const at = svg.querySelector('.night-jumper')
    // asked once per jump: asking makes the browser work out the whole page's style
    if (at !== jumper) {
      jumper = at
      run = at?.getAnimations?.()[0]
    }
    // over (or not known): it stands where it landed
    return typeof run?.currentTime === 'number' ? run.currentTime / 1000 - JUMP_WAIT : JUMP_SECONDS
  }
}


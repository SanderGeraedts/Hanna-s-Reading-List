import * as T from 'three'
import type { Toy } from './bakeToy'
import { TOY_LIGHT } from './toyTile'
import type { Tile } from './toyTile'

/**
 * The see-through canvas in which toys move over a page (T-0277, D-0170, after D-0153). Each toy is
 * drawn into a tile of its own, with the camera and the light of its picture, exactly where that
 * picture stands. It takes no taps. It draws only while it can be seen.
 */

export const PHONE_FPS = 30

/** The pictures' light: the same lamps, the many soft ones of the sky as three. */
export function toyLights(): T.Light[] {
  const lamp = (colour: string, much: number, x: number, y: number, z: number) => {
    const l = new T.DirectionalLight(colour, much)
    l.position.set(x, y, z)
    return l
  }
  const { sky, ground, fill, key, dome } = TOY_LIGHT
  const around = [[-0.66, 0.62, 0.62], [0.66, 0.62, 0.62], [0, 0.72, 0.9]] as const
  return [new T.HemisphereLight(sky, ground, fill), lamp(key.colour, key.much, ...key.from), ...around.map(([x, y, z]) => lamp(dome.colour, dome.much / 3, x, y, z))]
}

/** The pictures' camera on a tile; `room` shows this much more round the same middle. */
export function toyCamera({ w, h, up, at }: Tile, room = 1): T.OrthographicCamera {
  const c = new T.OrthographicCamera((-w * room) / 2, (w * room) / 2, (h * room) / 2, (-h * room) / 2, 0.01, 40)
  const a = (up * Math.PI) / 180
  c.position.set(at[0], at[1] + Math.sin(a) * 20, at[2] + Math.cos(a) * 20)
  c.lookAt(...at)
  c.updateMatrixWorld()
  return c
}

/** One toy in this frame: where the middle of its picture is, in css px from the canvas's corner. */
export interface Placed {
  toy: Toy
  x: number
  y: number
  /** its picture's width in css px */
  w: number
  mirror?: boolean
  /** 0 gone, 1 there */
  seen?: number
  /** a soft round light behind it, in this colour, as the page's `.aq-halo` */
  halo?: string
}

export interface StageJob {
  host: HTMLElement
  tile: Tile
  phone: boolean
  /** a tile is drawn this much bigger than the picture, so nothing meets its edge */
  room?: number
  /** how bright, 1 as the pictures */
  bright?: number
  /** how strong the light behind a toy is, for one that has it */
  halo?: number
  /** a soft round shadow under the feet, as in the pictures: its size and how dark */
  shadow?: { w: number; d: number; much: number }
  /** builds what it needs, a toy at a time, before the first picture */
  ready: () => Promise<void>
  /** back to front; `dt` seconds since the last frame, `size` the canvas in css px */
  frame: (dt: number, size: { w: number; h: number }) => readonly Placed[]
  /** whether it may move now */
  going: () => boolean
  onReady: () => void
  onLost: () => void
  /** the canvas is gone: clear away what `ready` built */
  gone?: () => void
}
export interface Stage {
  stop: () => void
  /** goes on, if it may */
  wake: () => void
}

/** The soft round shadow, as `scripts/toys-art/render.js` lays it under the pictures. */
export function softShadow({ w, d, much }: { w: number; d: number; much: number }): T.Mesh {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: '#3a2a22', map: roundSpot(1.6), transparent: true, opacity: much, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.set(0, 0.002, 0.04)
  m.renderOrder = -1
  return m
}
function roundSpot(fall: number) {
  const n = 64
  const c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!
  const fade = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2)
  for (let i = 0; i <= 10; i++) fade.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** fall})`)
  g.fillStyle = fade
  g.fillRect(0, 0, n, n)
  return new T.CanvasTexture(c)
}

export async function toyStage(canvas: HTMLCanvasElement, { host, tile, phone, room = 1.3, bright = 1, halo: much = 0, shadow, ready: build, frame, going: may, onReady, onLost, gone }: StageJob): Promise<Stage> {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = bright
  renderer.setClearColor(0x000000, 0)
  renderer.autoClear = false
  renderer.info.autoReset = false
  if (import.meta.env.DEV) (window as unknown as { __toysGl?: T.WebGLRenderer }).__toysGl = renderer
  const scene = new T.Scene()
  // a toy that looks left is its picture mirrored, light and all
  const mirror = new T.Group()
  mirror.add(...toyLights())
  const spot = shadow ? softShadow(shadow) : null
  if (spot) mirror.add(spot)
  let halo: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> | null = null
  scene.add(mirror)
  const camera = toyCamera(tile, room)
  // the picture's middle is not the model's: a mirrored one turns round the middle of the picture
  const middle = tile.at[0]

  let raf = 0
  let on = true
  let seen = true
  let drawn = false
  let last = 0
  let size = { w: 0, h: 0 }
  const measure = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    size = { w, h }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w, h)
  }
  const draw = (dt: number) => {
    const all = frame(dt, size)
    renderer.info.reset()
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    for (const { toy, x, y, w, mirror: left, seen: there = 1, halo: light } of all) {
      if (there <= 0) continue
      const [tw, th] = [w * room, ((w * tile.h) / tile.w) * room]
      const box = [x - tw / 2, size.h - y - th / 2, tw, th] as const
      renderer.setViewport(...box)
      renderer.setScissor(...box)
      renderer.clearDepth()
      mirror.scale.x = left ? -1 : 1
      mirror.position.x = left ? 2 * middle : 0
      if (there < 1) {
        // coming in or going out it is see-through as a whole: first only how far off it is, so its inside never shows
        const behind = [spot, halo].filter((flat) => flat?.visible)
        for (const flat of behind) flat!.visible = false
        parts(toy.root, (m) => (m.colorWrite = false))
        mirror.add(toy.root)
        renderer.render(scene, camera)
        parts(toy.root, (m) => (m.colorWrite = true))
        for (const flat of behind) flat!.visible = true
      }
      parts(toy.root, (m) => (m.opacity = there))
      if (spot && shadow) (spot.material as T.MeshBasicMaterial).opacity = shadow.much * there
      if (light && !halo) {
        halo = new T.Mesh(new T.PlaneGeometry(tile.w, tile.h), new T.MeshBasicMaterial({ map: roundSpot(1), transparent: true, opacity: much, depthWrite: false, toneMapped: false }))
        halo.position.set(tile.at[0], tile.at[1], -1.5)
        halo.renderOrder = -1
        mirror.add(halo)
      }
      if (halo) {
        halo.visible = !!light
        if (light) halo.material.color.set(light)
      }
      mirror.add(toy.root)
      renderer.render(scene, camera)
      mirror.remove(toy.root)
    }
  }
  const lost = () => {
    if (!on) return
    on = false
    cancelAnimationFrame(raf)
    onLost()
  }
  const wanted = () => on && seen && size.w > 0 && size.h > 0 && may()
  const loop = (now: number) => {
    raf = 0
    if (!wanted()) return
    raf = requestAnimationFrame(loop)
    if (phone && now - last < 1000 / PHONE_FPS - 4) return
    // after a pause it goes on where it was
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0)
    last = now
    draw(dt)
    if (drawn) return
    drawn = true
    onReady()
  }
  const wake = () => {
    if (raf || !wanted()) return
    last = 0
    raf = requestAnimationFrame(loop)
  }
  const place = () => {
    if (!on) return
    measure()
    // a new size wipes the canvas: paint it again at once, also while nothing moves
    if (drawn && size.w > 0) draw(0)
    wake()
  }
  const sizes = new ResizeObserver(place)
  const sight = new IntersectionObserver((all) => {
    seen = all[all.length - 1].isIntersecting
    wake()
  })
  canvas.addEventListener('webglcontextlost', lost)
  const stop = () => {
    on = false
    cancelAnimationFrame(raf)
    canvas.removeEventListener('webglcontextlost', lost)
    sizes.disconnect()
    sight.disconnect()
    window.removeEventListener('resize', place)
    for (const flat of [spot, halo]) {
      if (!flat) continue
      flat.geometry.dispose()
      const m = flat.material as T.MeshBasicMaterial
      m.map?.dispose()
      m.dispose()
    }
    gone?.()
    renderer.dispose()
    // give the graphics card back at once: she may come here many times
    renderer.forceContextLoss()
  }
  try {
    await build()
    for (const { toy } of frame(0, { w: 1, h: 1 })) {
      if (!on) break
      // from the start, so that no toy waits for a new shader when it comes in or goes out
      parts(toy.root, (m) => (m.transparent = true))
      mirror.add(toy.root)
      await renderer.compileAsync(scene, camera)
      mirror.remove(toy.root)
    }
  } catch (e) {
    stop()
    throw e
  }
  sizes.observe(host)
  sight.observe(host)
  window.addEventListener('resize', place)
  place()
  return { stop, wake }
}

/** Every part of a toy, for what is set on all of them. */
function parts(root: T.Object3D, set: (m: T.Material) => void) {
  root.traverse((o) => {
    if (o instanceof T.Mesh) set(o.material as T.Material)
  })
}

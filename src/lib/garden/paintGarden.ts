import { gardenPicture, PICTURE_UNIT } from './gardenPictures'
import type { GardenPicture } from './gardenPictures'
import type { GardenScene, MapThing } from './mapThings'
import type { Season } from './seasons'
import type { GardenWeather } from './weather'

/**
 * Paints a garden once on a canvas (T-0288 Design §7, D-0154): the ground, the stones, all soft
 * shadows, everything back to front, the weather, and in the evening a blue light with warm pools laid
 * over it. Plain 2D, no three.js. It knows a list of things and their pictures and nothing of books.
 */

export type Art = CanvasImageSource & { width: number; height: number }
/** A loaded picture by its address, or nothing when it isn't there (yet). */
export type ArtOf = (src: string) => Art | null | undefined

export interface PaintOptions {
  /** px of the canvas per px of the stage */
  scale?: number
  night?: boolean
  weather?: GardenWeather
  /** the point of the stage at the canvas's upper left (the dashboard shows one corner) */
  view?: { x: number; y: number }
  /** another picture for the ground: its address, and where on the stage it lies */
  ground?: { src: string; x: number; y: number; w: number; h: number }
  /** the ground lies under the canvas already: leave it out, which is a third of the work */
  under?: boolean
  /** a picture that is still on its way: its place stays open instead of getting a sprout */
  waiting?: (src: string) => boolean
  /** things that move over the painting (`gardenMoves.ts`): only their shadow is painted */
  leave?: ReadonlySet<MapThing>
}

const TAU = Math.PI * 2
const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export const pictureOf = (t: Pick<MapThing, 'name' | 'season' | 'picture'>): GardenPicture | undefined => t.picture ?? gardenPicture(t.name, t.season)
export const groundPicture = (scene: Pick<GardenScene, 'ground' | 'season'>) => gardenPicture(scene.ground, scene.season)
const sproutOf = (s: Season) => gardenPicture('sprout', s)!

/** Every address a scene needs. `first` is what she sees when the page opens: everything but the lower corners' own kinds. */
export function scenePictures(scene: GardenScene): { first: string[]; later: string[] } {
  const first = new Set<string>()
  const later = new Set<string>()
  const ground = groundPicture(scene)
  if (ground) first.add(ground.src)
  if (scene.books.length) first.add(gardenPicture('treebook', scene.season)!.src)
  for (const t of scene.things) {
    const p = pictureOf(t)
    if (p) (t.plant && t.y > scene.shape.cy ? later : first).add(p.src)
    if (t.plant) first.add(sproutOf(t.season).src)
  }
  return { first: [...first], later: [...later].filter((s) => !first.has(s)) }
}

// ---- colours ------------------------------------------------------------------------------------

type RGB = [number, number, number]
const rgbOf = (colour: string): RGB => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim())
  if (!m) return [170, 160, 150]
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}

/** a stone's colour: the book's, two thirds towards stone (D-0155 §5) */
export function stoneColour(colour: string, season: Season): string {
  const to = rgbOf(season === 'winter' ? '#cfc9c4' : '#cbbda6')
  return `rgb(${rgbOf(colour).map((v, i) => Math.round(v + (to[i] - v) * 0.68)).join(',')})`
}
export const GOLD = '#f0bd3e'

// ---- small ready pictures -----------------------------------------------------------------------

type Stops = readonly (readonly [at: number, colour: string])[]
/** a soft round spot, clear at its edge */
function spot(stops: Stops, size = 64): HTMLCanvasElement {
  const c = canvasOf(size, size)
  const g = c.getContext('2d')
  if (!g) return c
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [at, colour] of stops) r.addColorStop(at, colour)
  g.fillStyle = r
  g.fillRect(0, 0, size, size)
  return c
}

/** the light on a stone, laid over a disc of its colour */
function stoneLight(gold: boolean): HTMLCanvasElement {
  const c = canvasOf(32, 32)
  const g = c.getContext('2d')
  if (!g) return c
  const dot = (colour: string, x: number, y: number, a: number, b: number) => {
    g.fillStyle = colour
    g.beginPath()
    g.ellipse(16 + x * 12, 16 + y * 12, a * 12, b * 12, 0, 0, TAU)
    g.fill()
  }
  dot(gold ? 'rgba(255,244,200,.5)' : 'rgba(255,255,255,.34)', -0.1, -0.14, 0.78, 0.54)
  if (gold) dot('rgba(255,252,232,.95)', -0.34, -0.3, 0.22, 0.14)
  return c
}

const tints = new Map<string, Art>()
/** a white picture in a colour: only its white parts take it, so a flower keeps its green leaves */
function tinted(src: string, art: Art, pic: GardenPicture, colour: string): Art {
  const key = `${src}|${colour}`
  const had = tints.get(key)
  if (had) return had
  const c = canvasOf(pic.w, pic.h)
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return art
  g.drawImage(art, 0, 0, pic.w, pic.h)
  const data = g.getImageData(0, 0, c.width, c.height)
  const p = data.data
  const k = rgbOf(colour)
  for (let i = 0; i < p.length; i += 4) {
    if (Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) > 34) continue
    for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, (p[i + j] * k[j]) / 236)
  }
  g.putImageData(data, 0, 0)
  if (tints.size > 400) tints.clear()
  tints.set(key, c)
  return c
}

/** the colours the dog's picture was made in: coat, feathering, nose */
const DOG_WAS = ['#f6eee2', '#fbf7f0', '#8a5a4e'].map(rgbOf)
/** Her dog in her own colours. Its file is twice as wide: at the right red is coat, green feathering, blue the nose. */
function coated(src: string, art: Art, pic: GardenPicture, colours: readonly string[]): Art {
  const key = `${src}|${colours.join()}`
  const had = tints.get(key)
  if (had) return had
  const c = canvasOf(pic.w, pic.h)
  const g = c.getContext('2d', { willReadFrequently: true })
  const both = canvasOf(pic.w * 2, pic.h)
  const b = both.getContext('2d', { willReadFrequently: true })
  if (!g || !b) return both
  b.drawImage(art, 0, 0, pic.w * 2, pic.h)
  const data = b.getImageData(0, 0, pic.w, pic.h)
  const mask = b.getImageData(pic.w, 0, pic.w, pic.h).data
  const p = data.data
  const by = DOG_WAS.map((was, i) => rgbOf(colours[i] ?? '').map((v, j) => (colours[i] ? v / was[j] : 1)))
  for (let i = 0; i < p.length; i += 4) {
    const all = mask[i] + mask[i + 1] + mask[i + 2]
    if (all < 40) continue
    for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, (p[i + j] * (mask[i] * by[0][j] + mask[i + 1] * by[1][j] + mask[i + 2] * by[2][j])) / all)
  }
  g.putImageData(data, 0, 0)
  if (tints.size > 400) tints.clear()
  tints.set(key, c)
  return c
}

/** a fixed "random" number 0 to 1 */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

// ---- the painting -------------------------------------------------------------------------------

export function paintGarden(g: CanvasRenderingContext2D, scene: GardenScene, art: ArtOf, { scale = 1, night = false, weather, view = { x: 0, y: 0 }, ground, under, waiting, leave }: PaintOptions = {}) {
  const { shape: m, season } = scene
  g.save()
  g.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'

  const own = groundPicture(scene)
  const g0 = ground ?? (own && { src: own.src, x: 0, y: 0, w: m.W, h: m.H })
  const floor = g0 && !under && art(g0.src)
  if (g0 && floor) g.drawImage(floor, g0.x, g0.y, g0.w, g0.h)

  const draw = (t: MapThing) => leave?.has(t) || drawThing(g, m.unit, art, t, waiting)

  // what lies on the ground
  const standing = scene.things.filter((t) => !t.flat)
  for (const t of scene.things) if (t.flat === 2) draw(t)
  paintStones(g, scene)
  for (const t of scene.things) if (t.flat && t.flat !== 2) draw(t)

  // all soft shadows, then everything back to front; a soft spot needs no fine scaling
  g.imageSmoothingQuality = 'low'
  const dark = season === 'winter' ? '88,104,150' : '38,48,28'
  const shadow = spot([[0, `rgba(${dark},.46)`], [0.55, `rgba(${dark},.27)`], [1, `rgba(${dark},0)`]])
  for (const t of standing) {
    const pic = t.hung ? undefined : pictureOf(t)
    if (!pic || !art(pic.src)) continue
    const w = Math.min(1.5, pic.w / PICTURE_UNIT) * t.unit * (t.picture ? 0.55 : 1)
    g.drawImage(shadow, t.x + w * (0.14 - 0.66), t.y - w * 0.36, w * 1.32, w * 0.72)
  }
  g.imageSmoothingQuality = 'high'
  for (const t of standing) {
    draw(t)
    if (t.name === 'readingtree') paintBooks(g, scene, art)
  }

  if (scene.rainbow) paintRainbow(g, scene.rainbow)
  // a veil or mist under the blue only makes the evening grey, so then the air stays clear
  if (weather && !night) paintAir(g, m, weather)
  if (night) paintNight(g, scene, standing, scale, view)
  if (weather) paintFall(g, m, weather)
  paintSigns(g, scene)
  g.restore()
}

function drawThing(g: CanvasRenderingContext2D, mapUnit: number, art: ArtOf, t: MapThing, waiting?: PaintOptions['waiting']) {
  let pic = pictureOf(t)
  let img = pic && art(pic.src)
  let unit = t.unit
  if (!img && t.plant && !(pic && waiting?.(pic.src))) {
    // a picture that failed: the plant is there all the same, as a sprout
    pic = sproutOf(t.season)
    img = art(pic.src)
    unit = mapUnit * 0.8
  }
  if (!pic || !img) return
  const f = unit / PICTURE_UNIT
  const what = t.coat ? coated(pic.src, img, pic, t.coat) : t.tint ? tinted(pic.src, img, pic, t.tint) : img
  if (!t.flip) return g.drawImage(what, t.x - pic.ax * f, t.y - pic.ay * f, pic.w * f, pic.h * f)
  g.save()
  g.translate(t.x, t.y)
  g.scale(-1, 1)
  g.drawImage(what, -pic.ax * f, -pic.ay * f, pic.w * f, pic.h * f)
  g.restore()
}

/**
 * One thing that moves over the painting, on a small canvas of its own that shows `view` of the stage: in
 * the same weather and evening light as the garden behind it, cut out along its own edge.
 */
export function paintAlone(g: CanvasRenderingContext2D, scene: GardenScene, things: readonly MapThing[], art: ArtOf, { scale = 1, night, weather, view = { x: 0, y: 0 }, waiting }: PaintOptions) {
  const cut = canvasOf(g.canvas.width, g.canvas.height)
  const c = cut.getContext('2d')
  if (!c) return
  c.imageSmoothingQuality = 'high'
  c.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale)
  for (const t of things) drawThing(c, scene.shape.unit, art, t, waiting)
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.drawImage(cut, 0, 0)
  if (weather || night) {
    g.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale)
    if (weather && !night) paintAir(g, scene.shape, weather)
    if (night) paintNight(g, scene, scene.things.filter((t) => !t.flat), scale, view)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(cut, 0, 0)
  }
  g.restore()
}

const RAINBOW = ['#f4a3a8', '#f7d58b', '#a9d8a0', '#9fc3ec']
function paintRainbow(g: CanvasRenderingContext2D, { x, y, r }: { x: number; y: number; r: number }) {
  g.save()
  g.globalAlpha = 0.5
  g.lineWidth = r * 0.085
  RAINBOW.forEach((c, i) => {
    const q = r * (0.96 - i * 0.08)
    g.strokeStyle = c
    g.beginPath()
    g.ellipse(x, y, q, q * 0.8, 0, Math.PI, TAU)
    g.stroke()
  })
  g.restore()
}

function paintSigns(g: CanvasRenderingContext2D, { shape, signs }: GardenScene) {
  const wide = shape.id === 'wide'
  g.font = `800 ${wide ? 14 : 10.5}px Nunito, ui-rounded, system-ui, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const h = wide ? 23 : 17
  const pill = (x: number, y: number, w: number) => {
    g.beginPath()
    g.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5)
    g.arc(x + w - h / 2, y + h / 2, h / 2, Math.PI * 1.5, Math.PI / 2)
    g.closePath()
    g.fill()
  }
  for (const { text, x, y } of signs) {
    const w = g.measureText(text).width + (wide ? 18 : 12)
    g.fillStyle = 'rgba(60,45,40,.25)'
    pill(x - w / 2, y - h / 2 + 2, w)
    g.fillStyle = '#fffaf0'
    pill(x - w / 2, y - h / 2, w)
    g.fillStyle = '#4a3350'
    g.fillText(text, x, y + 0.5)
  }
}

function paintStones(g: CanvasRenderingContext2D, { shape: m, stones, season }: GardenScene) {
  if (!stones.length) return
  const wide = m.id === 'wide'
  const base = wide ? 4.5 : 2.75
  const at = stones.map((s, i) => ({ s, r: base * (s.gold ? 1.24 : 0.94 + 0.12 * chance(i)) }))
  const oval = (x: number, y: number, a: number, b: number) => {
    g.moveTo(x + a, y)
    g.ellipse(x, y, a, b, 0, 0, TAU)
  }
  // the shadows are one shape, and all stones of one colour are one shape
  g.fillStyle = 'rgba(70,52,40,.28)'
  g.beginPath()
  for (const { s, r } of at) oval(s.x + 0.4, s.y + r * 0.28, r * 1.02, r * 0.8)
  g.fill()
  const by = new Map<string, typeof at>()
  for (const p of at) {
    const c = p.s.gold ? GOLD : p.s.shield ? '#ece8e0' : stoneColour(p.s.color, season)
    by.set(c, [...(by.get(c) ?? []), p])
  }
  for (const [colour, list] of by) {
    g.fillStyle = colour
    g.beginPath()
    for (const { s, r } of list) oval(s.x, s.y, r, r * 0.78)
    g.fill()
  }
  const light = [stoneLight(false), stoneLight(true)]
  g.imageSmoothingQuality = 'low'
  for (const { s, r } of at) {
    const k = (r / 12) * 32
    g.drawImage(light[s.gold ? 1 : 0], s.x - k / 2, s.y - k * 0.39, k, k * 0.78)
  }
  g.imageSmoothingQuality = 'high'
  const r = base
  for (const s of stones) {
    if (s.shield) {
      g.fillStyle = '#8fa9d2'
      g.beginPath()
      g.moveTo(s.x - r * 0.45, s.y - r * 0.45)
      g.lineTo(s.x + r * 0.45, s.y - r * 0.45)
      g.lineTo(s.x + r * 0.42, s.y + r * 0.1)
      g.lineTo(s.x, s.y + r * 0.6)
      g.lineTo(s.x - r * 0.42, s.y + r * 0.1)
      g.closePath()
      g.fill()
    }
    if (s.note) {
      // a golden note: a head, a stem and a flag
      g.fillStyle = '#c98f12'
      g.beginPath()
      g.ellipse(s.x + r * 0.1, s.y + r * 0.2, r * 0.42, r * 0.32, 0, 0, TAU)
      g.fill()
      g.fillRect(s.x + r * 0.36, s.y - r * 1.2, r * 0.18, r * 1.45)
      g.fillRect(s.x + r * 0.36, s.y - r * 1.2, r * 0.62, r * 0.3)
    }
    if (s.step) {
      g.font = `${wide ? 13 : 8.5}px system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      g.fillStyle = '#4a3350'
      g.fillText(s.step, s.x - r * 0.9, s.y - r * 0.6)
    }
  }
}

function paintBooks(g: CanvasRenderingContext2D, scene: GardenScene, art: ArtOf) {
  const pic = gardenPicture('treebook', scene.season)
  const img = pic && art(pic.src)
  if (!pic || !img) return
  for (const b of scene.books) {
    const f = b.unit / PICTURE_UNIT
    g.drawImage(tinted(pic.src, img, pic, b.color), b.x - (pic.w * f) / 2, b.y - (pic.h * f) / 2, pic.w * f, pic.h * f)
  }
}

// ---- the evening --------------------------------------------------------------------------------

/** the evening's blue: every season is bright enough to enjoy it */
export const EVENING = { winter: '#8f9cd2', other: '#98a4de' } as const

/** the lamp in a thing: where its light is, and how far its pool reaches */
function lampOf(t: MapThing, wide: boolean): { x: number; y: number; r: number } | null {
  switch (t.light) {
    case 'lantern':
      return { x: t.x, y: t.y - t.unit * 0.95, r: wide ? 118 : 74 }
    case 'house':
      return { x: t.x, y: t.y - t.unit * 0.42, r: wide ? 150 : 88 }
    case 'tree':
      // the reading tree has its fairy lights in winter
      return t.season === 'winter' ? { x: t.x, y: t.y - t.unit * 1.2, r: t.unit * (wide ? 2.7 : 2.5) } : null
    case 'paper':
      return { x: t.x + t.unit * 0.18, y: t.y - t.unit * 0.3, r: wide ? 40 : 26 }
    case 'moon':
      return { x: t.x, y: t.y - 4, r: wide ? 26 : 20 }
    default:
      return null
  }
}

/** Blue over everything, warm round the lamps, then the lights themselves. */
function paintNight(g: CanvasRenderingContext2D, scene: GardenScene, things: readonly MapThing[], scale: number, view: { x: number; y: number }) {
  const wide = scene.shape.id === 'wide'
  const w = g.canvas.width / scale
  const h = g.canvas.height / scale
  const lamps = things.flatMap((t) => {
    const l = lampOf(t, wide)
    return l ? [{ ...l, kind: t.light! }] : []
  })
  const dark = canvasOf(w / 2, h / 2)
  const q = dark.getContext('2d')
  if (q) {
    q.setTransform(0.5, 0, 0, 0.5, -view.x / 2, -view.y / 2)
    q.fillStyle = EVENING[scene.season === 'winter' ? 'winter' : 'other']
    q.fillRect(view.x, view.y, w, h)
    const pool = (c: string) => spot([[0, `rgba(${c},.96)`], [0.4, `rgba(${c},.55)`], [1, `rgba(${c},0)`]], 128)
    const warm = pool('255,214,150')
    const cool = pool('205,212,255')
    for (const l of lamps) q.drawImage(l.kind === 'moon' ? cool : warm, l.x - l.r, l.y + 6 - l.r, l.r * 2, l.r * 2)
    g.globalCompositeOperation = 'multiply'
    g.drawImage(dark, view.x, view.y, w, h)
  }
  g.globalCompositeOperation = 'lighter'
  const flame = spot([[0, 'rgba(255,214,140,.95)'], [0.3, 'rgba(255,180,90,.35)'], [1, 'rgba(255,160,80,0)']])
  const soft = spot([[0, 'rgba(255,190,100,.42)'], [0.3, 'rgba(255,170,80,.2)'], [1, 'rgba(255,160,80,0)']])
  const moon = spot([[0, 'rgba(210,216,255,.5)'], [0.4, 'rgba(190,200,255,.2)'], [1, 'rgba(180,190,255,0)']])
  const GLOW = { lantern: [flame, 0.3], paper: [flame, 0.5], house: [soft, 0.55], tree: [soft, 0.55], moon: [moon, 0.7] } as const
  for (const l of lamps) {
    const [light, size] = GLOW[l.kind]
    const r = l.r * size
    g.drawImage(light, l.x - r, l.y - r, r * 2, r * 2)
  }
  const tiny = spot([[0, 'rgba(255,234,174,1)'], [0.33, 'rgba(255,198,114,.52)'], [1, 'rgba(255,180,90,0)']], 24)
  const lights = (n: number, x: number, y: number, a: number, b: number, r: number) => {
    for (let i = 0; i < n; i++) {
      const t = i * 2.4 + x
      const d = Math.sqrt((i + 0.5) / n)
      g.drawImage(tiny, x + Math.cos(t) * d * a - r, y + Math.sin(t) * d * b - r, r * 2, r * 2)
    }
  }
  for (const t of things) {
    if (t.season !== 'winter') continue
    if (t.twinkle) lights(6, t.x, t.y - t.unit * 1.1, t.unit * 0.5, t.unit * 0.55, wide ? 6 : 4)
    if (t.name === 'readingtree') lights(26, t.x, t.y - t.unit * 1.24, t.unit * 0.92, t.unit * 0.66, wide ? 7 : 5)
  }
  // gold still glints in the lamplight
  const glint = spot([[0, 'rgba(255,208,96,.4)'], [1, 'rgba(255,200,90,0)']], 24)
  const r = wide ? 8 : 5
  for (const s of scene.stones) if (s.gold) g.drawImage(glint, s.x - r, s.y - r, r * 2, r * 2)
  g.globalCompositeOperation = 'source-over'
}

// ---- the weather, very light --------------------------------------------------------------------

type Stage = { W: number; H: number; id: string }
const VEIL: Partial<Record<GardenWeather, string>> = { cloud: 'rgba(150,160,182,.12)', rain: 'rgba(126,146,176,.15)', shower: 'rgba(140,160,186,.08)', frost: 'rgba(226,236,250,.13)', mist: 'rgba(236,240,246,.1)' }

/** what is in the air: a veil, the sun, drifts of mist */
function paintAir(g: CanvasRenderingContext2D, { W, H }: Stage, weather: GardenWeather) {
  const veil = VEIL[weather]
  if (veil) {
    g.fillStyle = veil
    g.fillRect(0, 0, W, H)
  }
  if (weather === 'sun') {
    const sun = spot([[0, 'rgba(255,236,170,.3)'], [0.5, 'rgba(255,236,170,.12)'], [1, 'rgba(255,236,170,0)']], 128)
    const r = Math.min(W, H) * 0.75
    g.drawImage(sun, W * 0.04 - r, H * 0.02 - r, r * 2, r * 2)
  }
  if (weather === 'mist') {
    const puff = spot([[0, 'rgba(246,248,251,.36)'], [0.6, 'rgba(246,248,251,.15)'], [1, 'rgba(246,248,251,0)']], 128)
    for (const [x, y, a, b] of [[0.2, 0.18, 0.5, 0.1], [0.8, 0.34, 0.55, 0.11], [0.3, 0.55, 0.6, 0.1], [0.78, 0.74, 0.5, 0.12], [0.2, 0.9, 0.5, 0.09]]) g.drawImage(puff, W * (x - a), H * (y - b), W * a * 2, H * b * 2)
  }
}

/** what falls in front of everything: flakes or drops */
function paintFall(g: CanvasRenderingContext2D, { W, H, id }: Stage, weather: GardenWeather) {
  const wide = id === 'wide'
  if (weather === 'snow') {
    const flake = spot([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']], 24)
    for (let i = 0; i < (wide ? 150 : 90); i++) {
      const r = (wide ? 2.6 : 1.7) * (0.6 + chance(i + 7) * 0.9)
      g.drawImage(flake, chance(i) * W - r, chance(i + 500) * H - r, r * 2, r * 2)
    }
  }
  if (weather === 'rain' || weather === 'shower') {
    g.strokeStyle = 'rgba(226,238,250,.62)'
    g.lineWidth = wide ? 1.3 : 0.9
    g.lineCap = 'round'
    g.beginPath()
    const l = wide ? 15 : 10
    for (let i = 0; i < (weather === 'rain' ? 130 : 60) * (wide ? 1.5 : 1); i++) {
      const x = chance(i) * W
      const y = chance(i + 900) * H
      g.moveTo(x, y)
      g.lineTo(x - l * 0.28, y + l)
    }
    g.stroke()
  }
}

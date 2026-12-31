// The studio of the toys (T-0277, D-0170): each job answers one picture as a WebP address.
import { FISH_PALETTES, GOLDEN } from '/src/lib/fishKinds.ts'
import { SHOP_ANIMALS } from '/src/lib/toys/pictures.ts'
import { bake } from '/src/components/toys/bakeToy.ts'
import { fish } from '/src/components/toys/fishToy.ts'
import { mirrorRoom } from '/src/components/toys/toyKit.ts'
import { softShadow, toyCamera, toyLights } from '/src/components/toys/toyStage.ts'
import { TOY_SHADOW, FISH_TILE, TOY_LIGHT, VILLAGER_TILE } from '/src/components/toys/toyTile.ts'
import { villager } from '/src/components/toys/villagerToy.ts'
import { T, shoot, sky } from '../sweets-art/stage.js'
import { castle, chest, diver, napCat, napDog, openBook, plant, sand, shell, star, visitor } from './things.js'

mirrorRoom(sky)
const QUALITY = Number(new URLSearchParams(location.search).get('q') ?? 0.86)
const SAMPLES = Number(new URLSearchParams(location.search).get('samples') ?? 64)
const url = (c) => ({ url: c.toDataURL('image/webp', QUALITY), w: c.width, h: c.height })

/** one toy as a see-through picture, on its tile */
function picture(obj, tile, px, { shadow = TOY_SHADOW, turn = tile.turn, samples = SAMPLES } = {}) {
  const { w, h } = tile
  const s = new T.Scene()
  obj.rotation.y = turn
  s.add(obj, new T.HemisphereLight(TOY_LIGHT.sky, TOY_LIGHT.ground, TOY_LIGHT.fill))
  if (shadow) s.add(softShadow(shadow))
  return shoot(s, toyCamera(tile), Math.round(w * px), Math.round(h * px), { samples, size: Math.max(w, h), at: [0, h * 0.3, 0], map: 2048, key: TOY_LIGHT.key.from, keyColour: TOY_LIGHT.key.colour, keyMuch: TOY_LIGHT.key.much, domeColour: TOY_LIGHT.dome.colour, domeMuch: TOY_LIGHT.dome.much, soft: 0.3 })
}
const thing = (obj, w, h, y, px, turn = 0.2, shadow = null) => picture(obj, { w, h, up: 12, at: [0, y, 0], turn }, px, { shadow })
/**
 * The cover of a white book by itself, where nothing of the rest is in front of it: the page lays it over the
 * picture in the colour of her own book (T-0295).
 */
const HIDDEN = new T.MeshBasicMaterial({ colorWrite: false })
const onlyCover = (obj) => {
  obj.traverse((m) => {
    if (m.isMesh && m.name !== 'cover') m.material = HIDDEN
  })
  return obj
}
const reading = (animal, round) => {
  const v = villager(animal, round, 'still', { stand: true, hold: '#ffffff' })
  v.rotation.x = 0.03
  return v
}
const READS = { turn: -0.18 }
const coloursOfFish = (kind, look) => (look === 'gold' ? GOLDEN : FISH_PALETTES[kind][look])

const jobs = {
  villager: (animal, round, wave) => picture(villager(animal, round, 'still', { stand: true, wave }), VILLAGER_TILE, 160),
  reads: (animal, round) => picture(reading(animal, round), VILLAGER_TILE, 185, READS),
  readscover: () => picture(onlyCover(reading('mouse', 0)), VILLAGER_TILE, 185, { ...READS, shadow: null }),
  openbook: (where, cover) => {
    const [turn, up, y] = where === 'sand' ? [0.2, 38, 0.06] : [-0.3, 24, 0.06]
    const b = openBook('#ffffff')
    return picture(cover ? onlyCover(b) : b, { w: 1.1, h: where === 'sand' ? 0.85 : 0.62, up, at: [0, y, 0], turn }, 300, { shadow: cover ? null : { w: 1.05, d: 0.8, much: 0.42 } })
  },
  catsofa: () => thing(napCat(), 1.2, 0.8, 0.2, 330, -0.1, TOY_SHADOW),
  customer: (i) => {
    const { animal, round, coat, pose, turn } = SHOP_ANIMALS[i]
    return picture(villager(animal, round, 'still', { stand: true, coat, ...pose }), VILLAGER_TILE, 160, { turn })
  },
  sitting: () => {
    const { animal, round, coat } = SHOP_ANIMALS[0]
    return picture(villager(animal, round, 'still', { coat, hold: '#b85a3a' }), VILLAGER_TILE, 160, { turn: 0.25, shadow: null })
  },
  fish: (kind, look, closed) => picture(fish(kind, coloursOfFish(kind, look), 'still', { closed }), FISH_TILE, 120, { shadow: null }),
  plant: (n) => thing(plant(n), 0.9, 1.5, 0.66, 150),
  night: (n) => thing(plant(n, true), 0.9, 1.5, 0.66, 150),
  shell: (n) => thing(shell(n), 0.7, 0.6, 0.14, 180),
  star: (n) => thing(star(n), 0.8, 0.7, 0.06, 180),
  chest: () => thing(chest(), 1.4, 1.4, 0.5, 160, 0.35),
  castle: () => thing(castle(), 1.4, 1.75, 0.72, 170, -0.3),
  diver: () => thing(diver(), 1.1, 1.3, 0.48, 150),
  catnap: () => thing(napCat(), 1.2, 0.8, 0.2, 170, -0.1, TOY_SHADOW),
  dognap: () => thing(napDog(), 1.2, 0.8, 0.2, 170, -0.1, TOY_SHADOW),
  visitor: () => thing(visitor(), 1.3, 1, 0.38, 170, -0.8, { ...TOY_SHADOW, w: 1 }),
  sand: () => {
    const s = new T.Scene()
    s.add(sand(14), new T.HemisphereLight(TOY_LIGHT.sky, TOY_LIGHT.ground, 1.3))
    return shoot(s, toyCamera({ w: 14, h: 0.8, up: 14, at: [0, 0.12, 0.3] }), 1540, 88, { samples: 32, size: 14 / 1.6, map: 4096, keyMuch: 2.3, domeMuch: 1.55, soft: 0.3 })
  },
}

// ---- to lay beside the pictures: the same toys as they move
let live
function moving(obj, tile, px, { shadow = null, turn = tile.turn, bothArms = false } = {}) {
  live ??= new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  live.toneMapping = T.NeutralToneMapping
  live.setSize(Math.round(tile.w * px), Math.round(tile.h * px), false)
  live.setClearColor(0, 0)
  const t0 = performance.now()
  const toy = bake(obj, turn)
  const ms = performance.now() - t0
  if (bothArms) toy.parts.hold.visible = false
  toy.root.rotation.y = turn
  const s = new T.Scene().add(toy.root, ...toyLights())
  if (shadow) s.add(softShadow(shadow))
  live.info.reset()
  live.render(s, toyCamera(tile))
  const c = document.createElement('canvas')
  c.width = live.domElement.width
  c.height = live.domElement.height
  c.getContext('2d').drawImage(live.domElement, 0, 0)
  const cost = { draws: live.info.render.calls, triangles: live.info.render.triangles, ms: Math.round(ms) }
  toy.dispose()
  return { c, cost }
}
/** picture, computer's toy, phone's toy; one row per toy */
function beside(rows, px = 160) {
  const made = rows.map(([what, ...a]) => {
    const [make, tile, o] = what === 'fish' ? [(d) => fish(a[0], coloursOfFish(a[0], a[1]), d), FISH_TILE, {}] : [(d) => villager(a[0], a[1], d, { stand: true, ...a[2] }), VILLAGER_TILE, { shadow: TOY_SHADOW }]
    const [high, low] = [moving(make('high'), tile, px, o), moving(make('low'), tile, px, o)]
    return { cells: [picture(make('still'), tile, px, { shadow: null, ...o, samples: 24 }), high.c, low.c], cost: [a.slice(0, 2).join('-'), high.cost, low.cost] }
  })
  const W = Math.max(...made.map((m) => m.cells[0].width))
  const H = Math.max(...made.map((m) => m.cells[0].height))
  const cols = 3
  const c = document.createElement('canvas')
  c.width = W * 3 * cols
  c.height = H * Math.ceil(made.length / cols)
  const g = c.getContext('2d')
  g.fillStyle = '#d5e9e6'
  g.fillRect(0, 0, c.width, c.height)
  made.forEach((m, i) => m.cells.forEach((x, j) => g.drawImage(x, ((i % cols) * 3 + j) * W, Math.floor(i / cols) * H)))
  // how far the moving toy is from its picture, on average over what both show
  const off = made.map(({ cells }) => {
    const [a, ...b] = cells.map((x) => x.getContext('2d').getImageData(0, 0, x.width, x.height).data)
    return b.map((d) => { let [n, sum, light] = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 250 && d[i + 3] > 250) for (let k = 0; k < 3; k++) { n++; sum += Math.abs(a[i + k] - d[i + k]); light += d[i + k] - a[i + k] } return `${(sum / n).toFixed(1)} (${(light / n).toFixed(1)})` })
  })
  return { url: c.toDataURL('image/png'), costs: made.map((m, i) => ({ toy: m.cost[0], high: m.cost[1], low: m.cost[2], off: off[i] })) }
}
window.toys = Object.fromEntries(Object.entries(jobs).map(([k, f]) => [k, (...a) => url(f(...a))]))
window.beside = beside
window.toysReady = true

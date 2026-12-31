import { cam, picture, shoot, T, G } from './kit.js'
import aquarium from '/src/lib/aquarium.ts?raw'
import { castle, chest, diver, fish, plant, sand, shell, star } from './fish.js'
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { VillagerArt } from '/src/components/VillagerArt.tsx'
import { part } from './pack.js'
import { SKY, THINGS, area, thing } from './garden.js'
import { COLOURS, doll, napCat, openBook, villager } from './villagers.js'
// the colours as text: the file itself brings half the app
const FISH_PALETTES = new Function(`return {${aquarium.split('readonly FishColours[]> = {')[1].split(/\r?\n}\r?\n/)[0]}}`)()
const url = (c) => c.toDataURL('image/webp', 0.93)
/** each job: [name, what, ...]; answers { name: url } */
const jobs = {
  villager: (animal, round, o = {}, turn = 0.3, px = 300) => { const v = villager(animal, round, o); v.rotation.y = turn; return url(picture(v, { w: 1.3, h: 1.4, px, up: 12, at: [0, 0.58, 0] })) },
  doll: (i, o = {}, turn = 0.3, px = 300) => { const v = doll(i, o); v.rotation.y = turn; return url(picture(v, { w: 1.3, h: 1.4, px, up: 12, at: [0, 0.58, 0] })) },
  // a fish by its colours; `c` as the page has them
  fish: (kind, c, o = {}, turn = -0.35, px = 170) => { const v = fish(kind, c, o); v.rotation.y = turn; return url(picture(v, { w: 2, h: 2, px, up: 4, at: [-0.14, 0, 0], floor: false })) },
  tankThing: (what, n, px = 150) => { const [f, w, h, y] = { plant: [() => plant(n), 0.9, 1.5, 0.66], night: [() => plant(n, true), 0.9, 1.5, 0.66], shell: [() => shell(n), 0.7, 0.6, 0.14], star: [() => star(n), 0.8, 0.7, 0.06], chest: [chest, 1.4, 1.4, 0.5], castle: [castle, 1.4, 1.75, 0.72], diver: [diver, 1.1, 1.3, 0.48] }[what]; const v = f(); v.rotation.y = what === 'chest' ? 0.35 : what === 'castle' ? -0.3 : 0.2; return url(picture(v, { w, h, px, up: 12, at: [0, y, 0], floor: false })) },
  sand: (w, px) => { const s = new T.Scene(); s.add(sand(w), new T.HemisphereLight('#fffaf2', '#e6d3c4', 1.3)); return url(shoot(s, cam(w, 0.8, 14, [0, 0.12, 0.3]), Math.round(w * px), Math.round(0.8 * px), { samples: 32, size: w / 1.6, map: 4096 })) },
  fishes: (px = 220) => {
    const kinds = Object.keys(FISH_PALETTES), c = document.createElement('canvas'), W = 1.7 * px
    c.width = W * 4; c.height = W * 3
    const g = c.getContext('2d'); g.fillStyle = '#c5e8ec'; g.fillRect(0, 0, c.width, c.height)
    kinds.forEach((k, i) => { const v = fish(k, FISH_PALETTES[k][0]); v.rotation.y = -0.35; g.drawImage(picture(v, { w: 1.7, h: 1.7, px, up: 4, at: [-0.08, 0, 0], floor: false, samples: 16 }), (i % 4) * W, Math.floor(i / 4) * W) })
    return c.toDataURL('image/png')
  },
  openBook: (c, turn = 0.25, px = 260) => { const b = openBook(c); b.rotation.y = turn; return url(picture(b, { w: 1.1, h: 0.85, px, up: 38, at: [0, 0.06, 0], floor: [1.05, 0.8] })) },
  cat: (px = 200) => { const c = napCat(); c.rotation.y = -0.1; return url(picture(c, { w: 1.2, h: 0.8, px, up: 14, at: [0, 0.2, 0] })) },
  /** the drawing it replaces, as the app has it now */
  drawn: (animal, round) => { const d = document.createElement('div'); flushSync(() => createRoot(d).render(createElement(VillagerArt, { villager: { animal, round }, uid: animal + round, size: 100 }))); return d.innerHTML },
  /** a garden thing with its shadow; answers where its feet are in it, in parts of its height */
  thing: (code, px = 144) => { const [, w = 1.05, h = 1.15, y = 0.36] = THINGS[code]; return { url: url(picture(thing(code), { w, h, px, up: 32, at: [0, y, 0], floor: ['duckpond', 'f5', 'pergola'].includes(code) ? false : [w * 0.95, w * 0.62], much: code === 'b0' ? 0.2 : 0.36 })), w, h, foot: 0.5 + (y * Math.cos((32 * Math.PI) / 180)) / h } },
  /** an area w units wide, h high on the screen; its ground is d deep, its middle `low` under the picture's */
  area: (name, w, h, d, px, samples = 40) => { const s = new T.Scene(); s.background = null; s.add(area(name, w, d), new T.HemisphereLight('#fffaf2', '#e6d9c4', 1.25)); const c = shoot(s, cam(w, h, 32, [0, 1.35, 0]), Math.round(w * px), Math.round(h * px), { samples, size: w * 0.75, map: 4096, keyMuch: 2.2, domeMuch: 1.5, soft: 0.25 }); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'), k = g.createLinearGradient(0, 0, 0, o.height * 0.3); k.addColorStop(0, SKY[name]); k.addColorStop(1, '#fbf5e8'); g.fillStyle = k; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); return o.toDataURL('image/webp', 0.92) },
  /** a thing to pack, filling its w by h cells; seen from the front */
  part: (kind, w, h, colour, accent, px = 130) => url(picture(part(kind, w, h, colour, accent), { w, h, px, up: 9, at: [0, 0, 0], floor: false, samples: 40, fill: 1.35 })),
  things: (px = 100) => { const c = document.createElement('canvas'); c.width = 6 * 200; c.height = 5 * 240; const g = c.getContext('2d'); g.fillStyle = '#c4dcae'; g.fillRect(0, 0, c.width, c.height); Object.entries(THINGS).forEach(([k, [, w = 1.05, h = 1.15, y = 0.36]], i) => { const q = Math.min(195 / w, 235 / h); g.drawImage(picture(thing(k), { w, h, px: q, up: 32, at: [0, y, 0], floor: [w * 0.95, w * 0.62], samples: 16 }), (i % 6) * 200, Math.floor(i / 6) * 240) }); return c.toDataURL('image/png') },
  sheet: (list, cols, px = 220) => {
    const c = document.createElement('canvas'); const W = 1.3 * px, H = 1.4 * px
    c.width = W * cols; c.height = H * Math.ceil(list.length / cols)
    const g = c.getContext('2d'); g.fillStyle = '#faf1e2'; g.fillRect(0, 0, c.width, c.height)
    list.forEach(([a, r, o, t = 0.3], i) => { const v = typeof a === 'number' ? doll(a, o) : villager(a, r, o); v.rotation.y = t; g.drawImage(picture(v, { w: 1.3, h: 1.4, px, up: 12, at: [0, 0.58, 0], samples: 16 }), (i % cols) * W, Math.floor(i / cols) * H) })
    return c.toDataURL('image/png')
  },
}
window.jobs = jobs
window.ANIMALS = Object.keys(COLOURS)
window.ready = true

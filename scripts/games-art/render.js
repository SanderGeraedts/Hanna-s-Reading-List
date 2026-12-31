// The studio of the games' things (T-0280, D-0172): each job answers one picture as a WebP address.
import { GARDEN_VIEWS, LOW, UP } from '/src/lib/gameArt/lawn.ts'
import { GAME_LIGHT, sheetOf } from '/src/lib/gameArt/sheet.ts'
import { SKY, THINGS, ground, thing } from './garden.js'
import { cam, picture, shoot, T } from './kit.js'
import { book, part } from './pack.js'

const ask = new URLSearchParams(location.search)
const QUALITY = Number(ask.get('q') ?? 0.88)
const samples = Number(ask.get('samples') ?? 64)
/** Dots per cell of the box, and per unit of the garden. */
const CELL = 130, BOOK_CELL = 112, UNIT = 144
const url = (c, q = QUALITY) => ({ url: c.toDataURL('image/webp', q), w: c.width, h: c.height })
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const packed = (obj, w, h, px, o = {}) => picture(obj, { w, h, px, up: 9, floor: false, samples, fill: 1.35, ...o })

/**
 * A book without its colours: four pictures under each other, as plain light. First what has no colour (paper, shine),
 * then the light a white cover, white trim and white bands would add. `src/lib/gameArt/paintBook.ts` puts them together.
 */
function bookSheet(w, h) {
  const shot = (...three) => packed(book(w, h, ...three.map((on) => (on ? '#ffffff' : '#000000'))), w, h, BOOK_CELL, { raw: GAME_LIGHT })
  const all = [shot(0, 0, 0), shot(1, 0, 0), shot(0, 1, 0), shot(0, 0, 1)]
  const [W, H] = [all[0].width, all[0].height]
  const c = canvas(W, H * 4), g = c.getContext('2d')
  const datas = all.map((x) => x.getContext('2d').getImageData(0, 0, W, H))
  sheetOf(datas.map((d) => d.data)).forEach((d, i) => { datas[i].data.set(d); g.putImageData(datas[i], 0, i * H) })
  return c
}
const jobs = {
  book: (w, h) => url(bookSheet(w, h), 0.82),
  // the bookmark's many stitches weigh a lot: fewer dots are enough for it
  part: (kind, w, h, colour) => url(packed(part(kind, w, h, colour), w, h, kind === 'bookmark' ? 100 : CELL), kind === 'bookmark' ? 0.78 : 0.84),
  thing: (code) => {
    const [, w = 1.05, h = 1.15, y = 0.36] = THINGS[code]
    return url(picture(thing(code), { w, h, px: UNIT, up: UP, at: [0, y, 0], samples, floor: ['f5', 'f6', 's5'].includes(code) ? false : [w * 0.95, w * 0.62], much: code === 'b0' ? 0.2 : 0.36 }))
  },
  // an area of the garden, seen from where its things are seen, with a pale sky
  garden: (view, name) => {
    const { w, h, d, px } = GARDEN_VIEWS[view]
    const s = new T.Scene().add(ground(w, d, name), new T.HemisphereLight('#fffaf2', '#e6d9c4', 1.25))
    const shot = shoot(s, cam(w, h, UP, [0, LOW, 0]), Math.round(w * px), Math.round(h * px), { samples: Math.min(samples, 48), size: w * 0.75, map: 4096, keyMuch: 2.2, domeMuch: 1.5, soft: 0.25 })
    const c = canvas(shot.width, shot.height), g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, c.height * 0.3)
    sky.addColorStop(0, SKY[name])
    sky.addColorStop(1, '#fbf5e8')
    g.fillStyle = sky
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(shot, 0, 0)
    return url(c, 0.84)
  },
}
window.games = jobs
/** a book in its true colours, to lay beside a painted one */
window.trueBook = (w, h, ...three) => packed(book(w, h, ...three), w, h, BOOK_CELL).toDataURL()
window.sizes = () => Object.fromEntries(Object.entries(THINGS).map(([k, [, w = 1.05, h = 1.15, y = 0.36]]) => [k, [w, h, Math.round((0.5 + (y * Math.cos((UP * Math.PI) / 180)) / h) * 1000) / 1000]]))
window.gamesReady = !!T

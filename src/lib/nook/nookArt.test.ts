import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TALL, WIDE, edgeBoxes } from '../blanket/bedShape'
import { SEASONS } from '../garden/seasons'
import { PIECES, PIECES_PER_SPOT, SPOTS, emptyCorner, pieceSlug } from '../nook'
import type { Corner } from '../nook'
import { BOXES, HIDDEN, ROOMS } from './nookArt'
import { BED, ORDER, OWN, SMALL, freePlace, layersOf, ownPlace, pieceSrc, roomSrc, smallSrc, viewSrc } from './pictures'
import type { LayoutId } from './pictures'

/** The nook's pictures (T-0278 §2, §7): all there, whole, in the same place by day and by evening, and light enough. */

const folder = join(__dirname, '..', '..', '..', 'public', 'nook')
const LAYS = ['wide', 'tall'] as const
const LIGHTS = ['day', 'evening'] as const
const SETS = LAYS.flatMap((lay) => LIGHTS.map((light) => [lay, light] as const))
const fileOf = (src: string) => src.replace(/^\/nook\/|\?.*$/g, '')
const kB = (src: string) => statSync(join(folder, fileOf(src))).size / 1000
const SLUGS = PIECES.map((_, i) => pieceSlug(i))
const OWNS = Object.values(OWN).map((o) => o.slug)
const ALL = [...SLUGS, ...OWNS, 'open-book', 'her-dog']
const inSpot = (spot: number) => Array.from({ length: PIECES_PER_SPOT }, (_, i) => spot * PIECES_PER_SPOT + i)

/** Width and height of a WebP file, from its header. */
function size(src: string): [number, number] {
  const b = readFileSync(join(folder, fileOf(src)))
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (kind === 'VP8L') return [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)]
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}

describe('the pictures of the nook', () => {
  it('every room, view and piece has its file, and no file is left over', () => {
    const wanted = [...SEASONS.flatMap((s) => LIGHTS.map((l) => viewSrc(s, l))), ...SETS.flatMap(([lay, light]) => [roomSrc(lay, light), ...ALL.map((slug) => pieceSrc(lay, light, slug))]), ...SLUGS.map((slug) => smallSrc(slug))].map(fileOf)
    expect(readdirSync(folder).sort()).toEqual(wanted.sort())
    for (const [lay, light] of SETS) expect(Object.keys(BOXES[`${lay}-${light}`]).sort()).toEqual([...ALL].sort())
  })

  it('measures each of them right; a dog has the map of her coat beside her', () => {
    for (const [lay, light] of SETS) {
      expect(size(roomSrc(lay, light))).toEqual(ROOMS[lay].slice(0, 2))
      for (const slug of ALL) {
        const [, , w, h] = BOXES[`${lay}-${light}`][slug]
        expect(size(pieceSrc(lay, light, slug)), slug).toEqual([slug.endsWith('-dog') ? w * 2 : w, h])
      }
    }
  })

  it('is within the budgets', () => {
    for (const [lay, light] of SETS) {
      expect(kB(roomSrc(lay, light)), `${lay} room`).toBeLessThanOrEqual(lay === 'tall' ? 80 : 115)
      const most: Record<string, number> = { 'open-book': 5, 'her-dog': 25 }
      for (const slug of ALL) expect(kB(pieceSrc(lay, light, slug)), `${lay} ${light} ${slug}`).toBeLessThanOrEqual(most[slug] ?? (OWNS.includes(slug) ? 25 : 40))
    }
    for (const s of SEASONS) for (const l of LIGHTS) expect(kB(viewSrc(s, l)), `${s} ${l}`).toBeLessThanOrEqual(15)
    const pieces = SETS.flatMap(([lay, light]) => SLUGS.map((s) => kB(pieceSrc(lay, light, s))))
    expect(pieces.reduce((a, b) => a + b) / pieces.length).toBeLessThanOrEqual(12)
    expect(readdirSync(folder).reduce((n, f) => n + statSync(join(folder, f)).size, 0) / 1000).toBeLessThanOrEqual(4000)
  })

  it('has every piece once more by itself, small: 48 of them wait in a full Basket', () => {
    const weights = SLUGS.map((slug) => {
      expect(size(smallSrc(slug)), slug).toEqual([slug === 'sleeping-dog' ? SMALL * 2 : SMALL, SMALL])
      expect(kB(smallSrc(slug)), slug).toBeLessThanOrEqual(6)
      return kB(smallSrc(slug))
    })
    expect(weights.reduce((a, b) => a + b) / weights.length).toBeLessThanOrEqual(4)
    expect(weights.sort((a, b) => b - a).slice(0, 48).reduce((a, b) => a + b)).toBeLessThanOrEqual(200)
  })

  it('a visit, with the heaviest piece in every spot, is at most 300 kB on a phone and 400 on a computer', () => {
    for (const [lay, light] of SETS) {
      const heaviest = SPOTS.map((_, spot) => Math.max(...inSpot(spot).map((p) => kB(pieceSrc(lay, light, pieceSlug(p))))))
      const visit = kB(roomSrc(lay, light)) + Math.max(...SEASONS.map((s) => kB(viewSrc(s, light)))) + heaviest.reduce((a, b) => a + b) + kB(pieceSrc(lay, light, 'open-book')) + kB(pieceSrc(lay, light, 'her-dog'))
      expect(visit, `${lay} ${light}`).toBeLessThanOrEqual(lay === 'tall' ? 300 : 400)
    }
  })

  it('no piece is cut off, unless the edge of the room does it', () => {
    for (const lay of LAYS) {
      const [W, H] = ROOMS[lay]
      for (const slug of ALL) {
        const [x, y, w, h] = BOXES[`${lay}-day`][slug].slice(4)
        // these run on along the wall or up to the ceiling; rug and chair stand at the edge of what she sees
        if (['fairy-lights', 'paper-star', 'hanging-plant', 'paper-cranes', 'moon-mobile', 'hanging-egg-chair'].includes(slug)) continue
        expect(x, `${lay} ${slug} left`).toBeGreaterThan(0)
        expect(y, `${lay} ${slug} top`).toBeGreaterThan(0)
        // the sofa fills the phone's right side up to the last hair
        expect(x + w, `${lay} ${slug} right`).toBeLessThan(slug === 'little-sofa' && lay === 'tall' ? W + 1 : W)
        if (!slug.includes('rug') && slug !== 'striped-runner') expect(y + h, `${lay} ${slug} foot`).toBeLessThanOrEqual(H)
      }
    }
  })

  it('what hangs from the ceiling hangs from the very top of the room', () => {
    for (const [lay, light] of SETS)
      for (const slug of [...inSpot(11).map((p) => pieceSlug(p)).filter((s) => s !== 'fairy-lights'), 'hanging-egg-chair']) {
        const box = BOXES[`${lay}-${light}`][slug]
        expect([box[1], box[5]], `${lay} ${light} ${slug}`).toEqual([0, 0])
      }
  })

  it('a piece stands in the same place by day and in the evening', () => {
    for (const lay of LAYS)
      for (const slug of ALL) {
        const [a, b] = LIGHTS.map((l) => BOXES[`${lay}-${l}`][slug].slice(4))
        const room = [ROOMS[lay][0], ROOMS[lay][1], ROOMS[lay][0], ROOMS[lay][1]]
        // a flame burns in the evening only
        a.forEach((v, i) => expect(Math.abs(v - b[i]) / room[i], `${lay} ${slug}`).toBeLessThanOrEqual(slug.includes('candle') || slug === 'row-of-books' || slug === 'own-table' ? 0.02 : 0.01))
      }
  })
})

describe('the room is never too full', () => {
  it('at least 60% of every piece stays in view, whatever stands before it', () => {
    const c: Corner = { ...emptyCorner(), spots: SPOTS.map((_, s) => s * PIECES_PER_SPOT) }
    const { behind, before, front } = layersOf(c, false)
    expect([...behind, ...before, ...front].flatMap((l) => (l.spot === undefined ? [] : [SPOTS[l.spot].id]))).toEqual([...ORDER])
    // measured by the render script on the pictures themselves, five by five
    for (const lay of LAYS) {
      expect(Object.keys(HIDDEN[lay]).length).toBeGreaterThan(3)
      for (const [spots, [share, what, by]] of Object.entries(HIDDEN[lay])) expect(share, `${lay}, ${spots}: ${what} behind ${by}`).toBeLessThanOrEqual(0.4)
    }
  })

  it('every free place is at least 44 px at 700 px and on a phone, after the button is made a finger wide', () => {
    const width: Record<LayoutId, number[]> = { wide: [692, 1088], tall: [288, 358] }
    for (const lay of LAYS)
      for (const w of width[lay]) {
        const h = (w * ROOMS[lay][1]) / ROOMS[lay][0]
        SPOTS.forEach((s, spot) => {
          const [x, y, a, b] = freePlace(lay, spot)
          // grown round its middle it still lies inside the room
          for (const [at, size, room] of [[x, a, w], [y, b, h]]) {
            const [mid, px] = [((at + size / 2) / 100) * room, Math.max(44, (size / 100) * room)]
            expect(mid - px / 2, `${lay} ${w} ${s.id}`).toBeGreaterThanOrEqual(-6)
            expect(mid + px / 2, `${lay} ${w} ${s.id}`).toBeLessThanOrEqual(room + 6)
          }
        })
        expect((BED[lay][3] / 100) * h).toBeGreaterThan(44)
        expect(edgeBoxes(lay === 'wide' ? WIDE : TALL, 3, 44 / (w / ROOMS[lay][0]))).toHaveLength(3)
      }
  })
})

describe('the places to tap on a phone', () => {
  it('leave 44 px of the side table free above every chair, also at 320 px', () => {
    const high = (288 * ROOMS.tall[1]) / ROOMS.tall[0]
    const chairs = [...inSpot(0).map((p) => ownPlace('tall', pieceSlug(p))[1]), freePlace('tall', 0)[1]]
    for (const table of [...inSpot(5).map((p) => pieceSlug(p)), OWN.table!.slug]) {
      const [, y, w] = ownPlace('tall', table)
      // 4 px of it are lost to the round corners
      expect(((Math.min(...chairs) - y) / 100) * high, table).toBeGreaterThanOrEqual(48)
      expect((w / 100) * 288).toBeGreaterThanOrEqual(44)
    }
  })
})

describe('what the nook page loads', () => {
  const src = join(__dirname, '..', '..')
  /** Every file of ours a file imports at once, with the packages it uses. */
  const reach = (start: string) => {
    const [files, packages] = [new Set<string>(), new Set<string>()]
    const visit = (file: string) => {
      if (files.has(file)) return
      files.add(file)
      for (const [, name] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)(?! type)[^'"]*from ['"]([^'"]+)['"]/gm)) {
        if (!/^[.#]/.test(name)) {
          packages.add(name)
          continue
        }
        const base = name.startsWith('#/') ? join(src, name.slice(2)) : join(file, '..', name)
        const found = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find((f) => existsSync(f) && statSync(f).isFile())
        if (found) visit(found)
      }
    }
    visit(join(src, start))
    return { files: [...files], packages: [...packages] }
  }

  it('is no 3D code at all', () => {
    const { files, packages } = reach('components/nook/NookPage.tsx')
    expect(files.length).toBeGreaterThan(20)
    expect(packages.filter((p) => p.startsWith('three') || p.startsWith('@react-three'))).toEqual([])
  })

  it('is kept for when she is offline, the yarn too', () => {
    const sw = readFileSync(join(src, '..', 'public', 'sw.js'), 'utf8')
    for (const at of ['/nook/', '/blanket/', '/garden/']) expect(sw).toContain(`url.pathname.startsWith('${at}')`)
  })
})

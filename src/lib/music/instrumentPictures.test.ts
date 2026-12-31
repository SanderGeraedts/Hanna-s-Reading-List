import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { INSTRUMENT_ART } from './instrumentArt'
import { nightPicture, orchestraPicture, roomOf } from './instrumentPictures'
import { INSTRUMENT_NAMES } from './instruments'
import type { Instrument } from './instruments'
import { NIGHT_INSTRUMENTS } from './nightStage'

/** The one set of instruments (T-0282, D-0171): all there, measured, light enough for a phone. */

const root = join(__dirname, '..', '..', '..')
const folder = join(root, 'public', 'instruments')
const fileOf = (src: string) => src.replace(/^\/instruments\/|\?.*$/g, '')
const kB = (src: string) => statSync(join(folder, fileOf(src))).size / 1000
const orchestra = (Object.keys(INSTRUMENT_NAMES) as Instrument[]).map((id) => ({ id: id as string, ...orchestraPicture(id) }))
const night = NIGHT_INSTRUMENTS.map(({ id }) => ({ id: id as string, ...nightPicture(id) }))

/** width and height of a WebP file with see-through parts, from its header */
function size(src: string): [number, number] {
  const b = readFileSync(join(folder, fileOf(src)))
  expect(b.toString('latin1', 12, 16)).toBe('VP8X')
  return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
}

describe('the instruments’ pictures', () => {
  it('has one for each of the thirteen and each sleep instrument, and no file is left over', () => {
    expect(orchestra).toHaveLength(13)
    expect(night).toHaveLength(12)
    expect(readdirSync(folder).sort()).toEqual([...orchestra, ...night].map((p) => fileOf(p.src)).sort())
    expect(Object.keys(INSTRUMENT_ART.orchestra).sort()).toEqual(orchestra.map((p) => p.id).sort())
  })

  it('weighs at most 40 kB per instrument, 10 kB per sleep instrument and 300 kB together', () => {
    for (const p of orchestra) expect(kB(p.src), p.id).toBeLessThan(40)
    for (const p of night) expect(kB(p.src), p.id).toBeLessThan(10)
    expect([...orchestra, ...night].reduce((n, p) => n + kB(p.src), 0)).toBeLessThan(300)
  })

  it('stands on the floor in its own shape, with a plain shape in one colour', () => {
    for (const p of [...orchestra, ...night]) {
      const [x, y, w, h] = p.box
      const [pw, ph] = size(p.src)
      expect(pw / ph / (w / h), p.id).toBeCloseTo(1, 1)
      expect(Math.abs(y + h), p.id).toBeLessThan(4)
      expect(p.foot[0], p.id).toBeGreaterThanOrEqual(x - 0.5)
      expect(p.foot[1], p.id).toBeLessThanOrEqual(x + w + 0.5)
      expect(p.shape, p.id).toMatch(/^M/)
      expect(p.colour, p.id).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('has the oboe and the clarinet taller than every other wind on the stage (Hanna, 31 December 2026)', () => {
    for (const id of ['flute', 'trumpet', 'frenchHorn', 'tuba', 'bassoon'] as const)
      expect(Math.min(roomOf('oboe').h, roomOf('clarinet').h), id).toBeGreaterThan(roomOf(id).h)
  })

  it('is kept for offline, under an address that changes with the pictures', () => {
    expect(readFileSync(join(root, 'public', 'sw.js'), 'utf8')).toContain("'/instruments/'")
    for (const p of [...orchestra, ...night]) expect(p.src).toMatch(/^\/instruments\/[\w-]+\.webp\?v=\w+$/)
  })

  it('needs no 3D code on the page', () => {
    for (const f of ['lib/music/instrumentPictures.ts', 'lib/music/instrumentArt.ts', 'lib/pictureThere.ts', 'components/Piece.tsx', 'components/music/ConcertInstruments.tsx', 'components/music/ConcertSlides.tsx', 'components/music/NightStage.tsx'])
      expect(readFileSync(join(root, 'src', f), 'utf8'), f).not.toMatch(/from ['"]three|import\(['"]three/)
  })
})

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { makeBox } from '../packing'
import { CHAINS } from '../walledGarden'
import { WALLED_SIZES } from './gameArt'
import { PACK_SHAPES, bookFile, gameJobs, gardenFile, packFile } from './names'

/** The files of the games' pictures (T-0280, D-0172): all there, and light enough. */

const folder = join(process.cwd(), 'public', 'games')
const kB = (f: string) => statSync(join(folder, `${f}.webp`)).size / 1000
const codes = CHAINS.flatMap((c) => c.levels.map((_, i) => `${c.id}${i}`))

describe('the pictures of the games', () => {
  it('every one has its file, and no file is left over', () => {
    expect(Object.keys(WALLED_SIZES).sort()).toEqual([...codes].sort())
    expect(readdirSync(folder).sort()).toEqual(gameJobs(codes).map(([n]) => `${n}.webp`).sort())
  })

  it('every box finds its pictures and asks for at most 125 kB', () => {
    let most = 0
    for (let n = 1; n <= 80; n++) {
      const books = Array.from({ length: 1 + (n % 14) }, (_, i) => ({ id: `${n}-${i}`, title: 'A', color: '#336699', pages: 90 + ((i * 137 + n * 61) % 700) }) as Book)
      for (const tricky of [false, true])
        for (const holiday of [false, true]) {
          const files = new Set(tricky ? ['pack-lamp', holiday ? 'pack-divider-case' : 'pack-divider'] : [])
          for (const p of makeBox(books, `2026-${n}`, { tricky, holiday }).pieces) {
            if (p.kind === 'book') files.add(bookFile(p.w, p.h)).add(bookFile(p.h, p.w))
            else {
              const shapes = PACK_SHAPES[p.kind].map(([w, h]) => `${w}x${h}`)
              expect(shapes, p.kind).toContain(`${p.w}x${p.h}`)
              if (!p.upright) expect(shapes, p.kind).toContain(`${p.h}x${p.w}`)
              for (const [w, h] of PACK_SHAPES[p.kind]) files.add(packFile(p.kind, w, h))
            }
          }
          most = Math.max(most, [...files].reduce((sum, f) => sum + kB(f), 0))
        }
    }
    expect(most).toBeGreaterThan(60)
    expect(most).toBeLessThanOrEqual(125)
  })

  it('all of the garden’s things are at most 160 kB, its ground 60 kB', () => {
    for (const v of ['wide', 'tall'] as const) expect(kB(gardenFile(v))).toBeLessThanOrEqual(60)
    expect(codes.reduce((sum, c) => sum + kB(`walled-${c}`), 0)).toBeLessThanOrEqual(160)
  })

  it('works without a signal: the offline worker keeps the folder', () => {
    expect(readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8')).toContain("url.pathname.startsWith('/games/')")
  })
})

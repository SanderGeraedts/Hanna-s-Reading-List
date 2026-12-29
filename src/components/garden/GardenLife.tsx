import { useState } from 'react'
import type { JobPlace } from '#/lib/garden/gardenJobs'
import { gardenPicture, PICTURE_UNIT } from '#/lib/garden/gardenPictures'
import { perches, sheepJump } from '#/lib/garden/mapLife'
import { boxOf } from '#/lib/garden/mapThings'
import type { MapShape } from '#/lib/garden/mapShape'
import type { Season } from '#/lib/garden/seasons'
import type { SheepKind } from '#/lib/garden/sheep'

/**
 * What comes and goes over the painting (T-0289 Design §5): one small visitor at a time and the newest
 * sheep's jump. All of it is CSS on ready pictures, so nothing is painted again; it waits while the
 * garden rests (`data-rest`), and with reduced motion the visitor sits still.
 */

export interface GardenLifeProps {
  shape: MapShape
  season: Season
  night: boolean
  reduce: boolean
  /** today's own garden: only there a visitor comes by */
  today: boolean
  /** the swept path and the filled bird table, the newest last: the visitor stays there today */
  gifts: readonly { at: JobPlace; kind: 'path' | 'seed' }[]
  /** the bird table with today's seed in it */
  full?: JobPlace | null
  jumper?: SheepKind | null
}

type Guest = 'butterfly' | 'robin' | 'bee'
/** who drops by: butterflies in spring and summer, a bee in summer, the robin in the cold half of the year */
export const guestsOf = (season: Season): readonly Guest[] => (season === 'spring' ? ['butterfly'] : season === 'summer' ? ['butterfly', 'bee'] : ['robin'])
const HIGH: Record<Guest, number> = { butterfly: 0.42, robin: 0.52, bee: 0.34 }

/** the visitor's nth visit: who, where, and after how long */
export function visitOf(n: number, m: MapShape, season: Season, gifts: GardenLifeProps['gifts']): { who: Guest; x: number; y: number; wait: number; stays: boolean } {
  if (gifts.length) {
    // it came for what she did: from the newest to the one before, and round
    const gift = gifts[(gifts.length - 1 + n) % gifts.length]
    const who = gift.kind === 'seed' || season === 'winter' ? 'robin' : 'butterfly'
    return { who, x: gift.at.x + (gift.kind === 'seed' ? 0 : -m.unit * 0.1), y: gift.at.y + (gift.kind === 'seed' ? -m.unit * 0.02 : m.unit * 0.3), wait: 0, stays: true }
  }
  const all = perches(m)
  const [x, y] = all[(n * 5 + 1) % all.length]
  const who = guestsOf(season)
  return { who: who[n % who.length], x, y, wait: 20 + ((n * 7) % 21), stays: false }
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`

export function GardenLife({ shape: m, season, night, reduce, today, gifts, full, jumper }: GardenLifeProps) {
  const [turn, setTurn] = useState(0)
  const giftKey = gifts.map((g) => g.kind).join()
  // what she has just done comes first
  const [from, setFrom] = useState({ key: giftKey, turn: 0 })
  if (from.key !== giftKey) setFrom({ key: giftKey, turn })
  const n = turn - from.turn
  const visit = today ? visitOf(n, m, season, gifts) : null
  const pic = visit && gardenPicture(visit.who, season)
  const w = visit && pic ? (pic.w / pic.h) * HIGH[visit.who] * m.unit : 0
  const table = full && boxOf(full.thing)
  const tray = full && gardenPicture('feederfull', season)
  const jump = jumper ? sheepJump(m, jumper, season) : null
  return (
    <div className={night ? 'garden-life night' : 'garden-life'} aria-hidden="true">
      {table && tray && <img className="garden-tray" src={tray.src} alt="" style={{ left: pct(table.x0, m.W), top: pct(table.y0, m.H), width: pct(table.x1 - table.x0, m.W) }} />}
      {jump && (
        <img
          className={reduce ? 'garden-map-jumper still' : 'garden-map-jumper'}
          data-sheep={jumper}
          src={jump.src}
          alt=""
          style={
            {
              left: pct(jump.x, m.W),
              top: pct(jump.y, m.H),
              width: pct(jump.size, m.W),
              '--from': `${((jump.dx / jump.size) * 100).toFixed(1)}%, ${((jump.dy / jump.size) * 100).toFixed(1)}%`,
              '--over': `${((jump.dx / 2 / jump.size) * 100).toFixed(1)}%, ${(((jump.dy / 2 - jump.high) / jump.size) * 100).toFixed(1)}%`,
            } as React.CSSProperties
          }
        />
      )}
      {visit && pic && (
        <span
          key={`${giftKey}-${n}`}
          className={['garden-guest', visit.who, visit.stays ? 'stays' : '', reduce ? 'still' : '', gifts.length === 1 ? 'alone' : ''].filter(Boolean).join(' ')}
          data-guest={visit.who}
          style={{ left: pct(visit.x, m.W), top: pct(visit.y, m.H), width: pct(w, m.W), '--wait': `${visit.wait}s`, '--foot': `${(-pic.ay / pic.h) * 100}%`, '--side': `${(-pic.ax / pic.w) * 100}%` } as React.CSSProperties}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setTurn((t) => t + 1)
          }}
        >
          <img src={pic.src} alt="" width={pic.w / (PICTURE_UNIT / 40)} />
        </span>
      )}
    </div>
  )
}

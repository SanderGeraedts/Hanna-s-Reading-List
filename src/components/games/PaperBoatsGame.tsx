import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Book } from '#/lib/library'
import { harbour, sailing } from '#/lib/paperBoats'
import type { Boat } from '#/lib/paperBoats'

const W = 640
const LANE = 64
const TOP = 34
/** where the stream ends and the harbour begins */
const MOUTH = 470
const START = 40

/** A folded paper boat, its middle at 0,0, about 46 wide. */
function PaperBoat({ colour }: { colour: string }) {
  return (
    <g className="pb-boat-shape">
      <path d="M-23 0 L23 0 L15 11 L-15 11 Z" fill={colour} stroke="#5b4a3a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-13 0 L0 -22 L13 0 Z" fill={colour} stroke="#5b4a3a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M0 -22 L0 0 M-23 0 L-15 11 M23 0 L15 11" stroke="#5b4a3a" strokeWidth="0.8" opacity="0.45" />
      <path d="M-13 0 L0 -22 L0 0 Z" fill="#ffffff" opacity="0.28" />
    </g>
  )
}

function BoatButton({ boat, x, y, shown, onTap, wide = false }: { boat: Boat; x: number; y: number; shown: boolean; onTap: () => void; wide?: boolean }) {
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onTap()
    }
  }
  const label = boat.title.length > 28 ? `${boat.title.slice(0, 27)}…` : boat.title
  return (
    <g transform={`translate(${x} ${y})`} className="pb-boat" role="button" tabIndex={0} aria-label={boat.title} aria-pressed={shown} onClick={onTap} onKeyDown={key}>
      {/* a bigger, invisible spot to tap; on the stream (lanes 64 apart) a finger wide even on a phone (T-0196) */}
      {wide ? <rect x="-40" y="-34" width="80" height="60" fill="transparent" /> : <rect x="-28" y="-28" width="56" height="44" fill="transparent" />}
      <g className="pb-bob">
        <PaperBoat colour={boat.colour} />
      </g>
      {shown && (
        <g className="pb-label" transform="translate(0 -32)">
          <rect x={-label.length * 3.4 - 8} y="-13" width={label.length * 6.8 + 16} height="20" rx="10" fill="#fffaf0" stroke="#5b4a3a" strokeWidth="0.8" />
          <text textAnchor="middle" y="1" className="pb-label-text">
            {label}
          </text>
        </g>
      )}
    </g>
  )
}

/**
 * Paper boats on the Games page (Hanna, 9 December 2026, T-0181): a calm stream with a paper boat
 * for every book she is reading, as far along as she is; finished books moor in the harbour.
 * Tapping a boat shows its title. Nothing is saved.
 */
export function PaperBoatsGame({ books }: { books: readonly Book[] }) {
  const boats = useMemo(() => sailing(books), [books])
  const moored = useMemo(() => harbour(books), [books])
  const [shown, setShown] = useState<string | null>(null)
  const lanes = Math.max(1, boats.length)
  const streamH = TOP + lanes * LANE
  const harbourRows = Math.ceil(moored.length / 2)
  const h = Math.max(streamH, TOP + 40 + harbourRows * 46) + 24
  const tap = (id: string) => setShown(shown === id ? null : id)
  // the tapped boat's title, also as a line under the stream: on a phone the label in the drawing is too small to read (T-0196)
  const picked = shown ? [...boats, ...moored.map((b) => ({ ...b, id: `h-${b.id}` }))].find((b) => b.id === shown) : undefined

  return (
    <div className="pb">
      <p className="pb-line small-text">
        {boats.length === 0
          ? 'No boats on the water yet. Start a book and its boat sets sail.'
          : `${boats.length} ${boats.length === 1 ? 'boat' : 'boats'} sailing. Each one is as far along as you are in its book.`}
      </p>
      <svg className="pb-svg" viewBox={`0 0 ${W} ${h}`} role="group" aria-label="The stream and the harbour">
        {/* banks and water */}
        <rect width={W} height={h} fill="#cfe6c4" />
        <path d={`M0 ${TOP - 12} Q${W / 4} ${TOP - 26} ${W / 2} ${TOP - 14} T${W} ${TOP - 16} L${W} ${h - 8} L0 ${h - 8} Z`} fill="#bfe0ec" />
        {Array.from({ length: lanes }, (_, i) => (
          <path key={i} d={`M${START - 20} ${TOP + i * LANE + 44} q20 -5 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} stroke="#ffffff" strokeWidth="1.5" fill="none" opacity="0.6" />
        ))}
        {/* the harbour: a wooden jetty and its posts */}
        <rect x={MOUTH + 10} y={TOP - 6} width={W - MOUTH - 20} height={h - TOP - 10} rx="10" fill="#a9d3e3" />
        <rect x={MOUTH + 10} y={TOP - 18} width={W - MOUTH - 20} height="14" rx="4" fill="#c9a27a" stroke="#8a6a4a" />
        <text x={(MOUTH + W) / 2} y={TOP - 8} textAnchor="middle" className="pb-sign">
          Harbour
        </text>
        {boats.map((b, i) => (
          <BoatButton key={b.id} boat={b} x={START + b.along * (MOUTH - START - 30)} y={TOP + i * LANE + 36} shown={shown === b.id} onTap={() => tap(b.id)} wide />
        ))}
        {moored.map((b, i) => (
          <BoatButton key={`h-${b.id}`} boat={b} x={MOUTH + 52 + (i % 2) * 74} y={TOP + 34 + Math.floor(i / 2) * 46} shown={shown === `h-${b.id}`} onTap={() => tap(`h-${b.id}`)} />
        ))}
        {moored.length === 0 && (
          <text x={(MOUTH + W) / 2} y={TOP + 40} textAnchor="middle" className="pb-sign">
            Finished books moor here
          </text>
        )}
      </svg>
      {picked && <p className="pb-picked">{`⛵ ${picked.title}`}</p>}
    </div>
  )
}

import type { CSSProperties, RefObject } from 'react'
import { memo, useEffect, useLayoutEffect, useState } from 'react'
import { MACARON_RATIO, faceWords } from '#/lib/macarons'
import type { MacaronSize, MonthBox } from '#/lib/macarons'
import { MONTHS } from '#/lib/sweetShop'
import { Dialog } from '../Dialog'
import { LabelBody } from '../sweetshop/yearShop'
import { useNoTapThrough } from '../useSecondTap'
import { MacaronPortrait, MacaronToy } from './MacaronToy'
import type { Wanted, Yarn } from './useMacaronYarn'
import { yarnKey } from './useMacaronYarn'

/**
 * The year's older macarons (T-0303, D-0165): in open cardboard gift boxes in front of the stand, one per
 * month, the lid with its ribbon leaning against the back. A tap opens a box; in it, a tap on a macaron
 * shows its label.
 */

/** Cardboard and ribbon per month: pastels, neighbours never alike. */
const LOOKS: [paper: string, ribbon: string][] = [
  ['#c5dbee', '#6f97bd'],
  ['#f5c9d6', '#c9718d'],
  ['#cde5c0', '#7ba468'],
  ['#f8e4a8', '#cfa23f'],
  ['#dfcbee', '#9674b8'],
  ['#fad0b2', '#d18a56'],
  ['#b8e2dc', '#57a197'],
  ['#f6bdb4', '#cc6f63'],
  ['#dde3b0', '#97a04f'],
  ['#f4cc98', '#c48640'],
  ['#cfc8ea', '#7d72b5'],
  ['#bcdac8', '#5f9a7a'],
]
const howMany = (n: number) => `${n} ${n === 1 ? 'macaron' : 'macarons'}`

/** Seen in a box on the table: three rows of three; its label tells when there are more. */
const IN_ROW = 3
export const MOST_SEEN = 9
/** A macaron's width in the box's own drawing, which is 100 wide: size still tells length, but less than on the stand. */
const W: Record<MacaronSize, number> = { S: 22, M: 24.5, L: 27, XL: 29 }
/** The drawing from the top down: the lid that sticks out, a little paper, the rows, the front with the label. */
const LID = 27
const PAPER = 8
const ROW = 22.5
const FRONT = 27
/** A box is as deep as its month is full. */
const DEPTHS = [1, 2, 3]
const bottomOf = (rows: number) => LID + PAPER + rows * ROW

const inside = (rows: number) => `macaron-box-${rows}`
const [LID_ART, FRONT_ART] = ['macaron-box-lid', 'macaron-box-front']

/** The parts every box is made of, once for the page; each box gives them its `--paper` and `--ribbon`. */
export const BoxDefs = () => (
  <>
    <g id={LID_ART}>
      <rect x="5" y="4" width="90" height={LID + 20} rx="4" fill="var(--paper)" stroke="var(--ribbon)" strokeOpacity="0.55" strokeWidth="0.8" />
      <rect x="5" y="4" width="90" height="6" rx="3" fill="#fff" opacity="0.45" />
      <rect x="45.5" y="4" width="9" height={LID + 20} fill="var(--ribbon)" />
      <path d="M50 13C43 3 31 3 32 11C33 18 44 17 50 13C56 17 67 18 68 11C69 3 57 3 50 13Z" fill="var(--ribbon)" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.7" />
      <path d="M49 14L41 25L46 24L50 15L54 24L59 25L51 14Z" fill="var(--ribbon)" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.5" />
      <circle cx="50" cy="13" r="3" fill="var(--ribbon)" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.7" />
    </g>
    {/* the inside: cardboard sides in the shade, cream paper on the bottom */}
    {DEPTHS.map((rows) => {
      const sides = `M7 ${LID}H93L99 ${bottomOf(rows) + 4}H1Z`
      return (
        <g key={rows} id={inside(rows)}>
          <path d={sides} fill="var(--paper)" stroke="var(--ribbon)" strokeOpacity="0.6" strokeWidth="0.8" />
          <path d={sides} fill="rgba(90, 60, 50, 0.16)" />
          <path d={`M11 ${LID + 5}H89L94 ${bottomOf(rows) + 4}H6Z`} fill="#fff8ee" />
          <path d={`M11 ${LID + 5}H89L89.5 ${LID + 9}H10.5Z`} fill="rgba(90, 60, 50, 0.12)" />
        </g>
      )
    })}
    <g id={FRONT_ART}>
      <path d={`M0 2.5Q0 0 2.5 0H97.5Q100 0 100 2.5L98.5 ${FRONT - 3}Q98 ${FRONT} 95.5 ${FRONT}H4.5Q2 ${FRONT} 1.5 ${FRONT - 3}Z`} fill="var(--paper)" stroke="var(--ribbon)" strokeOpacity="0.6" strokeWidth="0.8" />
      <path d="M0.6 2.5Q0.6 0.4 2.5 0.4H97.5Q99.4 0.4 99.4 2.5V3.4H0.6Z" fill="#fff" opacity="0.55" />
    </g>
  </>
)

/** The table's own padding and gaps (.mbox-table in styles.css), and the widest a box gets. */
const EDGE = 10
const GAP = 10
const GAP_WIDE = 20
const WIDEST = 176

/** How wide one box is in px: 3 side by side on a phone, 4 on a wider page, 6 on a computer. 0 = not known yet. */
export function useBoxWidth(table: RefObject<HTMLElement | null>, count: number): number {
  const [width, setWidth] = useState(0)
  const some = count > 0
  useLayoutEffect(() => {
    const el = table.current
    if (!el) return
    const read = () => {
      const w = el.clientWidth
      const cols = w < 600 ? 3 : w < 900 ? 4 : 6
      const gap = window.innerWidth >= 900 ? GAP_WIDE : GAP
      setWidth(Math.max(0, Math.floor(Math.min(WIDEST, (w - 2 * EDGE - gap * (cols - 1)) / cols))))
    }
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [table, some])
  return width
}

/** The yarn of what is seen in the closed boxes. */
export const yarnInBoxes = (boxes: readonly MonthBox[], width: number): Wanted[] =>
  boxes.flatMap((b) => b.macarons.slice(0, MOST_SEEN).map((macaron) => ({ macaron, model: 'stand' as const, place: 'box' as const, width: (W[macaron.size] * width) / 100 })))

export function GiftBoxes({ boxes, width, table, yarn, onOpen }: { boxes: MonthBox[]; width: number; table: RefObject<HTMLDivElement | null>; yarn: Yarn; onOpen: (month: number) => void }) {
  return (
    <div ref={table} className="mbox-table" role="group" aria-label="Boxes with older macarons" style={{ '--box-w': `${width}px` } as CSSProperties}>
      {boxes.map((b) => (
        <GiftBox key={b.month} box={b} yarn={yarn} onOpen={onOpen} />
      ))}
    </div>
  )
}

/** Drawn once per month. */
const BoxBack = memo(function BoxBack({ month, rows }: { month: number; rows: number }) {
  const h = bottomOf(rows) + FRONT
  return (
    <svg viewBox={`0 0 100 ${h}`} aria-hidden="true">
      <ellipse cx="50" cy={h - 1} rx="53" ry="5" fill="rgba(80, 40, 40, 0.28)" />
      <use href={`#${LID_ART}`} transform={`rotate(${month % 2 ? -2.2 : 2.2} 50 ${LID + 10})`} />
      <use href={`#${inside(rows)}`} />
    </svg>
  )
})

function GiftBox({ box, yarn, onOpen }: { box: MonthBox; yarn: Yarn; onOpen: (month: number) => void }) {
  const [paper, ribbon] = LOOKS[box.month - 1]
  const name = MONTHS[box.month - 1]
  const n = box.macarons.length
  const shown = box.macarons.slice(0, MOST_SEEN)
  const rows = Math.ceil(shown.length / IN_ROW)
  const h = bottomOf(rows) + FRONT
  return (
    <button type="button" className="mbox" data-month={box.month} aria-haspopup="dialog" aria-label={`${name}: a box with ${howMany(n)}`} style={{ '--paper': paper, '--ribbon': ribbon } as CSSProperties} onClick={() => onOpen(box.month)}>
      <BoxBack month={box.month} rows={rows} />
      {shown.map((m, k) => {
        const row = Math.floor(k / IN_ROW)
        // a row that isn't full lies in the middle
        const inRow = Math.min(IN_ROW, shown.length - row * IN_ROW)
        const w = W[m.size]
        const x = 50 + ((k % IN_ROW) - (inRow - 1) / 2) * 28.5
        const foot = bottomOf(row + 1) + 1
        return (
          <span key={m.book.id} className="mbox-one" style={{ left: `${x - w / 2}%`, top: `${((foot - w * MACARON_RATIO) / h) * 100}%`, width: `${w}%` }}>
            <MacaronToy macaron={m} model="stand" place="box" yarn={yarn} />
          </span>
        )
      })}
      <svg className="mbox-front" viewBox={`0 0 100 ${FRONT}`} aria-hidden="true">
        <use href={`#${FRONT_ART}`} />
      </svg>
      <span className="mbox-tag" aria-hidden="true">
        {n > MOST_SEEN ? `${name} · ${n}` : name}
      </span>
    </button>
  )
}

/** A macaron's width in the open box, in px. */
const OPEN_W: Record<MacaronSize, number> = { S: 46, M: 52, L: 58, XL: 64 }

interface OpenProps {
  box: MonthBox
  year: number
  yarn: Yarn
  /** the hidden words a face says, for a screen reader */
  wordsId: (said: string) => string | undefined
  onClose: () => void
  onShowBook?: (id: string) => void
  itemOf: () => HTMLElement | null
}

/** A box, opened: everything in it, and in the same pop-up the label of the one she taps; ‹ goes back into the box. */
export function BoxOpen({ box, year, yarn, wordsId, onClose, onShowBook, itemOf }: OpenProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const one = box.macarons.find((m) => m.book.id === picked) ?? null
  const { want } = yarn
  useNoTapThrough(one?.book.id)
  // like the stand: her books are made anew all the time, and each time the painting would start over (T-0311)
  const looks = box.macarons.map((m) => yarnKey(m, 'stand', 'open') + m.size).join('|')
  useEffect(
    () => want(box.macarons.map((macaron) => ({ macaron, model: 'stand', place: 'open', width: OPEN_W[macaron.size] }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [looks, want],
  )
  const name = MONTHS[box.month - 1]
  return (
    <Dialog
      size="small"
      title={one ? <span className="sweet-label-title">{one.book.title}</span> : `${name} ${year}`}
      accent="leaf"
      onBack={one ? () => setPicked(null) : undefined}
      backLabel={`Back to the box of ${name}`}
      onClose={onClose}
      returnFocus={itemOf}
    >
      {one ? (
        <LabelBody item={one} onShowBook={onShowBook} onClose={onClose} picture={<MacaronPortrait macaron={one} yarn={yarn} beside={false} />} />
      ) : (
        <>
          <p className="mbox-note">
            {howMany(box.macarons.length)} in this box{box.onStand > 0 && `, ${box.onStand} more on the stand`}
          </p>
          <div className="mbox-tray" style={{ '--paper': LOOKS[box.month - 1][0] } as CSSProperties}>
            {box.macarons.map((m) => (
              <button key={m.book.id} type="button" className="mbox-pick" aria-label={m.book.title} aria-describedby={wordsId(faceWords(m.face))} onClick={() => setPicked(m.book.id)}>
                <span style={{ width: OPEN_W[m.size] }}>
                  <MacaronToy macaron={m} model="stand" place="open" yarn={yarn} />
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Dialog>
  )
}

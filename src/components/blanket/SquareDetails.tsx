import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Finish, OnTheHook } from '#/lib/blanket/finishes'
import { nthText, readLong } from '#/lib/blanket/words'
import { yarnColours } from '#/lib/blanket/yarnColours'
import { finishedLabel, starRow } from '#/lib/sweetShop'
import { Cover } from '../common'
import { DialogFoot } from '../Dialog'
import { Ball, Hook, RINGS, Thread, YarnSquare } from './yarn'

/** The second step of the blanket's and the basket's pop-up: one book with its square, large (T-0293). */

const wide = () => typeof window !== 'undefined' && window.innerWidth >= 600
/** On the narrowest phones a little smaller, so its edge stays on the rose. */
const large = () => (wide() ? 340 : Math.min(300, Math.floor((window.innerWidth - 32) * 0.86)))

/**
 * The pop-up's own scroll: the details start at their top, and on the way back it is as she left it.
 * Call what this gives with the square she pressed, before the step.
 */
export function useOwnScroll(inside: boolean): (pressed: Element) => void {
  const left = useRef<{ body: Element | null; top: number }>({ body: null, top: 0 })
  useLayoutEffect(() => {
    const { body, top } = left.current
    if (body) body.scrollTop = inside ? 0 : top
  }, [inside])
  return (pressed) => {
    const body = pressed.closest('.dialog-body')
    left.current = { body, top: body?.scrollTop ?? 0 }
  }
}

function Details({ picture, book, lines, onOpen }: { picture: ReactNode; book: Finish['book']; lines: ReactNode; onOpen: () => void }) {
  return (
    <>
      <div className="blanket-details">
        <div className="blanket-rose blanket-large">{picture}</div>
        <div className="blanket-about">
          <Cover book={book} />
          <div className="blanket-lines">
            {book.authors.length > 0 && <p>{book.authors.join(', ')}</p>}
            {lines}
          </div>
        </div>
      </div>
      <DialogFoot>
        <button type="button" className="btn primary" onClick={onOpen}>
          Open book
        </button>
      </DialogFoot>
    </>
  )
}

export function SquareDetails({ finish: f, onOpen }: { finish: Finish; onOpen: () => void }) {
  const stars = starRow(f.book.rating)
  return (
    <Details
      book={f.book}
      onOpen={onOpen}
      picture={<YarnSquare key={f.key} square={f} side={large()} />}
      lines={
        <>
          <p>{f.day ? finishedLabel(f.day) : 'Finished, no date'}</p>
          {f.nth > 1 && <p>Read for the {nthText(f.nth)} time</p>}
          {stars ? (
            <p className="blanket-stars" role="img" aria-label={`${Math.floor(f.book.rating!)}${f.book.rating! % 1 >= 0.5 ? '½' : ''} stars`}>
              {stars}
            </p>
          ) : (
            <p>Not rated</p>
          )}
          {f.sleepRead && <p>🌙 A sleep read</p>}
        </>
      }
    />
  )
}

export function BookDetails({ book: b, onOpen }: { book: OnTheHook; onOpen: () => void }) {
  return <Details book={b.book} onOpen={onOpen} picture={<OnHook book={b} side={wide() ? 300 : 250} hook />} lines={<p>{readLong(b.book)}</p>} />
}

/**
 * A square on the hook, flat: its last stitch goes on as a short thread to its own ball of wool, at the
 * lower right. The hook lies in that stitch, only at the one she read last.
 */
export function OnHook({ book: b, side, hook }: { book: OnTheHook; side: number; hook?: boolean }) {
  // in the middle of the yarn of that ring's edge, so the thread touches it
  const r = RINGS[Math.ceil(b.parts / 4) - 1] * 100 - 4.6
  // each ring goes round top, left, bottom, right: the last stitch is at the end of that side
  const last = (b.parts - 1) % 4
  const [x, y] = [last < 2 ? -r : r, last === 0 || last === 3 ? -r : r]
  const thread = [
    `M${x} ${y}C${x - 14} ${y - 8} -49 -20 -47 10S-46 52 -16 57S2 74 26 66`,
    `M${x} ${y}C${x - 8} ${y + 16} -34 58 -8 56S4 75 26 66`,
    `M${x} ${y}C${x + 12} ${y + 5} ${x + 8} 50 2 52S-6 74 26 66`,
    `M${x} ${y}C${x + 12} ${y - 8} 50 -14 48 12S46 46 12 52S-2 72 26 66`,
  ][last]
  const turn = [-7, 40, 152, 173][last]
  return (
    <span className="yarn-on-hook" style={{ width: side, height: side * 1.32 }} aria-hidden="true">
      <YarnSquare book={b} side={side} />
      <svg viewBox="-50 -50 100 132" className="yarn-over">
        <Thread d={thread} w={4.2} colour={yarnColours(b).main} />
      </svg>
      <Ball colour={yarnColours(b).main} side={side * 0.42} style={{ left: side * 0.56, top: side * 0.9 }} />
      {hook && (
        <svg viewBox="-50 -50 100 132" className="yarn-over">
          <Hook x={x} y={y} turn={turn} length={66} />
        </svg>
      )}
    </span>
  )
}

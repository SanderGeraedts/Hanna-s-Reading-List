import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { canMove, colourLevel, coloursFor, inOrder, isSeriesLevel, move, paletteOf, readLevel, readSeries, seriesLevel, SHELF_SIZE, solved, swap, writeLevel } from '#/lib/spineSort'
import type { SeriesPuzzle, Shelves } from '#/lib/spineSort'

const short = (t: string, n = 22) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)

/** A colour level: tap a shelf to lift its top spine, tap another to put it there. */
function ColourLevel({ level, palette, onDone }: { level: number; palette: readonly string[]; onDone: () => void }) {
  const start = useMemo(() => colourLevel(level, palette), [level, palette])
  const [history, setHistory] = useState<Shelves[]>([start])
  const [picked, setPicked] = useState<number | null>(null)
  const [nope, setNope] = useState<number | null>(null)
  useEffect(() => {
    setHistory([start])
    setPicked(null)
  }, [start])
  const shelves = history[history.length - 1]
  const done = solved(shelves)

  const tap = (i: number) => {
    if (done) return
    if (picked === null) {
      if (shelves[i].length) setPicked(i)
      return
    }
    if (picked === i) {
      setPicked(null)
      return
    }
    if (canMove(shelves, picked, i)) {
      setHistory([...history, move(shelves, picked, i)])
      setPicked(null)
    } else {
      setNope(i)
      setPicked(shelves[i].length ? i : null)
      window.setTimeout(() => setNope(null), 400)
    }
  }

  return (
    <div className="ss-board">
      <p className="ss-line small-text">
        {done ? 'Every shelf is one colour. Lovely!' : picked === null ? 'Tap a shelf to lift its top book.' : 'Now tap where it goes: an empty shelf, or on top of the same colour.'}
      </p>
      <div className="ss-shelves">
        {shelves.map((s, i) => (
          <button
            key={i}
            type="button"
            className={`ss-shelf${picked === i ? ' is-picked' : ''}${nope === i ? ' is-nope' : ''}`}
            aria-label={`Shelf ${i + 1}: ${s.length ? `${s.length} of ${SHELF_SIZE} books` : 'empty'}${picked === i ? ', top book lifted' : ''}`}
            aria-pressed={picked === i}
            onClick={() => tap(i)}
          >
            <span className="ss-stack">
              {s.map((c, j) => (
                <span key={j} className={`ss-spine${picked === i && j === s.length - 1 ? ' is-up' : ''}`} style={{ background: c }} />
              ))}
            </span>
            <span className="ss-plank" aria-hidden />
          </button>
        ))}
      </div>
      <div className="ss-actions">
        {done ? (
          <button type="button" className="btn primary" onClick={onDone}>
            Next level →
          </button>
        ) : (
          <>
            <button type="button" className="btn small" disabled={history.length < 2} onClick={() => (setHistory(history.slice(0, -1)), setPicked(null))}>
              ↶ Undo
            </button>
            <button type="button" className="btn small" disabled={history.length < 2} onClick={() => (setHistory([start]), setPicked(null))}>
              Start again
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** A series level: one of her series, jumbled. Tap two books to swap them. */
function SeriesLevel({ puzzle, onDone }: { puzzle: SeriesPuzzle; onDone: () => void }) {
  const [order, setOrder] = useState(puzzle.start)
  const [picked, setPicked] = useState<number | null>(null)
  useEffect(() => {
    setOrder(puzzle.start)
    setPicked(null)
  }, [puzzle])
  const done = inOrder(order)
  const tap = (place: number) => {
    if (done) return
    if (picked === null) setPicked(place)
    else if (picked === place) setPicked(null)
    else {
      setOrder(swap(order, picked, place))
      setPicked(null)
    }
  }
  return (
    <div className="ss-board">
      <p className="ss-line small-text">
        {done ? `${puzzle.name} is back in order. Well done!` : `A series level: put ${puzzle.name} back in order, first book on the left. Tap two books to swap them.`}
      </p>
      <div className="ss-row">
        {order.map((bi, place) => {
          const b = puzzle.books[bi]
          return (
            <button
              key={b.id}
              type="button"
              className={`ss-upright${picked === place ? ' is-picked' : ''}${done ? ' is-done' : ''}`}
              style={{ background: b.color }}
              aria-label={`${b.title}${done ? `, book ${b.n}` : ''}${picked === place ? ', picked' : ''}`}
              aria-pressed={picked === place}
              onClick={() => tap(place)}
            >
              <span className="ss-upright-title">{short(b.title)}</span>
              {done && <span className="ss-upright-n">{b.n}</span>}
            </button>
          )
        })}
      </div>
      {done && (
        <div className="ss-actions">
          <button type="button" className="btn primary" onClick={onDone}>
            Next level →
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * 📚 Spine sort on the Games page (Hanna, 9 December 2026, T-0184): endless, gently harder levels
 * of mixed-up spines in her books' colours to sort one colour per shelf; every 5th level puts one
 * of her read series back in order instead. Her level is kept on this device.
 */
export function SpineSortGame({ books }: { books: readonly Book[] }) {
  const [level, setLevel] = useState(1)
  useEffect(() => setLevel(readLevel()), [])
  const series = useMemo(() => readSeries([...books]), [books])
  const palette = useMemo(() => paletteOf(books, 7), [books])
  const puzzle = useMemo(() => (isSeriesLevel(level) ? seriesLevel(level, series) : null), [level, series])
  const next = () => {
    writeLevel(level + 1)
    setLevel(level + 1)
  }

  return (
    <div className="ss">
      <div className="ss-head">
        <h2>Level {level}</h2>
        <span className="ss-sub small-text">{puzzle ? 'Series level' : `${Math.min(coloursFor(level), palette.length)} colours`}</span>
      </div>
      {puzzle ? <SeriesLevel puzzle={puzzle} onDone={next} /> : <ColourLevel level={level} palette={palette} onDone={next} />}
    </div>
  )
}

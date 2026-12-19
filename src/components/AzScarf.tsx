import { useEffect, useMemo } from 'react'
import type { Book } from '#/lib/library'
import { azScarf } from '#/lib/azScarf'
import { LETTERS } from '#/lib/alphabet'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const short = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`
const long = (day: string) => `${Number(day.slice(8, 10))} ${LONG_MONTHS[Number(day.slice(5, 7)) - 1]}`

/** this device remembers how many stripes it last showed for a year, so only a new one knits in */
export const scarfSeenKey = (year: number) => `hannas-reading-list:az-scarf-seen:${year}`

function seenCount(year: number): number | null {
  try {
    const raw = window.localStorage.getItem(scarfSeenKey(year))
    if (raw === null) return null
    const v = Number(raw)
    return Number.isInteger(v) && v >= 0 ? v : null
  } catch {
    return null
  }
}

const TASSELS = ['cream', 'pink', 'cream', 'pink', 'cream']

/**
 * "Your scarf" on the A–Z plan page (T-0249): a stripe for every finished title letter, in the
 * order finished, coloured from the book's cover; tassels and a Finished! tag at 26. Lies flat
 * and grows right on a wide card, hangs and grows down on a narrow one. See azScarf.ts.
 */
export function AzScarf({ books, year, today }: { books: Book[]; year: number; today: string }) {
  const scarf = useMemo(() => azScarf(books, year, today), [books, year, today])
  const count = scarf.stripes.length
  // what this device showed last time: stripes after it knit in once (none on a first visit)
  const seen = useMemo(() => (typeof window === 'undefined' ? null : seenCount(year)), [year])
  useEffect(() => {
    try {
      window.localStorage.setItem(scarfSeenKey(year), String(count))
    } catch {
      // private mode: every visit is a first one, nothing knits in
    }
  }, [year, count])
  const isNew = (i: number) => seen !== null && i >= seen

  const needle = (
    <span className="azscarf-needle" aria-hidden>
      <span className="azscarf-needle-tip" />
    </span>
  )

  if (count === 0)
    return (
      <div className="azscarf azscarf-empty">
        <div className="azscarf-caston" aria-hidden>
          {needle}
          <span className="azscarf-caston-row" />
        </div>
        <p className="muted">Your scarf starts with your first letter.</p>
      </div>
    )

  const order = scarf.stripes.map((s) => s.letter).join(', ')
  const name = scarf.finished
    ? `Your scarf is finished: all ${LETTERS.length} letters, knitted in this order: ${order}, finished ${long(scarf.finishedOn!)}.`
    : `Your scarf: ${count} of ${LETTERS.length} letters, knitted in this order: ${order}.`
  const tassels = (end: 'start' | 'end') => (
    <span className={`azscarf-tassels ${end}${scarf.finished && isNew(count - 1) ? ' swing' : ''}`} aria-hidden>
      {TASSELS.map((c, i) => (
        <span key={i} className={`azscarf-strand ${c}`} />
      ))}
    </span>
  )

  return (
    <div className={`azscarf${scarf.finished ? ' finished' : ''}`}>
      <div className="azscarf-wrap" role="img" aria-label={name}>
        {scarf.finished && tassels('start')}
        <div className="azscarf-body" aria-hidden>
          {scarf.stripes.map((s, i) => (
            <span
              key={s.letter}
              className={`azscarf-stripe${isNew(i) ? ' new' : ''}`}
              style={{ '--yarn': s.yarn, '--stitch-ink': s.ink } as React.CSSProperties}
              title={`${s.letter} · ${s.book.title} · ${short(s.day)}`}
            >
              <span className="azscarf-letter">{s.letter}</span>
            </span>
          ))}
        </div>
        {scarf.finished ? tassels('end') : needle}
      </div>
      {scarf.finished ? (
        <p className="azscarf-foot" aria-hidden>
          <span className="knit-tag knit-tag-new">Finished!</span>
          <span className="muted">{short(scarf.finishedOn!)}</span>
        </p>
      ) : (
        <p className="azscarf-foot muted" aria-hidden>
          {count} of {LETTERS.length} letters
        </p>
      )}
    </div>
  )
}

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import { jarsIn, shelvesOf } from '#/lib/sweetShop'
import type { Jar } from '#/lib/sweetShop'
import { SHOP_PIECES, forgetSheets, jarFiles, loadPicture } from '#/lib/sweets/pictures'
import { JarShelf } from './JarShelf'
import { LabelCard, YearSign, besideOf, placeLabel, roomBeside, useOpenLabel, useYearFlip } from './yearShop'
import { isSweetPreview, sweetDemoBooks } from '#/lib/sweetShopDemo'
import type { SweetPreview } from '#/lib/sweetShopDemo'

/** `?preview=sweets|sweets-empty` on the dev server: made-up books, never the real shelf. */
function sweetPreview(): SweetPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return isSweetPreview(p) ? p : null
}

/** From one shelf to the next, in units of a jar (styles.css). */
const SHELF = 95

/** How many jars stand on a shelf, and how many px a jar's unit is: the jars stand free of each other on every width. */
export function shopRoom(width: number): { per: number; unit: number } {
  const per = width < 640 ? 5 : 9
  // the jars' places are the window less the page's and the shelf's own edges; the widest picture is 48 units
  return per === 5 ? { per, unit: Math.min(1.32, (width - 72) / (5 * 48)) } : { per, unit: Math.min(2, (width - 96) / (9 * 48)) }
}

/** Whether the largest sleep read stands in the middle of a shelf: its moon reaches up to the bracket above. */
const moonUnderMiddle = (row: readonly Jar[] | undefined, per: number) => {
  const jar = row?.[(per - 1) / 2]
  return !!jar && jar.sleep && jar.size === 'XL'
}

function useRoom() {
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 390 : window.innerWidth))
  useEffect(() => {
    const on = () => setWidth(window.innerWidth)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return shopRoom(width)
}

/** Whether the shop's own pictures have come: all of them, or the plain shop stays. */
function useShopPieces(): boolean {
  const [came, setCame] = useState(false)
  useEffect(() => {
    let gone = false
    Promise.all(Object.values(SHOP_PIECES).map(loadPicture)).then(
      () => gone || setCame(true),
      () => {},
    )
    return () => {
      gone = true
      forgetSheets()
    }
  }, [])
  return came
}
const PIECES = Object.fromEntries(Object.entries(SHOP_PIECES).map(([name, src]) => [`--shop-${name}`, `url("${src}")`])) as CSSProperties

interface Props {
  books: Book[]
  onShowBook?: (id: string) => void
  /** for tests: the day it opens on */
  now?: Date
}

/**
 * The 🍬 Sweet shop page (Hanna, 25 December 2026, T-0265): one shop per year, a sweet jar for
 * every book she finished that year, in finish order on wooden shelves. Tap a jar for its label.
 * Shop, jars and sweets are pictures of round 3D toys (T-0279, D-0169).
 */
export function SweetShopPage({ books: realBooks, onShowBook, now }: Props) {
  const current = (now ?? new Date()).getFullYear()
  const preview = sweetPreview()
  const books = useMemo(() => (preview ? sweetDemoBooks(preview, current) : realBooks), [preview, realBooks, current])
  const { shown, earlier, later, setYear } = useYearFlip(books, current)
  const jars = useMemo(() => jarsIn(books, shown), [books, shown])
  const files = useMemo(() => jarFiles(jars), [jars])
  const { per: perShelf, unit } = useRoom()
  const painted = useShopPieces()
  const shelves = shelvesOf(jars, perShelf)
  const { open, setOpen, cardRef } = useOpenLabel('.sweet-jar', shown)
  const openJar = jars.find((j) => j.book.id === open) ?? null
  const glass = `sweet-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  /** on a wide screen the label stands next to the tapped jar: its left edge on the shelf, in px */
  const [beside, setBeside] = useState<number | null>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  // it begins at the top of its shelf, and moves so that all of it stands inside the shop, in sight
  // between the page's tabs and the window's bottom (T-0303)
  useLayoutEffect(() => {
    const card = cardRef.current
    const shop = card?.closest<HTMLElement>('.sweet-shop')
    const shelf = card?.closest('.sweet-shelf-wrap')
    if (!card || !shop || !shelf) return
    const top = shelf.getBoundingClientRect().top - shop.getBoundingClientRect().top
    card.style.top = `${placeLabel({ left: beside ?? 0, top }, card, shop) - top}px`
  }, [open, beside, cardRef])

  return (
    <div className="dashboard">
    <div className={`sweet-shop${painted ? ' is-painted' : ''}`} style={{ '--u': `${unit}px`, ...(painted && PIECES) } as CSSProperties}>
      <svg className="sweet-defs" aria-hidden width="0" height="0">
        <defs>
          <linearGradient id={glass} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#eef6f7" stopOpacity="0.75" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#dbe9ec" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="sweet-awning" aria-hidden />
      <YearSign title={`Sweet shop · ${shown}`} earlier={earlier} later={later} onGo={setYear} />
      <div className="sweet-shelves" role="group" aria-label={`Sweet jars of ${shown}`}>
        {shelves.map((row, i) => (
          <div key={i} className="sweet-shelf-wrap">
            <JarShelf
              row={row}
              files={files}
              first={typeof window !== 'undefined' && i * SHELF * unit < window.innerHeight}
              perShelf={perShelf}
              unit={unit}
              glass={glass}
              open={open}
              onTap={(id, jar) => {
                itemRef.current = jar
                setBeside(roomBeside() ? (besideOf(jar, '.sweet-shelf-wrap')?.left ?? null) : null)
                setOpen((o) => (o === id ? null : id))
              }}
            >
              {jars.length === 0 && i === 1 && <p className="sweet-empty-sign">Finish a book to fill the first jar</p>}
            </JarShelf>
            <div className={`sweet-plank${moonUnderMiddle(shelves[i + 1], perShelf) ? ' is-over-moon' : ''}`} aria-hidden>
              <span />
            </div>
            {openJar && row.includes(openJar) && (
              <LabelCard item={openJar} onShowBook={onShowBook} accent="pink" onClose={() => setOpen(null)} itemOf={() => itemRef.current} cardRef={cardRef} at={perShelf > 5 && beside !== null ? { left: beside, top: 0 } : null} />
            )}
          </div>
        ))}
      </div>
    </div>
    </div>
  )
}

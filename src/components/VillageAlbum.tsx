import { useId, useMemo } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import { PIECES_PER_COTTAGE, longDay, nextPiece, residentFor, village } from '#/lib/cottage'
import type { Cottage } from '#/lib/cottage'
import { creatureStill } from './creatures/stillPaths'
import { CottageArt } from './CottageArt'
import type { Resident } from './CottageArt'

/** A finished cottage's resident: the pet whose turn it was, as its still picture. */
export function cottageResident(cottage: Cottage, pets: readonly Pet[]): Resident | undefined {
  if (!cottage.done) return undefined
  const pet = residentFor(cottage.index, cottage.finishedOn, pets)
  if (!pet) return { name: 'A little visitor' }
  return { src: creatureStill(pet.species, pet.stage, pet.shiny), name: pet.name }
}

/**
 * The village album (Hanna, 4 December 2026): the cottage being built and every finished one,
 * newest first, each with its resident, the day it was finished and the books that built it (a
 * tap opens the book). Self-contained: it works everything out from the books and pets it is given,
 * so an albums page can show it as it is.
 */
export function VillageAlbum({
  books,
  pets = [],
  today = localDay(),
  onShowBook,
  headingLevel = 2,
}: {
  books: Book[]
  pets?: readonly Pet[]
  today?: string
  onShowBook?: (id: string) => void
  headingLevel?: 2 | 3
}) {
  const v = useMemo(() => village(books, today), [books, today])
  const H = headingLevel === 2 ? 'h2' : 'h3'
  const done = v.done.length
  return (
    <section className="village-album" aria-label="Your village">
      <H className="village-title">Your village</H>
      <p className="muted small-text village-sum">
        {done === 0
          ? 'Your first cottage is going up. Every book you finish from your pile adds a piece.'
          : `${done} ${done === 1 ? 'cottage' : 'cottages'} finished · ${v.total} ${v.total === 1 ? 'book' : 'books'} from your pile`}
      </p>
      <ul className="village-list">
        <AlbumCottage cottage={v.current} pets={pets} onShowBook={onShowBook} />
        {[...v.done].reverse().map((c) => (
          <AlbumCottage key={c.index} cottage={c} pets={pets} onShowBook={onShowBook} />
        ))}
      </ul>
    </section>
  )
}

function AlbumCottage({ cottage, pets, onShowBook }: { cottage: Cottage; pets: readonly Pet[]; onShowBook?: (id: string) => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const resident = cottageResident(cottage, pets)
  const left = PIECES_PER_COTTAGE - cottage.pieces
  return (
    <li className={`village-cottage${cottage.done ? ' done' : ' building'}`}>
      <div className="village-pic">
        <CottageArt uid={uid} palette={cottage.palette} pieces={cottage.pieces} ghostNext={!cottage.done} resident={resident} wave />
      </div>
      <div className="village-about">
        <p className="village-name">
          Cottage {cottage.index + 1}
          {!cottage.done && <span className="village-tag">being built</span>}
        </p>
        {cottage.done ? (
          <p className="small-text">
            {resident?.name ?? 'Someone'} lives here · finished {cottage.finishedOn ? longDay(cottage.finishedOn) : ''}
          </p>
        ) : (
          <p className="small-text">
            {cottage.pieces} of {PIECES_PER_COTTAGE} pieces · next: {nextPiece(cottage).label} · {left} {left === 1 ? 'book' : 'books'} to go
          </p>
        )}
        {cottage.steps.length > 0 ? (
          <>
            <p className="muted small-text village-built-by">Built from</p>
            {/* a compact row of spines, one per book (Hanna, 5 Dec 2026): a tap opens the book */}
            <ul className="village-books" aria-label={`The ${cottage.steps.length} books that built cottage ${cottage.index + 1}`}>
              {cottage.steps.map((s) => (
                <li key={`${s.book.id}-${s.day}`}>
                  <button
                    type="button"
                    className="village-book"
                    title={s.book.title}
                    aria-label={s.book.title}
                    onClick={() => onShowBook?.(s.book.id)}
                    disabled={!onShowBook}
                    style={{ background: s.book.color }}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted small-text">A fresh plot, waiting for its first book.</p>
        )}
      </div>
    </li>
  )
}

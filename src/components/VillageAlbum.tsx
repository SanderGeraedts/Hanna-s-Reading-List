import { useId, useMemo } from 'react'
import { festivalKeepsakes, keepsakeLine as festivalKeepsakeLine, readDays } from '#/lib/festivals'
import { FestivalKeepsakeArt } from './FestivalScene'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import { PIECES_PER_COTTAGE, longDay, nextPiece, residentFor, showsComingSoon, village } from '#/lib/cottage'
import type { Cottage } from '#/lib/cottage'
import { BUILDINGS, comingSoon, villagerOf } from '#/lib/surprise'
import { keepsakeLine, keepsakes as keepsakesOf, tasteLine } from '#/lib/villagers'
import type { Keepsake } from '#/lib/villagers'
import type { VillageRecord } from '#/lib/villageStore'
import { creatureStill } from './creatures/stillPaths'
import { CottageArt } from './CottageArt'
import type { Resident } from './CottageArt'
import { TreehouseArt } from './podcasts/TreehouseArt'
import { PIECES_PER_TREEHOUSE } from '#/lib/podcasts/treehouse'
import type { FinishedTreehouse } from '#/lib/podcasts/treehouse'
import { treehouseBuiltLine } from '#/lib/villagePage'

/** A finished cottage's resident: the pet whose turn it was, as its still picture. */
export function cottageResident(cottage: Cottage, pets: readonly Pet[]): Resident | undefined {
  if (!cottage.done || cottage.surprise) return undefined
  const pet = residentFor(cottage.home ?? cottage.index, cottage.finishedOn, pets)
  if (!pet) return { name: 'A little visitor' }
  return { src: creatureStill(pet.species, pet.stage, pet.shiny), name: pet.name }
}

/** "Cottage 3", or "The bookshop" for a surprise building. */
export const placeName = (c: Pick<Cottage, 'index' | 'surprise'>) =>
  c.surprise ? BUILDINGS[c.surprise.kind].name.replace(/^the /, 'The ') : `Cottage ${c.index + 1}`

/**
 * The village album (Hanna, 4 December 2026): the plot being built and every finished building,
 * newest first, each with who lives there, the day it was finished and the books that built it (a
 * tap opens the book). Surprise buildings (5 December 2026) show their villager, their taste and
 * the keepsakes they left. Self-contained: it works everything out from the books, pets and the
 * suggestions note it is given, so an albums page can show it as it is.
 */
export function VillageAlbum({
  books,
  pets = [],
  today = localDay(),
  onShowBook,
  headingLevel = 2,
  suggestions,
}: {
  books: Book[]
  pets?: readonly Pet[]
  today?: string
  onShowBook?: (id: string) => void
  headingLevel?: 2 | 3
  /** her villagers' suggestions (the `village` extras note), for their keepsakes */
  suggestions?: VillageRecord
}) {
  const v = useMemo(() => village(books, today), [books, today])
  const gifts = useMemo(() => keepsakesOf(books, suggestions), [books, suggestions])
  const H = headingLevel === 2 ? 'h2' : 'h3'
  const done = v.done.length
  // festival keepsakes (T-0175): one per festival that is over, fancier with more reading days
  const festivals = useMemo(() => festivalKeepsakes(readDays(books), today), [books, today])
  return (
    <section className="village-album" aria-label="Your village">
      <H className="village-title">Your village</H>
      <p className="muted small-text village-sum">
        {done === 0
          ? 'Your first cottage is going up. Every book you finish from your pile adds a piece.'
          : `${done} ${v.done.some((c) => c.surprise) ? (done === 1 ? 'building' : 'buildings') : done === 1 ? 'cottage' : 'cottages'} finished · ${v.total} ${v.total === 1 ? 'book' : 'books'} from your pile`}
      </p>
      <ul className="village-list">
        <AlbumCottage cottage={v.current} pets={pets} onShowBook={onShowBook} />
        {[...v.done].reverse().map((c) => (
          <AlbumCottage key={c.index} cottage={c} pets={pets} onShowBook={onShowBook} gifts={gifts.get(c.index)} />
        ))}
      </ul>
      {festivals.length > 0 && (
        <>
          <H className="village-title fs-album-title">Festival keepsakes</H>
          <ul className="fs-album">
            {festivals.map((k) => (
              <li key={k.festival.start}>
                <FestivalKeepsakeArt id={k.festival.info.id} tier={k.tier} />
                <span className="small-text">{festivalKeepsakeLine(k)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function AlbumCottage({ cottage, pets, onShowBook, gifts = [] }: { cottage: Cottage; pets: readonly Pet[]; onShowBook?: (id: string) => void; gifts?: Keepsake[] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const resident = cottageResident(cottage, pets)
  const villager = cottage.done && cottage.surprise ? villagerOf(cottage.surprise.kind, cottage.surprise.round) : undefined
  const left = PIECES_PER_COTTAGE - cottage.pieces
  // a surprise stays a secret until its "Coming soon" sign goes up
  const name = cottage.done || showsComingSoon(cottage) ? placeName(cottage) : placeName({ index: cottage.index })
  const lower = name.charAt(0).toLowerCase() + name.slice(1)
  return (
    <li className={`village-cottage${cottage.done ? ' done' : ' building'}`}>
      <div className="village-pic">
        <CottageArt
          uid={uid}
          palette={cottage.palette}
          pieces={cottage.pieces}
          ghostNext={!cottage.done}
          resident={resident}
          villager={villager}
          keepsakes={gifts.length}
          surprise={cottage.surprise}
          wave
        />
      </div>
      <div className="village-about">
        <p className="village-name">
          {name}
          {!cottage.done && <span className="village-tag">being built</span>}
        </p>
        {villager ? (
          <>
            <p className="small-text">
              {villager.name}
              {villager.cousinOf ? ` (${villager.cousinOf})` : ''} lives here · opened {cottage.finishedOn ? longDay(cottage.finishedOn) : ''}
            </p>
            <p className="muted small-text">{tasteLine(villager)}</p>
            {gifts.length > 0 && (
              <p className="small-text village-gifts">
                🎁 {keepsakeLine(villager, gifts.length)}: for {gifts.map((g) => g.book.title).join(', ')}
              </p>
            )}
          </>
        ) : cottage.done ? (
          <p className="small-text">
            {resident?.name ?? 'Someone'} lives here · finished {cottage.finishedOn ? longDay(cottage.finishedOn) : ''}
          </p>
        ) : (
          <p className="small-text">
            {cottage.pieces} of {PIECES_PER_COTTAGE} pieces · next: {nextPiece(cottage).label} · {left} {left === 1 ? 'book' : 'books'} to go
          </p>
        )}
        {!cottage.done && showsComingSoon(cottage) && <p className="small-text cottage-soon">🪧 {comingSoon(cottage.surprise!.kind)}</p>}
        {cottage.steps.length > 0 ? (
          <>
            <p className="muted small-text village-built-by">Built from</p>
            {/* a compact row of spines, one per book (Hanna, 5 Dec 2026): a tap opens the book */}
            <ul className="village-books" aria-label={`The ${cottage.steps.length} books that built ${lower}`}>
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

/**
 * A finished treehouse's page in the village album (T-0173, 9 December 2026): the drawing with its
 * forest animal, the day it was finished (while still kept), "Built from 20 episodes" and, for the
 * newest only, the podcasts of its remembered episodes.
 */
export function TreehouseAlbumPage({ tree, podcasts = [] }: { tree: FinishedTreehouse; podcasts?: readonly string[] }) {
  return (
    <section className="village-album village-tree-page" aria-label={`Treehouse ${tree.index + 1}`}>
      <div className="village-pic">
        <TreehouseArt pieces={PIECES_PER_TREEHOUSE} resident={tree.animal.emoji} />
      </div>
      <div className="village-about">
        <p className="village-name">
          <span aria-hidden>🌳 </span>Treehouse {tree.index + 1}
        </p>
        <p className="small-text">
          {tree.animal.name} lives here{tree.day ? ` · finished ${longDay(tree.day)}` : ''}
        </p>
        <p className="muted small-text">{treehouseBuiltLine()}</p>
        {podcasts.length > 0 && <p className="small-text">🎧 {podcasts.join(', ')}</p>}
      </div>
    </section>
  )
}

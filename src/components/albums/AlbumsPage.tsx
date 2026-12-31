import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { albumInfo, albumShelf, markAlbumSeen, readSeenAlbums, swipeTurn, turnPage } from '#/lib/albums'
import type { AlbumCounts, AlbumId, SeenAlbums, ShelfAlbum } from '#/lib/albums'
import { SPECIES, TIERS } from '#/lib/creatures/species'
import { bingoAlbum } from '#/lib/bingoAlbum'
import { skyNow, starSky } from '#/lib/stars/starSky'
import { CONSTELLATIONS } from '#/lib/stars/constellations'
import { RARE_SHEEP, allSheep, yearFlock } from '#/lib/garden/sheep'
import { quiltAlbum, quiltLine } from '#/lib/night/quilt'
import { yearAlbum } from '#/lib/garden/album'
import { seasonSet } from '#/lib/garden/treasures'
import { christmasDays } from '#/lib/christmas'
import { celebrationCollection } from '#/lib/celebrationExtras'
import { village } from '#/lib/cottage'
import type { Treasure } from '#/lib/shelfTreasures'
import type { Match } from '#/lib/darts/game'
import { useCreatures } from '../creatures/CreaturesContext'
import { useMedia } from '../creatures/pageHooks'
import { useSay } from '../creatures/parts'
import { Album } from '../creatures/Album'
import { GardenAlbum } from '../garden/GardenAlbum'
import { useGarden } from '../garden/useGarden'
import { CollectionBox, MemoryCards, useGardenMore } from '../garden/GardenMore'
import { SheepCard } from '../garden/SheepCard'
import { BingoAlbum } from '../BingoAlbum'
import { PostcardAlbum } from '../dog/DogWalks'
import { useDog } from '../dog/DogContext'
import { GoldenStar } from '../night/HillPicture'
import { ConstellationStory } from '../StarSky'
import { QuiltPicture } from '../night/QuiltPicture'
import { nightQuiltDemo, nightQuiltPreview } from '#/lib/nightQuiltDemo'
import { Trophies } from '../darts/Sections'
import { ShelfTreasuresCollection } from '../ShelfTreasuresCollection'
import { CelebrationsCollection } from '../CelebrationsCollection'
import { useCelebrationSettings } from '../useCelebrations'
import { TreehouseAlbumPage, VillageAlbum } from '../VillageAlbum'
import { forestOf } from '#/lib/podcasts/treehouse'
import type { Treehouse } from '#/lib/podcasts/treehouse'
import type { Podcast } from '#/lib/podcasts/store'
import { newestTreehousePodcasts, villageTreehouse } from '#/lib/villagePage'
import { RainbowBow } from './RainbowBow'
import { BlanketDialog } from '../blanket/BlanketDialog'
import { BlanketPage } from '../blanket/BlanketPicture'
import { useKeptDays } from '../KeptDaysContext'
import { nookPreview } from '../useNook'
import { allFinishes, finishYears } from '#/lib/blanket/finishes'
import { blanketDemoBooks, isBlanketPreview } from '#/lib/blanketDemo'
import { ConcertTickets } from '../ConcertTickets'
import { concertTickets } from '#/lib/concerts'
import type { Concert } from '#/lib/concerts'
import { editions } from '#/lib/bookbinding'
import type { Bind } from '#/lib/bookbinding'
import { SpecialEditionsAlbum } from '../games/BindingArt'
import type { VillageRecord } from '#/lib/villageStore'
import type { Post } from '#/lib/bookPost/store'
import { BookPostcardAlbum } from '../games/BookPostcards'
import { BlindDateStickers } from '../BlindDateCard'
import { finishedBlindDates } from '#/lib/blindDate'
import { FeltDefs, FeltPatch } from '../FeltPatch'
import type { FeltColour, PatchShape } from '#/lib/feltPatch'

interface Props {
  books: Book[]
  /** whose blanket squares this device has seen */
  accountId?: string | null
  /** open at this album (from an "In your albums →" link or ?album=) */
  start?: AlbumId | null
  onShowBook?: (id: string) => void
  /** her darts game's matches, for the Trophies album (null before the kick-off) */
  darts?: { matches: Match[]; nick: string; worm: string } | null
  /** her shelf treasures (Souvenirs) */
  treasures?: { all: readonly Treasure[]; dogPoints?: number; shelf?: readonly Treasure[] }
  /** her bingo swaps (D-0067) */
  swaps?: ReadonlyMap<string, string>
  /** her concerts: each one's ticket, from the morning after, on the Celebrations album's Concerts page */
  concerts?: Concert[]
  /** her villagers' suggestions (the `village` extras note), for their keepsakes */
  villageNote?: VillageRecord
  /** her podcast treehouse: a page per finished treehouse in the village album (T-0173) */
  treehouse?: Treehouse
  /** her podcasts, to name the newest treehouse's */
  podcasts?: readonly Podcast[]
  /** her bindery (Bookbinding, T-0167), for the Special editions album */
  bind?: Bind
  /** her Book post (the `post` extras key), for the thank-you postcards */
  bookPost?: Post
  today?: string
}

interface Page {
  key: string
  title: string
  node: ReactNode
}

const ALL_FINDS = (['spring', 'summer', 'autumn', 'winter'] as const).reduce((n, s) => n + seasonSet(s).length, 0)

/**
 * The 📚 Albums page (Hanna, 5 December 2026): her twelve albums as scrapbooks leaning on a shelf
 * in a pastel book nook, each spine with its icon and how full it is, and a pastel rainbow bow on
 * one with something new since she last opened it (this device). An album opens like a book, page
 * by page with ‹ › or a swipe; its pages are the album cards that used to sit on their own pages.
 */
export function AlbumsPage({ books, accountId = null, start = null, onShowBook, darts = null, treasures, swaps, concerts, villageNote, treehouse, podcasts, bind, bookPost, today = localDay() }: Props) {
  const { c } = useCreatures(books)
  const { garden } = useGarden(books)
  const more = useGardenMore(books, garden)
  const [said, say] = useSay()
  const dog = useDog()
  const [card, setCard] = useState<string | null>(null)
  const celebrations = useCelebrationSettings()

  const sky = useMemo(() => starSky(books, today), [books, today])
  const sheep = useMemo(() => allSheep(books, today), [books, today])
  const [quiltDemo] = useState(() => nightQuiltDemo(nightQuiltPreview()))
  const quilts = useMemo(() => (quiltDemo?.quilt ? [quiltDemo.quilt] : quiltAlbum(quiltDemo?.books ?? books, today).filter((q) => q.sheep > 0)), [quiltDemo, books, today])
  // the nook's blankets (T-0293): its dev previews have made-up books, here too
  const preview = nookPreview()
  const crocheted = useMemo(() => (isBlanketPreview(preview) ? blanketDemoBooks(preview) : books), [preview, books])
  const finishes = useMemo(() => allFinishes(crocheted), [crocheted])
  const kept = useKeptDays()
  const [blanket, setBlanket] = useState<number | null>(null)
  const bingo = useMemo(() => bingoAlbum(books, today, swaps), [books, today, swaps])
  const keepsakes = useMemo(() => celebrationCollection(christmasDays(books), today, celebrations), [books, today, celebrations])
  const homes = useMemo(() => village(books, today), [books, today])
  const tickets = useMemo(() => concertTickets(concerts, today), [concerts, today])
  const specials = useMemo(() => editions(bind, books), [bind, books])
  // finished blind dates' heart-and-ribbon stickers, a page of the Celebrations album (T-0179)
  const blindDates = useMemo(() => finishedBlindDates(books), [books])
  const pictures = useMemo(
    () => garden.years.reduce((n, y) => n + yearAlbum(books, y.path, y.year, garden.today).length, 0),
    [books, garden.years, garden.today],
  )

  const counts: AlbumCounts = useMemo(() => {
    const rare = sheep.filter((s) => s.kind !== 'white')
    const won = darts?.matches.filter((m) => m.winner === 'her').length ?? 0
    return {
      creatures: { have: c.found.size, total: SPECIES.length },
      garden: { have: pictures },
      bingo: { have: bingo.length },
      postcards: { have: dog?.met ? dog.walk.postcards.length : 0 },
      stars: { have: new Set(sky.finished.map((l) => l.c.id)).size, total: CONSTELLATIONS.length, mark: sky.finished.length },
      sheep: { have: new Set(rare.map((s) => s.kind)).size, total: RARE_SHEEP.length, mark: rare.length },
      quilts: { have: quilts.reduce((n, q) => n + q.squares.length, 0) },
      blankets: { have: finishes.filter((f) => f.day).length },
      trophies: { have: won },
      souvenirs: { have: treasures?.all.length ?? 0 },
      finds: { have: more.treasures.found.size, total: ALL_FINDS },
      celebrations: { have: keepsakes.reduce((n, g) => n + g.entries.filter((e) => e.state === 'found').length, 0) + tickets.length + blindDates.length },
      village: { have: homes.done.length },
      editions: { have: specials.length },
      bookpost: { have: bookPost?.c?.length ?? 0 },
    }
  }, [bookPost,c.found.size, pictures, bingo.length, dog, sky.finished, sheep, quilts, finishes, darts, treasures, more.treasures.found.size, keepsakes, tickets.length, homes.done.length, specials.length, blindDates.length])

  const [seen, setSeen] = useState<SeenAlbums>(() => readSeenAlbums())
  const shelf = useMemo(() => albumShelf(counts, seen), [counts, seen])
  const [open, setOpen] = useState<AlbumId | null>(start)
  useEffect(() => setOpen(start), [start])
  // opening an album takes its bow off (on this device)
  useEffect(() => {
    if (!open) return
    const count = counts[open]
    setSeen(markAlbumSeen(open, count?.mark ?? count?.have ?? 0))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const empty = (text: string): Page[] => [{ key: 'empty', title: '', node: <p className="album-empty">{text}</p> }]

  const pagesOf = (id: AlbumId): Page[] => {
    switch (id) {
      case 'creatures':
        return TIERS.map((t) => ({ key: t, title: '', node: <Album c={c} tier={t} /> }))
      case 'garden': {
        const years = [...garden.years].map((y) => y.year).sort((a, b) => b - a)
        return years.length
          ? years.map((y) => ({ key: String(y), title: '', node: <GardenAlbum books={books} garden={garden} year={y} startOpen /> }))
          : empty('Your first garden picture comes at the end of the season.')
      }
      case 'bingo':
        return bingo.length
          ? [{ key: 'cards', title: 'Full cards', node: <BingoAlbum books={books} year={Number(today.slice(0, 4))} swaps={swaps} onShowBook={onShowBook} /> }]
          : empty('A full bingo card is the first page of this album.')
      case 'postcards':
        return dog?.met
          ? [{ key: 'cards', title: 'From her walks', node: <PostcardAlbum dog={dog} open={card} setOpen={setCard} /> }]
          : empty('Every town you and your dog reach on a walk sends a postcard.')
      case 'stars': {
        const now = skyNow(sky, today)
        const list = [...sky.finished].reverse()
        const pages: Page[] = list.map((l) => ({
          key: `${l.c.id}-${l.doneOn}`,
          title: '',
          node: <ConstellationStory l={l} books={books} onShowBook={onShowBook} figure Star={GoldenStar} />,
        }))
        if (now.filling && now.lit > 0)
          pages.push({ key: 'filling', title: 'Being lit now', node: <ConstellationStory l={now.filling} books={books} onShowBook={onShowBook} figure Star={GoldenStar} /> })
        return pages.length ? pages : empty('Your first sleep read lights the first star.')
      }
      case 'sheep': {
        const years = [...new Set(sheep.map((s) => Number(s.day.slice(0, 4))))].sort((a, b) => b - a)
        return years.length
          ? years.map((y) => ({ key: String(y), title: `The ${y} flock`, node: <SheepCard flock={yearFlock(books, y, today)} /> }))
          : empty('Every night with a sleep read brings a sheep; now and then a rare one.')
      }
      case 'quilts':
        return quilts.length
          ? quilts.map((q) => ({
              key: String(q.year),
              title: `The ${q.year} quilt`,
              node: (
                <div className="album-quilt">
                  <QuiltPicture quilt={q} label={`The ${q.year} quilt, ${quiltLine(q)}`} />
                  <p className="small-text">{quiltLine(q)}</p>
                </div>
              ),
            }))
          : empty("Every month's sheep become a square of the year's quilt on the 1st of the next month.")
      case 'blankets': {
        const years = finishYears(finishes)
        return years.length
          ? years.map((y) => ({ key: String(y), title: `The ${y} blanket`, node: <BlanketPage year={y} all={finishes} onOpen={() => setBlanket(y)} /> }))
          : empty('Finish a book and its square starts your first blanket.')
      }
      case 'trophies':
        return darts
          ? [{ key: 'shelf', title: '', node: <Trophies matches={darts.matches} nick={darts.nick} worm={darts.worm} books={new Map(books.map((b) => [b.id, b]))} onShowBook={onShowBook} /> }]
          : empty('Win a darts match against The Bookworm for your first trophy.')
      case 'souvenirs':
        return [{ key: 'all', title: 'Shelf treasures', node: <ShelfTreasuresCollection treasures={treasures?.all ?? []} shelf={treasures?.shelf} dogPoints={treasures?.dogPoints} /> }]
      case 'finds': {
        const pages: Page[] = []
        if (more.treasures.found.size > 0) pages.push({ key: 'box', title: '', node: <CollectionBox more={more} /> })
        pages.push({ key: 'memory', title: '', node: <MemoryCards books={books} more={more} onSay={say} /> })
        return pages
      }
      case 'celebrations':
        return [
          { key: 'all', title: 'Keepsakes', node: <CelebrationsCollection books={books} settings={celebrations} /> },
          // her concert tickets (Hanna, 5 December 2026): a page of their own once the first is kept
          ...(tickets.length ? [{ key: 'concerts', title: '🎼 Concerts', node: <ConcertTickets tickets={tickets} /> }] : []),
          ...(blindDates.length ? [{ key: 'blind-dates', title: '💝 Blind dates', node: <BlindDateStickers books={blindDates} onShowBook={onShowBook} /> }] : []),
        ]
      case 'village':
      {
        // a simple page per finished treehouse after the village, newest first (T-0173)
        const trees = villageTreehouse(treehouse, today)
        const done = forestOf(trees).done
        const names = newestTreehousePodcasts(trees, podcasts)
        return [
          { key: 'all', title: '', node: <VillageAlbum books={books} pets={c.pets} today={today} onShowBook={onShowBook} headingLevel={3} suggestions={villageNote} /> },
          ...[...done].reverse().map((t, i) => ({ key: `tree-${t.index}`, title: '', node: <TreehouseAlbumPage tree={t} podcasts={i === 0 ? names : []} /> })),
        ]
      }
      case 'editions':
        return specials.length
          ? [{ key: 'shelf', title: 'Your special shelf', node: <SpecialEditionsAlbum items={specials} onShowBook={onShowBook} /> }]
          : empty('Rebind a finished book in Bookbinding (🎲 Games) for your first special edition.')
      case 'bookpost':
        return [{ key: 'all', title: 'From your post friends', node: <BookPostcardAlbum post={bookPost} books={books} onShowBook={onShowBook} /> }]
    }
  }

  return (
    <div className="dashboard">
      <div className="albums-page">
        <header className="challenges-head">
          <h1>🖼️ Albums</h1>
        </header>
        {open ? (
          <AlbumBook key={open} album={shelf.find((a) => a.id === open)!} pages={pagesOf(open)} onClose={() => setOpen(null)} />
        ) : (
          <AlbumShelf albums={shelf} onOpen={setOpen} />
        )}
        {blanket !== null && (
          <BlanketDialog
            books={crocheted}
            all={finishes}
            first={blanket}
            today={today}
            accountId={accountId}
            preview={preview}
            kept={isBlanketPreview(preview) ? undefined : kept}
            onShowBook={onShowBook}
            onClose={() => setBlanket(null)}
          />
        )}
        {said && (
          <p className="small-text album-said" role="status">
            {said}
          </p>
        )}
      </div>
    </div>
  )
}

/** Each album's sticker as a sewn-on felt patch (T-0230): a shape and a muted felt that suit it. */
const STICKER_FELT: Record<AlbumId, [PatchShape, FeltColour]> = {
  creatures: ['heart', 'oat'],
  garden: ['scallop', 'sage'],
  bingo: ['star', 'slate'],
  postcards: ['square', 'oat'],
  stars: ['circle', 'slate'],
  sheep: ['scallop', 'oat'],
  quilts: ['heart', 'sage'],
  blankets: ['circle', 'rose'],
  trophies: ['star', 'oat'],
  souvenirs: ['circle', 'rose'],
  finds: ['scallop', 'rose'],
  celebrations: ['star', 'mustard'],
  village: ['square', 'sage'],
  editions: ['heart', 'rose'],
  bookpost: ['square', 'mustard'],
}

/** The fairy lights along the top of the nook: a soft wire and little pastel bulbs. */
function FairyLights() {
  const bulbs = ['#ffb3c7', '#ffe27a', '#9fe0bd', '#a9cdff', '#cfb3ff', '#ffc49a']
  return (
    <svg className="nook-lights" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 8 Q50 30 100 12 T200 12 T300 12 T400 12 T500 12 T600 8" fill="none" stroke="#b9a7c9" strokeWidth={1.5} />
      {Array.from({ length: 18 }, (_, i) => {
        const x = 16 + i * 33.5
        const y = 14 + Math.sin((x / 100) * Math.PI) * 7
        return (
          <g key={i} className="nook-bulb" style={{ animationDelay: `${(i % 6) * 0.4}s` }}>
            <circle cx={x} cy={y + 7} r={9} fill={bulbs[i % bulbs.length]} opacity={0.35} />
            <ellipse cx={x} cy={y + 7} rx={3.6} ry={4.6} fill={bulbs[i % bulbs.length]} />
            <rect x={x - 1.6} y={y + 0.5} width={3.2} height={2.4} rx={0.6} fill="#9b8aa8" />
          </g>
        )
      })}
    </svg>
  )
}

/** The book nook: fairy lights, two shelves of albums (three on a phone), cushions on the window seat. */
function AlbumShelf({ albums, onOpen }: { albums: ShelfAlbum[]; onOpen: (id: AlbumId) => void }) {
  // fifteen spines: on a phone five on each of three shelves, so none is cut off and each can be tapped
  const phone = useMedia('(max-width: 560px)')
  const rows = phone ? [albums.slice(0, 5), albums.slice(5, 10), albums.slice(10)] : [albums.slice(0, 7), albums.slice(7)]
  return (
    <section className="album-nook" aria-label="Your albums">
      <FeltDefs />
      <FairyLights />
      {rows.map((row, r) => (
        <div key={r} className="nook-shelf">
          <ul className="nook-row">
            {row.map((a, i) => (
              <li key={a.id} className="nook-slot" style={{ ['--lean' as string]: `${i === row.length - 1 ? 5 : i === 0 ? -2 : 0}deg` }}>
                <Spine album={a} onOpen={() => onOpen(a.id)} />
              </li>
            ))}
          </ul>
          <div className="nook-plank" aria-hidden="true" />
        </div>
      ))}
      <div className="nook-seat" aria-hidden="true">
        <span className="nook-cushion c1" />
        <span className="nook-cushion c2" />
        <span className="nook-cushion c3" />
      </div>
      <p className="small-text nook-hint">Tap an album to open it. A bow means something new since you last looked.</p>
    </section>
  )
}

function Spine({ album: a, onOpen }: { album: ShelfAlbum; onOpen: () => void }) {
  const pct = Math.round(a.full * 100)
  return (
    <button
      type="button"
      className={`album-spine pattern-${a.pattern}${a.fresh ? ' fresh' : ''}`}
      style={{ ['--cover' as string]: a.cover }}
      aria-label={`${a.name}: ${a.line}${a.fresh ? ', something new' : ''}. Open the album.`}
      onClick={onOpen}
    >
      {a.fresh && <RainbowBow className="spine-bow" size={66} />}
      <span className="spine-icon" aria-hidden>
        {a.icon}
      </span>
      <span className="spine-label" aria-hidden>
        {a.name}
      </span>
      <FeltPatch className="spine-sticker" shape={STICKER_FELT[a.id][0]} colour={STICKER_FELT[a.id][1]}>
        {a.sticker}
      </FeltPatch>
      <span className="spine-fill" aria-hidden title={a.line}>
        <span style={{ height: `${Math.max(pct, a.count.have > 0 ? 6 : 0)}%` }} />
      </span>
      <span className="spine-count" aria-hidden>
        {a.count.total ? `${a.count.have}/${a.count.total}` : a.count.have}
      </span>
    </button>
  )
}

/** An open album: a page at a time, ‹ › or a swipe, Esc or ‹ All albums back to the shelf. */
function AlbumBook({ album, pages, onClose }: { album: ShelfAlbum; pages: Page[]; onClose: () => void }) {
  const [at, setAt] = useState(0)
  const page = pages[Math.min(at, pages.length - 1)]
  const heading = useRef<HTMLHeadingElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => heading.current?.focus(), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowRight') setAt((i) => turnPage(i, 1, pages.length))
      if (e.key === 'ArrowLeft') setAt((i) => turnPage(i, -1, pages.length))
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pages.length, onClose])
  const info = albumInfo(album.id)
  return (
    <section className={`album-book pattern-${info.pattern}`} style={{ ['--cover' as string]: info.cover }} aria-labelledby="album-book-title">
      <div className="album-book-head">
        <button type="button" className="btn small" onClick={onClose}>
          ‹ All albums
        </button>
        <h2 id="album-book-title" ref={heading} tabIndex={-1}>
          <span aria-hidden>{info.icon}</span> {info.name}
        </h2>
        <span className="small-text album-book-count">{album.line}</span>
      </div>
      <div
        className="album-page"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const t = touch.current
          touch.current = null
          if (!t) return
          const turn = swipeTurn(e.changedTouches[0].clientX - t.x, e.changedTouches[0].clientY - t.y)
          if (turn) setAt((i) => turnPage(i, turn, pages.length))
        }}
      >
        {page.title && <p className="album-page-title">{page.title}</p>}
        <div className="album-page-body" key={page.key}>
          {page.node}
        </div>
      </div>
      {pages.length > 1 && (
        <div className="album-turn" role="group" aria-label="Pages">
          <button type="button" className="btn small icon" aria-label="The page before" disabled={at <= 0} onClick={() => setAt((i) => turnPage(i, -1, pages.length))}>
            ‹
          </button>
          <span className="small-text">
            Page {Math.min(at, pages.length - 1) + 1} of {pages.length}
          </span>
          <button type="button" className="btn small icon" aria-label="The page after" disabled={at >= pages.length - 1} onClick={() => setAt((i) => turnPage(i, 1, pages.length))}>
            ›
          </button>
        </div>
      )}
    </section>
  )
}


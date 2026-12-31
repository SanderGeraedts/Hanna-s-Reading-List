import type { PageEdges } from './edges'
import type { BookCharacter } from './characters'
import type { Season } from './garden/seasons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { loadShelf, saveShelf, type RemoteShelf } from '#/server/shelf'
import { seriesGroups } from './series'
import { NOT_SIGNED_IN } from './signedOut'
import { languageName } from './languages'
import { isSortKey, type SortKey } from './sortKeys'
import { dartsGroupFor } from './darts/arrange'
import { mergeBooks } from './merge'

/** 'dnf': did not finish (#187), a book she put aside; it keeps its progress */
export type ReadingStatus = 'want' | 'reading' | 'paused' | 'read' | 'dnf'

export interface Book {
  id: string
  title: string
  authors: string[]
  year?: number
  /** publication date as far as known: "2008", "2008-03" or "2008-03-12"; `year` follows it (#44) */
  published?: string
  /** not out yet: the day it comes out (yyyy-mm-dd); until then it is not on the shelf (#103) */
  releaseDate?: string
  pages?: number
  /** listening time of the audiobook, in minutes (#48) */
  minutes?: number
  isbn?: string
  /** the ISBN ('' for none) a missing ISBN and publication date were last looked up for (#43, #44) */
  factsChecked?: string
  /** Open Library work key, e.g. "/works/OL45804W" */
  workKey?: string
  /** Storytel consumable id, set for books imported from Storytel */
  storytelId?: string
  /** more Storytel ids for the same book, from copies merged into this one */
  storytelIds?: string[]
  /** where Hanna keeps the e-book file, an https:// or http:// link (#185); see ebookLink.ts */
  ebookUrl?: string
  /**
   * what she paid for a bought paperback, hardcover or e-book, in euros with at
   * most two decimals (T-0016); the buying jar spends €5 a coin (D-0024); see price.ts
   */
  price?: number
  /**
   * on her wishlist, not on the shelf (D-0053): a book she wants to buy. It is
   * saved and synced with her books, and counted nowhere — the page splits the
   * library once with shelfBooks()/wishBooks(); see wishlist.ts
   */
  wish?: boolean
  /** where to buy a wish, an https:// or http:// link (D-0053); see wishlist.ts */
  buyUrl?: string
  /** this book came off the wishlist: she bought a wish (D-0086); `addedAt` is the day she did */
  wasWished?: boolean
  /** ids of the copies merged into this book, so they don't come back */
  mergedIds?: string[]
  /** books Hanna said are not the same book, so they aren't suggested for merging */
  notDuplicates?: string[]
  /** URL of the front cover (served through our same-origin proxy so WebGL can use it) */
  coverUrl?: string
  /** width / height of the cover image, used to shape the 3D book */
  coverAspect?: number
  description?: string
  /** coloured or patterned page edges (#98); none: plain paper */
  edges?: PageEdges
  /** Dominant colour used for the spine and back cover */
  color: string
  /**
   * the cover's second colour, a thin band on the spine (two-tone spines, BOOKS A);
   * set only together with `color` by her own action or a new book (D-0027), left out
   * for books from before it: those spines simply have no band
   */
  accent?: string
  /**
   * the spine colour the Rainbow badge counts for this finished book: its colour when "Redo colours
   * from covers" recoloured it after she had finished it, so recolouring never earns (or loses) the
   * badge by itself (BOOKS A); left out = the badge counts `color`, as it always did
   */
  badgeColor?: string
  status: ReadingStatus
  /** reading progress, 0..1 – shown as a bookmark while the book is being read */
  progress?: number
  /** how many times the book has been finished (entered by hand) */
  readCount?: number
  /** her rating, ½ to 5 stars in halves (#100) */
  rating?: number
  /** how spicy (steamy) she found it, 1 to 5 peppers; 0 is No spice, set on purpose */
  spice?: number
  /** a go-to-sleep read: finishing it doesn't ask for a rating */
  sleepRead?: boolean
  /**
   * its whole series is a sleep read: the key of the series it was marked
   * for, so the mark only counts while the book is still in that series
   */
  sleepSeries?: string
  /**
   * answered "Make this a sleep read?" (asked once after a third finish, Hanna, 3 December 2026),
   * so it isn't asked again; for a series every book of it carries the mark
   */
  sleepAsked?: boolean
  /** answered "Is this part of …?" (or joined a series), so it isn't asked again */
  seriesAsked?: boolean
  /** the finish day (yyyy-mm-dd) the rating pop-up last asked about, so no finish is asked twice */
  ratingAsked?: string
  /**
   * answered "Still in the mood for this one?" (T-0294): the start day of the read it was answered
   * for, so it is asked once per read. Not answered, but set back to Reading after a pause:
   * "resumed:" and that day, and the 10 days count from it. Left out = never (D-0002). See lyingStill.ts
   */
  stillAsked?: string
  /** the month ("2027-03") this book is the monthly challenge for (#144); see monthChallenge.ts */
  challengeMonth?: string
  /** the reading journal: a short note per day she read it (yyyy-mm-dd → note); see journal.ts */
  journal?: Record<string, string>
  /**
   * the A–Z letters Hanna picked this book to stand for (#152): "title:2026:T"
   * or "author:2026:M"; see alphabet.ts
   */
  alphabetPicks?: string[]
  /**
   * the days it was finished (yyyy-mm-dd, oldest first), noted from #59 on;
   * books finished before that have none until Hanna fills one in
   */
  finished?: string[]
  /** the days it was started (yyyy-mm-dd, oldest first), noted from #76 on */
  started?: string[]
  /** how much of the book was read on each day: yyyy-mm-dd → share of the book (#76) */
  readingLog?: Record<string, number>
  /** favourite quotes she noted; no longer shown (#84), kept so nothing she typed is lost */
  quotes?: string[]
  /** quotes she gave a heart; no longer shown (#84), kept like `quotes` */
  lovedQuotes?: string[]
  /** series name and number, entered by hand (otherwise read from the title) */
  series?: string
  seriesIndex?: number
  /**
   * the day (yyyy-mm-dd) she typed for the next book of this series (T-0242), kept on the series'
   * highest-numbered book on her shelf; see seriesShelf.ts. Left out = none (D-0002)
   */
  seriesNextOut?: string
  /** the title as it was added, kept while the title is changed by hand */
  originalTitle?: string
  /** every way Hanna has the book, e.g. a paperback and on Storytel (see formatsOf) */
  formats?: BookFormat[]
  /** @deprecated the single format from before `formats`; still read by formatsOf */
  format?: BookFormat
  /** two-letter language code, e.g. "en", "de" */
  language?: string
  /** shelf genres; an empty list means "looked them up, found none" */
  genres?: string[]
  /** where the story is set, from Open Library (looked up once for finished books; an empty list means none known) */
  places?: string[]
  /**
   * her choice for the book's 🛂 passport stamp (T-0255): a map country, a made-up land's name, or
   * "-" for "Not in my passport"; missing means automatic, from `places` (passport.ts)
   */
  passportPlace?: string
  /** story tropes, hers and from the ready list; one spelling per trope (D-0042); see tropes.ts */
  tropes?: string[]
  /**
   * the seasons Hanna says this book is for (D-0072); left out or empty means
   * the season is worked out from its genres and tropes, as it always was.
   * See seasonChallenge.ts
   */
  seasons?: Season[]
  /** the characters of this book; `fav` marks a favourite ♥ (D-0042); see characters.ts */
  characters?: BookCharacter[]
  /** how this book stands on the shelf; left out = standing (D-0044); see pose.ts */
  pose?: 'faceout' | 'flat'
  /**
   * Dust on the pile (dust.ts): the day she last blew dust off this book or opened it after a long
   * wait (the dust clock starts again), and how many times she blew dust off. Left out = never.
   */
  dust?: { off: string; blown?: number }
  /** its place in Up next (upNext.ts), 1 first; left out = not in Up next. Only counts on the pile. */
  upNext?: number
  /**
   * a blind date she said yes to (blindDate.ts, T-0179): the day (yyyy-mm-dd) she unwrapped it and
   * said "Let's read it"; a little bow in Up next, a heart-and-ribbon sticker once finished.
   * Left out = not a blind date (D-0002)
   */
  blindDate?: string
  /** the day (yyyy-mm-dd) she planned to start this pile book, from the Calendar (plannedDays.ts); left out = none */
  planned?: string
  /**
   * the letter an article title ("The Night Circus": T or N) counts for in the title A–Z, as she
   * answered it (D-0144); it counts only while it is one of the title's two letters. Left out = the
   * next word's letter (D-0002); see alphabet.ts
   */
  titleLetter?: string
  /**
   * the A–Z plan letter of this book: "<year>:<letter>", e.g. "2027:T" (D-0144); its start day is
   * `planned`. Left out = not in a plan (D-0002); see azPlan.ts
   */
  azPlan?: string
  /** the day she last said "Keep it on my pile" after a year on it (someday.ts, stillOnPile); left out = never asked */
  pileAsked?: string
  /**
   * The Someday shelf (someday.ts, D-0133): the day (yyyy-mm-dd) this book last joined her pile.
   * Left out = worked out by rule. Only books she moves get it; nothing is set in bulk.
   */
  pileFrom?: string
  /**
   * On the Someday shelf (someday.ts, D-0133): since when; `storytel` for a Storytel save (asked
   * "Still want it?" after 2 weeks); `letGo` once she said No. Left out = worked out by rule.
   */
  someday?: { since: string; storytel?: true; letGo?: true }
  /** reaction stickers (reactions.ts): her taps from the fixed set of ten, several per book; left out = none */
  reactions?: string[]
  /** a signed copy (BOOKS A): a small gold "Signed" sticker on its front cover; left out = not signed (D-0002) */
  signed?: boolean
  /** lent to a friend: to whom, and since when (yyyy-mm-dd) */
  lent?: { to: string; since?: string }
  /** book bingo cards this book filled (#119), kept so a full card stays full; see bingo.ts */
  bingoCards?: FinishedBingoCard[]
  addedAt: number
  /**
   * When the book last changed (ms). When two copies of a shelf meet, the
   * newer edit of a book wins (see shelfMerge.ts); without it, the server's.
   */
  editedAt?: number
}

/** A full book bingo card (#119), remembered on the book that filled it. */
export interface FinishedBingoCard {
  year: number
  /** 1 for the year's first card */
  card: number
  /** the finish that filled it ("yyyy-mm-dd|bookId|n"); the next card counts finishes after it */
  endsAt: string
  /** the square ids, in their places on the card */
  squares: string[]
  /** square id → the book that ticked it ('' when no single book did) */
  ticks: Record<string, string>
}

export type BookFormat =
  | 'paperback'
  | 'hardcover'
  | 'ebook'
  | 'audiobook'
  /** Storytel to listen to: listening time, a CD case (what 'storytel' always meant) */
  | 'storytel'
  /** an e-book on Storytel (Hanna, 30 November): pages, the fabric e-reader */
  | 'storytel-read'
  | 'library'
  | 'borrowed'
  | 'other'

export const FORMAT_LABELS: Record<BookFormat, string> = {
  paperback: 'Paperback',
  hardcover: 'Hardcover',
  ebook: 'E-book',
  audiobook: 'Audiobook',
  storytel: 'Storytel 🎧 listen',
  'storytel-read': 'Storytel 📖 read',
  library: 'From the library',
  borrowed: 'Borrowed',
  other: 'Other',
}

/** Formats you can hold in your hands; they win when a book is in several groups. */
export const PHYSICAL_FORMATS: BookFormat[] = ['paperback', 'hardcover', 'library', 'borrowed']

/** Which group wins for a book with several formats: physical first, then the rest. */
const FORMAT_PRIORITY: BookFormat[] = [
  ...PHYSICAL_FORMATS,
  ...(Object.keys(FORMAT_LABELS) as BookFormat[]).filter((f) => !PHYSICAL_FORMATS.includes(f)),
]

/**
 * Every way Hanna has the book, in the order of FORMAT_LABELS. Books from
 * before `formats` use their single `format`; Storytel imports count as
 * Storytel until she says otherwise.
 */
export function formatsOf(book: Book): BookFormat[] {
  const list = book.formats ?? (book.format ? [book.format] : book.storytelId ? ['storytel' as const] : [])
  return (Object.keys(FORMAT_LABELS) as BookFormat[]).filter((f) => list.includes(f))
}

/** The format a book is grouped under: a physical copy wins over e-book, audiobook or Storytel. */
export function primaryFormat(book: Book): BookFormat | undefined {
  const list = formatsOf(book)
  return FORMAT_PRIORITY.find((f) => list.includes(f))
}

/** The patch that sets a book's formats (and retires the old single field). */
export function withFormats(formats: BookFormat[]): Pick<Book, 'formats' | 'format'> {
  return { formats: (Object.keys(FORMAT_LABELS) as BookFormat[]).filter((f) => formats.includes(f)), format: undefined }
}

export type NewBook = Omit<Book, 'id' | 'addedAt' | 'editedAt' | 'status'> & {
  status?: ReadingStatus
}

export type { SortKey }

export const SORT_LABELS: Record<SortKey, string> = {
  title: 'Title',
  author: 'Author',
  series: 'Series',
  genre: 'Genre',
  language: 'Language',
  format: 'How I have it',
  year: 'Year',
  color: 'Colour',
  added: 'Date added',
  status: 'Reading status',
  rating: 'Rating',
  spice: 'Spice',
  darts: 'Darts',
}

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want: 'Want to read',
  reading: 'Reading',
  paused: 'Paused',
  read: 'Read',
  dnf: 'Did not finish',
}

const STORAGE_KEY = 'hannas-reading-list:v1'
const ARRANGEMENT_KEY = 'hannas-reading-list:arrangement'
/**
 * Set once the shelf this browser had before accounts (under STORAGE_KEY) is
 * safely on the account server. The old copy itself is left in place as a backup.
 */
const MIGRATED_KEY = 'hannas-reading-list:v1:migrated'
/** Netlify functions accept requests up to 6 MB; uploaded covers are the bulk of it */
const SYNC_LIMIT = 5_500_000
const DEBOUNCE_MS = 1200
const RETRY_MS = 30_000

export type SyncStatus =
  /** no account: the shelf lives in this browser only */
  | 'local'
  | 'loading'
  | 'saved'
  | 'saving'
  /** the server can't be reached: changes are kept here and sent later */
  | 'offline'
  /** too large to send (lots of uploaded covers) */
  | 'too-big'

/**
 * Today, or the given moment, as yyyy-mm-dd in local time, or in `timeZone`
 * (for the nightly Storytel sync, which runs on a server in UTC; #77).
 */
export function localDay(d = new Date(), timeZone?: string) {
  if (timeZone) return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Times a book has been read: finished books count at least once. */
export function timesRead(book: Book) {
  return Math.max(book.readCount ?? 0, book.status === 'read' ? 1 : 0)
}

/**
 * A finished book has a medal on its spine; so has a book she put aside
 * (did not finish, #187) that she had read before.
 */
export function hasMedal(book: Book) {
  return book.status === 'read' || (book.status === 'dnf' && timesRead(book) > 0)
}

/** What `stillAsked` starts with when it holds the day a paused book was picked up again (T-0294). */
export const RESUMED = 'resumed:'

/**
 * A new reading status, keeping count of the times read (#53): starting a
 * finished book again keeps its count, finishing it again adds one. Each
 * time it is finished the day is noted, for the dashboard (#59), and so is
 * each time it is started (#76).
 */
export function statusPatch(book: Book, status: ReadingStatus, day = localDay()): Partial<Book> {
  if (status === book.status) return {}
  const reads = timesRead(book)
  if (status === 'read') return { status, readCount: reads + 1, finished: [...(book.finished ?? []), day] }
  // picking up a book she wanted to read, or reading a finished one again, starts it (#76)
  const starts = status !== 'want' && (book.status === 'want' || book.status === 'read')
  return {
    status,
    // leaving "read": remember that it was finished
    ...(book.status === 'read' && { readCount: reads }),
    ...(starts && { started: [...(book.started ?? []), day].sort() }),
  }
}

/**
 * The same, when she picks the status herself. A paused book set back to Reading has no progress that
 * day, so the day is noted: "Still in the mood?" counts from it, unless she answered it for this read (T-0294).
 */
export function statusByHand(book: Book, status: ReadingStatus, day = localDay()): Partial<Book> {
  const resumes = status === 'reading' && (book.status === 'paused' || book.status === 'dnf')
  const answered = book.stillAsked === ([...(book.started ?? [])].sort().at(-1) ?? '-')
  return { ...statusPatch(book, status, day), ...(resumes && !answered && { stillAsked: RESUMED + day }) }
}

function loadBooks(key: string): Book[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Book[]) : []
  } catch {
    return []
  }
}

function loadArrangement(key: string): SortKey | null {
  try {
    const a = localStorage.getItem(key)
    return isSortKey(a) ? a : null
  } catch {
    return null
  }
}

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage full or blocked – the shelf still works for this session */
  }
}

function flagged(key: string | null) {
  try {
    return !!key && !!localStorage.getItem(key)
  } catch {
    return false
  }
}

/** The shelf this browser had before accounts, while it hasn't reached an account yet. */
function preAccountShelf(accountId: string | null) {
  return accountId && !flagged(MIGRATED_KEY) ? loadBooks(STORAGE_KEY) : []
}

function storageKeys(accountId: string | null) {
  return accountId
    ? {
        books: `${STORAGE_KEY}:${accountId}`,
        arrangement: `${ARRANGEMENT_KEY}:${accountId}`,
        /** set while this device has changes the server hasn't got yet */
        unsynced: `${STORAGE_KEY}:${accountId}:unsynced`,
        /** the server version this device's copy is based on (its `updated`) */
        synced: `${STORAGE_KEY}:${accountId}:synced`,
        /** books removed on this device that the server hasn't been told about */
        removed: `${STORAGE_KEY}:${accountId}:removed`,
      }
    : { books: STORAGE_KEY, arrangement: ARRANGEMENT_KEY, unsynced: null, synced: null, removed: null }
}

function read(key: string | null) {
  try {
    return key ? localStorage.getItem(key) : null
  } catch {
    return null
  }
}

function readIds(key: string | null): string[] {
  try {
    const ids = JSON.parse(read(key) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Notes books removed on this device, so the server removes them too and keeps everything else. */
function noteRemoved(key: string | null, ids: string[]) {
  if (!key || !ids.length) return
  store(key, JSON.stringify([...new Set([...readIds(key), ...ids])]))
}

function forgetRemoved(key: string | null, ids: string[]) {
  if (!key || !ids.length) return
  const left = readIds(key).filter((id) => !ids.includes(id))
  store(key, left.length ? JSON.stringify(left) : null)
}

const norm = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

/** Adds the books of `extra` that `base` doesn't have yet (same id, Storytel id, ISBN, or title and author). */
export function mergeShelves(base: Book[], extra: Book[]) {
  const keys = (b: Book) =>
    [
      `id:${b.id}`,
      ...(b.mergedIds ?? []).map((id) => `id:${id}`),
      b.storytelId && `st:${b.storytelId}`,
      ...(b.storytelIds ?? []).map((id) => `st:${id}`),
      b.isbn && `isbn:${b.isbn}`,
      `ta:${norm(b.title)}|${norm(b.authors[0])}`,
    ].filter((k): k is string => !!k)
  // only compared with `base`: two copies already on the same shelf both stay
  const seen = new Set(base.flatMap(keys))
  return [...base, ...extra.filter((b) => !keys(b).some((k) => seen.has(k)))]
}

/**
 * The library. Without an account it lives in this browser's localStorage.
 * With one, the account server holds it and this device keeps a copy, so the
 * shelf opens at once and keeps working offline. Changes are sent a moment
 * after they're made; edits from other devices are picked up when the page
 * comes back into view. The newest save wins.
 *
 * The account must not change while mounted (give the component a `key`).
 */
export function useLibrary(accountId: string | null = null, onSignedOut?: () => void) {
  const [books, setBooks] = useState<Book[]>([])
  const [loaded, setLoaded] = useState(false)
  /** the sort last applied; drag-and-drop tweaks keep it (the shelf is still mostly in that order) */
  const [arrangement, setArrangement] = useState<SortKey | null>(null)
  const [sync, setSync] = useState<SyncStatus>(accountId ? 'loading' : 'local')

  const [keys] = useState(() => storageKeys(accountId))
  const latest = useRef({ books, arrangement })
  latest.current = { books, arrangement }
  /** the next change comes from the server (or this device's copy), not from an edit */
  const fromServer = useRef(false)
  const serverUpdated = useRef<string | null>(null)
  const saving = useRef(false)
  const saveAgain = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** the merged pre-account shelf, until it has been put on screen and sent */
  const migrating = useRef<Book[] | null>(null)
  /** a save is on its way that includes the pre-account shelf */
  const migrationSent = useRef(false)
  const signedOut = useRef(onSignedOut)
  signedOut.current = onSignedOut

  const adopt = useCallback((b: Book[], a: SortKey | null) => {
    fromServer.current = true
    setBooks(b)
    setArrangement(a)
  }, [])

  // assigned below; lets `failed` and `push` refer to each other
  const pushRef = useRef<() => void>(() => {})

  const failed = useCallback(
    (e: unknown) => {
      if (e instanceof Error && e.message === NOT_SIGNED_IN) {
        signedOut.current?.()
        return
      }
      setSync('offline')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        if (flagged(keys.unsynced)) pushRef.current()
      }, RETRY_MS)
    },
    [keys],
  )

  const push = useCallback(async () => {
    if (!accountId) return
    clearTimeout(timer.current)
    if (saving.current) {
      saveAgain.current = true
      return
    }
    const { books, arrangement } = latest.current
    const withPreAccount = migrationSent.current
    // the server merges this into its copy: books it has that aren't sent stay, unless removed here
    const removed = readIds(keys.removed)
    const base = read(keys.synced)
    if (JSON.stringify(books).length > SYNC_LIMIT) {
      setSync('too-big')
      return
    }
    saving.current = true
    setSync('saving')
    try {
      const r = await saveShelf({ data: { books, arrangement, base, removed } })
      serverUpdated.current = r.updated
      store(keys.synced!, r.updated)
      forgetRemoved(keys.removed, removed)
      if (withPreAccount) {
        migrationSent.current = false
        store(MIGRATED_KEY, JSON.stringify({ account: accountId, at: r.updated }))
      }
      if (!saveAgain.current) {
        store(keys.unsynced!, null)
        // the server kept books or edits this device didn't have: show the shelf as saved
        if (r.books) adopt(r.books, latest.current.arrangement)
        setSync('saved')
      }
    } catch (e) {
      saveAgain.current = false
      failed(e)
    } finally {
      saving.current = false
      if (saveAgain.current) {
        saveAgain.current = false
        pushRef.current()
      }
    }
  }, [accountId, keys, failed, adopt])
  pushRef.current = push

  // the server's copy, folded into this device's: on first load and when the page comes back into view
  const reconcile = useCallback(
    /** returns the books the shelf goes on with */
    (remote: RemoteShelf | null): Book[] => {
      const before = serverUpdated.current
      serverUpdated.current = remote?.updated ?? null
      const unsynced = flagged(keys.unsynced)
      const current = latest.current
      // this device's copy wins when the server has none or this device has unsent changes
      const mine = !remote || unsynced
      let pre = preAccountShelf(accountId)
      if (pre.length && remote?.books.length) {
        // the account already has a shelf: a shelf this browser had without an account
        // (say, test data on a developer's machine) is not mixed into it. It stays as it is.
        store(MIGRATED_KEY, JSON.stringify({ account: accountId, skipped: true, at: remote.updated }))
        pre = []
      }
      if (pre.length) {
        // bring along the shelf this browser had before accounts; it stays marked as
        // waiting (and stays on the device) until the server has confirmed it has it
        const merged = mergeShelves(mine ? current.books : remote.books, pre)
        const arrangement = (mine ? current.arrangement : remote.arrangement) ?? loadArrangement(ARRANGEMENT_KEY)
        migrating.current = merged
        store(keys.unsynced!, '1')
        adopt(merged, arrangement)
        return merged
      } else if (mine) {
        if (current.books.length || remote) {
          store(keys.unsynced!, '1')
          pushRef.current()
        } else setSync('saved')
        return current.books
      } else {
        if (remote.updated !== before) adopt(remote.books, remote.arrangement)
        store(keys.synced!, remote.updated)
        setSync('saved')
        return remote.updated !== before ? remote.books : current.books
      }
    },
    [accountId, keys, adopt],
  )

  // first load: this device's copy straight away (with the pre-account shelf), then the server's
  useEffect(() => {
    // this device's copy of the account; on a device that never had one, the shelf from before accounts
    const own = loadBooks(keys.books)
    adopt(
      own.length || !accountId ? own : preAccountShelf(accountId),
      loadArrangement(keys.arrangement) ?? (accountId ? loadArrangement(ARRANGEMENT_KEY) : null),
    )
    setLoaded(true)
    if (!accountId) return

    let cancelled = false
    loadShelf()
      .then((remote) => {
        if (!cancelled) reconcile(remote)
      })
      .catch((e) => {
        if (!cancelled) failed(e)
      })
    return () => {
      cancelled = true
      clearTimeout(timer.current)
    }
    // runs once: the account is fixed for the life of the component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // keep this device's copy, and send edits to the server
  useEffect(() => {
    if (!loaded) return
    store(keys.books, JSON.stringify(books))
    store(keys.arrangement, arrangement)
    if (fromServer.current) {
      fromServer.current = false
      if (!accountId || books !== migrating.current) return
      // the merged pre-account shelf is on screen: send it
      migrating.current = null
      migrationSent.current = true
      pushRef.current()
      return
    }
    if (!accountId) return
    store(keys.unsynced!, '1')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => pushRef.current(), DEBOUNCE_MS)
  }, [books, arrangement, loaded, accountId, keys])

  // back on the page: send what's waiting, or pick up changes from other devices
  useEffect(() => {
    if (!accountId) return
    const check = async () => {
      if (document.visibilityState !== 'visible' || saving.current) return
      if (flagged(keys.unsynced)) return pushRef.current()
      try {
        const remote = await loadShelf()
        if (!flagged(keys.unsynced)) reconcile(remote)
      } catch (e) {
        failed(e)
      }
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
    }
  }, [accountId, keys, reconcile, failed])

  /**
   * Sync now, from the refresh button (#68): send what's waiting, else pick up
   * changes from other devices. Resolves to the books the shelf goes on with,
   * and whether the server could be reached.
   */
  const syncNow = useCallback(async (): Promise<{ books: Book[]; ok: boolean }> => {
    const current = latest.current.books
    if (!accountId) return { books: current, ok: true }
    try {
      if (flagged(keys.unsynced)) {
        await push()
        return { books: latest.current.books, ok: !flagged(keys.unsynced) }
      }
      const remote = await loadShelf()
      return { books: flagged(keys.unsynced) ? latest.current.books : reconcile(remote), ok: true }
    } catch (e) {
      failed(e)
      return { books: current, ok: false }
    }
  }, [accountId, keys, push, reconcile, failed])

  const addBook = useCallback((book: NewBook) => {
    const full: Book = {
      ...book,
      status: book.status ?? 'want',
      id: crypto.randomUUID(),
      addedAt: Date.now(),
      editedAt: Date.now(),
    }
    setBooks((prev) => [...prev, full])
    return full
  }, [])

  const removeBook = useCallback(
    (id: string) => {
      noteRemoved(keys.removed, [id])
      setBooks((prev) => prev.filter((b) => b.id !== id))
    },
    [keys],
  )

  /** A change to a book; give a function to work it out from the book as it is right then. */
  const updateBook = useCallback((id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => {
    setBooks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch), editedAt: Date.now() } : b)),
    )
  }, [])

  const reorder = useCallback((ids: string[]) => {
    setBooks((prev) => {
      const byId = new Map(prev.map((b) => [b.id, b]))
      const next = ids.map((id) => byId.get(id)).filter((b): b is Book => !!b)
      // keep anything not mentioned (should not happen, but never lose a book)
      for (const b of prev) if (!ids.includes(b.id)) next.push(b)
      return next
    })
  }, [])

  /** Merges `otherId` into `keepId` (see mergeBooks); the merged book stays where `keepId` was. */
  const mergeBook = useCallback(
    (keepId: string, otherId: string) => {
      if (keepId === otherId) return
      noteRemoved(keys.removed, [otherId])
      setBooks((prev) => {
        const keep = prev.find((b) => b.id === keepId)
        const other = prev.find((b) => b.id === otherId)
        if (!keep || !other || keep === other) return prev
        const merged = { ...mergeBooks(keep, other), editedAt: Date.now() }
        return prev.filter((b) => b.id !== otherId).map((b) => (b.id === keepId ? merged : b))
      })
    },
    [keys],
  )

  const sortBy = useCallback((key: SortKey) => {
    setBooks((prev) => sortBooks(prev, key))
    setArrangement(key)
  }, [])

  return { books, loaded, arrangement, sync, syncNow, addBook, removeBook, updateBook, mergeBook, reorder, sortBy }
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

function sortableTitle(t: string) {
  return t.replace(/^(the|a|an)\s+/i, '')
}

function authorSurname(b: Book) {
  const first = b.authors[0] ?? ''
  const parts = first.trim().split(/\s+/)
  return parts[parts.length - 1] ?? ''
}

export function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h * 60, s, l]
}

// books she put aside (did not finish) come last (#187)
/** The order of "Reading status": reading, paused, want to read, read, and the books she didn't finish last. */
const STATUS_ORDER: Record<ReadingStatus, number> = { reading: 0, paused: 1, want: 2, read: 3, dnf: 4 }

/** Whether the books stand in reading-status order (when arranged by it, a changed status means sorting again). */
export function inStatusOrder(books: Book[]): boolean {
  for (let i = 1; i < books.length; i++) if (STATUS_ORDER[books[i - 1].status] > STATUS_ORDER[books[i].status]) return false
  return true
}

export function sortBooks(books: Book[], key: SortKey): Book[] {
  const copy = [...books]
  switch (key) {
    case 'title':
      return copy.sort((a, b) => collator.compare(sortableTitle(a.title), sortableTitle(b.title)))
    case 'author':
      return copy.sort(
        (a, b) =>
          collator.compare(authorSurname(a), authorSurname(b)) ||
          collator.compare(a.title, b.title),
      )
    case 'series': {
      // each series together and in order, the series by author; books that
      // are not part of a series stand together at the end, by author
      const groups = seriesGroups(copy)
      const groupAuthor = new Map<string, string>()
      for (const b of copy) {
        const key = groups.get(b.id)!.key
        const name = authorSurname(b)
        const known = groupAuthor.get(key)
        if (known === undefined || collator.compare(name, known) < 0) groupAuthor.set(key, name)
      }
      return copy.sort((a, b) => {
        const ga = groups.get(a.id)!
        const gb = groups.get(b.id)!
        const standalone = Number(ga.key === '') - Number(gb.key === '')
        if (standalone) return standalone
        if (ga.key === '' && gb.key === '') {
          return collator.compare(authorSurname(a), authorSurname(b)) || collator.compare(a.title, b.title)
        }
        return (
          collator.compare(groupAuthor.get(ga.key)!, groupAuthor.get(gb.key)!) ||
          collator.compare(sortableTitle(ga.name), sortableTitle(gb.name)) ||
          ga.key.localeCompare(gb.key) ||
          (ga.index ?? 999) - (gb.index ?? 999) ||
          (a.year ?? 9999) - (b.year ?? 9999) ||
          collator.compare(a.title, b.title)
        )
      })
    }
    case 'genre':
    case 'language':
    case 'format': {
      // grouped, the groups in order, unknown last; by author and title within a group
      const group = groupOf(key)
      const rank = (b: Book) => {
        const g = group(b)
        return key === 'format' && g ? String(FORMAT_PRIORITY.indexOf(g as BookFormat)).padStart(2, '0') : (g ?? '')
      }
      return copy.sort(
        (a, b) =>
          Number(group(a) === undefined) - Number(group(b) === undefined) ||
          collator.compare(rank(a), rank(b)) ||
          collator.compare(authorSurname(a), authorSurname(b)) ||
          collator.compare(sortableTitle(a.title), sortableTitle(b.title)),
      )
    }
    case 'year':
      return copy.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))
    case 'added':
      return copy.sort((a, b) => a.addedAt - b.addedAt)
    case 'status':
      return copy.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
    case 'rating':
      // best first, unrated at the end; equal ratings by title
      return copy.sort(
        (a, b) =>
          (starsOf(b) ?? -1) - (starsOf(a) ?? -1) || collator.compare(sortableTitle(a.title), sortableTitle(b.title)),
      )
    case 'darts':
      // Arrange by darts (T-0151): the groups in their order, then by title
      return copy.sort((a, b) => dartsGroupFor(a.id).index - dartsGroupFor(b.id).index || collator.compare(sortableTitle(a.title), sortableTitle(b.title)))
    case 'spice':
      // spiciest first, then No spice, then not scored; equal spice by rating, then title
      return copy.sort(
        (a, b) =>
          spiceRank(b) - spiceRank(a) ||
          (starsOf(b) ?? -1) - (starsOf(a) ?? -1) ||
          collator.compare(sortableTitle(a.title), sortableTitle(b.title)),
      )
    case 'color':
      return copy.sort((a, b) => {
        const [ha, sa, la] = hexToHsl(a.color)
        const [hb, sb, lb] = hexToHsl(b.color)
        // greys go to the end, ordered by lightness
        const ga = sa < 0.12
        const gb = sb < 0.12
        if (ga !== gb) return ga ? 1 : -1
        if (ga && gb) return lb - la
        return ha - hb
      })
  }
}

/** A book's stars for sorting: ½ to 5, or undefined when not rated. */
export const starsOf = (b: Book) =>
  typeof b.rating === 'number' && Number.isFinite(b.rating) && b.rating > 0 ? Math.min(5, b.rating) : undefined

/** A book's spice for sorting: 1 to 5 peppers, 0 for No spice, -1 when not scored. */
export const spiceRank = (b: Book) =>
  typeof b.spice !== 'number' || !Number.isFinite(b.spice) ? -1 : Math.min(5, Math.max(0, Math.round(b.spice)))

/** The group a book falls in when arranged by genre, language or format (undefined: unknown). */
export function groupOf(key: 'genre' | 'language' | 'format'): (b: Book) => string | undefined {
  if (key === 'genre') return (b) => b.genres?.[0]
  if (key === 'language') return (b) => (b.language ? languageName(b.language) : undefined)
  return (b) => primaryFormat(b)
}

/** The divider label for a group when arranged by genre, language or format. */
export function groupLabel(key: 'genre' | 'language' | 'format', b: Book) {
  const g = groupOf(key)(b)
  if (key === 'format') return g ? FORMAT_LABELS[g as BookFormat] : 'Not set'
  return g ?? (key === 'genre' ? 'No genre' : 'Language not set')
}

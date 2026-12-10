import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { BUILDINGS, openedLine } from '#/lib/surprise'
import { readWelcomed, tasteLine, toWelcome, todaysSuggestion, writeWelcomed } from '#/lib/villagers'
import type { TodaySuggestion, Villager } from '#/lib/villagers'
import type { Suggested, VillageRecord } from '#/lib/villageStore'
import { Cover } from './common'
import { VillagerArt, VillagerPeek } from './VillagerArt'

/**
 * The villagers' daily suggestion, shared by the dashboard's village strip and the 🏡 Village page
 * (T-0173): both work it out the same way from her books and the `village` note, so they always
 * show the same book, and it is noted once as today's as soon as that is safe to save.
 */
export function useTodaysSuggestion({
  books,
  villagers,
  record,
  today,
  onNote,
  canNote,
}: {
  books: readonly Book[]
  villagers: readonly Villager[]
  record?: VillageRecord
  today: string
  onNote?: (s: Suggested) => void
  canNote?: boolean
}): TodaySuggestion | undefined {
  const sug = useMemo(() => todaysSuggestion(books, villagers, record, today), [books, villagers, record, today])
  const noted = useRef('')
  useEffect(() => {
    if (!sug || sug.recorded || !canNote || !onNote) return
    const key = `${today}|${sug.villager.building.index}|${sug.book.id}`
    if (noted.current === key) return
    noted.current = key
    onNote({ day: today, v: sug.villager.building.index, id: sug.book.id })
  }, [sug, canNote, onNote, today])
  return sug
}

/** The bubble: the villager peeking out of their building with one book from her pile. */
export function SuggestionBubble({
  sug,
  today,
  onShowBook,
  onAddUpNext,
  onNote,
}: {
  sug: TodaySuggestion
  today: string
  onShowBook?: (id: string) => void
  onAddUpNext?: (book: Book) => void
  onNote?: (s: Suggested) => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <div className="village-bubble" role="group" aria-label={`${sug.villager.info.name} suggests a book`}>
      <VillagerPeek villager={sug.villager.info} uid={`${uid}p`} door={sug.villager.building.palette.door} />
      <div className="village-bubble-body">
        <p className="small-text">
          <strong>{sug.villager.info.name}</strong> peeks out of {BUILDINGS[sug.villager.info.kind].name}: “How about this one?”
        </p>
        <div className="village-bubble-book">
          <button type="button" className="cover-btn" aria-label={`Open ${sug.book.title}`} onClick={() => onShowBook?.(sug.book.id)}>
            <Cover book={sug.book} small />
          </button>
          <span className="small-text village-bubble-title">{sug.book.title}</span>
        </div>
        <div className="village-bubble-actions">
          {typeof sug.book.upNext === 'number' ? (
            <span className="small-text">✓ In Up next</span>
          ) : (
            onAddUpNext && (
              <button type="button" className="btn" onClick={() => onAddUpNext(sug.book)}>
                Add to Up next
              </button>
            )
          )}
          {sug.another && onNote && (
            <button type="button" className="link-btn" onClick={() => onNote({ day: today, v: sug.another!.villager.building.index, id: sug.another!.book.id })}>
              Another one
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/** A new villager is welcomed once on this device (on the strip or the page, whichever she sees first). */
export function VillagerWelcome({ villagers, where = 'above your village' }: { villagers: readonly Villager[]; where?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [welcomed, setWelcomed] = useState<number | undefined>(Number.MAX_SAFE_INTEGER)
  useEffect(() => setWelcomed(readWelcomed()), [])
  const hello = toWelcome(villagers, welcomed)
  if (!hello) return null
  return (
    <div className="village-welcome" role="status">
      <VillagerArt villager={hello.info} uid={`${uid}w`} wave />
      <div>
        <p className="village-welcome-title">{openedLine(hello.info)}</p>
        <p className="small-text">
          {tasteLine(hello.info)} Look out for {hello.info.first} {where}: one suggestion a day from your pile.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            writeWelcomed(villagers.length)
            setWelcomed(villagers.length)
          }}
        >
          Hello, {hello.info.first}!
        </button>
      </div>
    </div>
  )
}

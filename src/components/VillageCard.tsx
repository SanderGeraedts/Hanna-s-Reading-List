import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import { village } from '#/lib/cottage'
import { BUILDINGS, openedLine } from '#/lib/surprise'
import { keepsakes, readWelcomed, tasteLine, toWelcome, todaysSuggestion, villagersOf, writeWelcomed } from '#/lib/villagers'
import type { Suggested, VillageRecord } from '#/lib/villageStore'
import { Cover } from './common'
import { CottagePlot } from './CottagePlot'
import { VillagerArt, VillagerPeek } from './VillagerArt'

/**
 * The Village block (Hanna, 5 December 2026), right below the pile block: the building plot with
 * its bricks and builder, her village in a row that scrolls sideways (newest first), the album
 * button and, once a surprise building has its villager, one suggestion a day from her pile in a
 * bubble above the row. The suggestion shown (and an "Another one") is noted in her extras, so a
 * villager can give a keepsake when she finishes the book; a new villager is welcomed once per
 * device.
 */
export function VillageCard({
  books,
  pets = [],
  today = localDay(),
  onShowBook,
  onAddUpNext,
  record,
  onNote,
  canNote = false,
}: {
  books: Book[]
  pets?: readonly Pet[]
  today?: string
  onShowBook?: (id: string) => void
  onAddUpNext?: (book: Book) => void
  /** her villagers' suggestions so far (the `village` extras note) */
  record?: VillageRecord
  /** note a suggestion that was shown */
  onNote?: (s: Suggested) => void
  /** her saved extras have been read this visit, so noting one by itself is safe */
  canNote?: boolean
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const v = useMemo(() => village(books, today), [books, today])
  const vs = useMemo(() => villagersOf(v), [v])
  const sug = useMemo(() => todaysSuggestion(books, vs, record, today), [books, vs, record, today])
  const gifts = useMemo(() => {
    const m = new Map<number, number>()
    for (const [k, list] of keepsakes(books, record)) m.set(k, list.length)
    return m
  }, [books, record])

  // the day's suggestion is noted once, as soon as it is safe to save
  const noted = useRef('')
  useEffect(() => {
    if (!sug || sug.recorded || !canNote || !onNote) return
    const key = `${today}|${sug.villager.building.index}|${sug.book.id}`
    if (noted.current === key) return
    noted.current = key
    onNote({ day: today, v: sug.villager.building.index, id: sug.book.id })
  }, [sug, canNote, onNote, today])

  // a new villager is welcomed once on this device
  const [welcomed, setWelcomed] = useState<number | undefined>(Number.MAX_SAFE_INTEGER)
  useEffect(() => setWelcomed(readWelcomed()), [])
  const hello = toWelcome(vs, welcomed)

  const bubble = sug && (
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
            <button
              type="button"
              className="link-btn"
              onClick={() => onNote({ day: today, v: sug.another!.villager.building.index, id: sug.another!.book.id })}
            >
              Another one
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <section className="dash-card village-card" aria-labelledby="village-title">
      <h2 id="village-title">Village</h2>
      {hello && (
        <div className="village-welcome" role="status">
          <VillagerArt villager={hello.info} uid={`${uid}w`} wave />
          <div>
            <p className="village-welcome-title">{openedLine(hello.info)}</p>
            <p className="small-text">
              {tasteLine(hello.info)} Look out for {hello.info.first} above your village: one suggestion a day from your pile.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                writeWelcomed(vs.length)
                setWelcomed(vs.length)
              }}
            >
              Hello, {hello.info.first}!
            </button>
          </div>
        </div>
      )}
      <CottagePlot
        books={books}
        pets={pets}
        today={today}
        onShowBook={onShowBook}
        aboveRow={bubble}
        highlight={sug?.villager.building.index}
        keepsakes={gifts}
      />
    </section>
  )
}

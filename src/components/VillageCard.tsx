import { useEffect, useId, useMemo, useState } from 'react'
import { shopStripLine, shops as shopsOf } from '#/lib/shops'
import { ShopArt } from './ShopArt'
import { treeGifts, villageGifts } from '#/lib/tree/choiceTree'
import type { Tree } from '#/lib/tree/store'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { cottagePop, readCottageSeen, showsComingSoon, village } from '#/lib/cottage'
import { villagersOf } from '#/lib/villagers'
import { stripLine } from '#/lib/villagePage'
import { festivalOn, festivalReadDays, festivalStripLine, readDays } from '#/lib/festivals'
import type { Suggested, VillageRecord } from '#/lib/villageStore'
import { MiniCottage } from './CottageArt'
import { MiniBuilding } from './BuildingArt'
import { placeName } from './VillageAlbum'
import { SuggestionBubble, VillagerWelcome, useTodaysSuggestion } from './VillageSuggestion'

/**
 * The Village strip on the dashboard (Hanna, 9 December 2026, T-0173; a full block since
 * 5 December): the village has its own 🏡 Village page now, so here stays only the plot's progress
 * ("Cottage 7: 12 of 20 pieces"), today's villager suggestion when there is one, and "Visit the
 * village →". A new villager is welcomed here or on the page, whichever she sees first; a finished
 * cottage is announced here and its resident waves on the page.
 */
export function VillageCard({
  books,
  today = localDay(),
  onShowBook,
  onAddUpNext,
  record,
  onNote,
  canNote = false,
  onOpenVillage,
  tree,
}: {
  books: Book[]
  today?: string
  onShowBook?: (id: string) => void
  onAddUpNext?: (book: Book) => void
  /** her villagers' suggestions so far (the `village` extras note) */
  record?: VillageRecord
  /** note a suggestion that was shown */
  onNote?: (s: Suggested) => void
  /** her saved extras have been read this visit, so noting one by itself is safe */
  canNote?: boolean
  /** opens the 🏡 Village page */
  onOpenVillage?: () => void
  /** her 🌳 Choice tree picks (T-0190): its extra shop pieces */
  tree?: Tree
}) {
  const v = useMemo(() => village(books, today), [books, today])
  const vs = useMemo(() => villagersOf(v), [v])
  const sug = useTodaysSuggestion({ books, villagers: vs, record, today, onNote, canNote })
  const current = v.current
  const newest = v.done.at(-1)
  // this year's shop in progress (T-0187)
  const shop = useMemo(() => shopsOf(books, today, villageGifts(treeGifts(tree, books, today))).current, [books, today, tree])
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  // a festival week in the village (T-0175)
  const fest = festivalOn(today)
  const festRead = useMemo(() => (fest ? festivalReadDays(fest, readDays(books), today) : 0), [fest, books, today])

  // a building finished since this device last looked: told here, its resident waves on the page
  // (only read here: the page's plot keeps the "seen" mark)
  const [finished, setFinished] = useState(false)
  useEffect(() => {
    if (books.length > 0) setFinished(cottagePop(readCottageSeen(), v).movedIn)
  }, [books.length, v])

  return (
    <section className="dash-card village-card village-strip" aria-labelledby="village-title">
      <h2 id="village-title">Village</h2>
      <VillagerWelcome villagers={vs} where="in your village" />
      <div className="village-strip-plot">
        {showsComingSoon(current) ? <MiniBuilding kind={current.surprise!.kind} palette={current.palette} size={38} /> : <MiniCottage palette={current.palette} size={34} />}
        <div>
          <p className="small-text village-strip-line">{stripLine(current)}</p>
          {finished && newest && (
            <p className="small-text cottage-newcomer" role="status">
              🏡 {placeName(newest)} is finished: visit the village to say hello!
            </p>
          )}
        </div>
      </div>
      <div className="village-strip-plot village-strip-shop">
        <ShopArt uid={uid} kind={shop.kind} round={shop.round} palette={shop.palette} pieces={shop.pieces} ghostNext size={40} />
        <p className="small-text village-strip-line">{shopStripLine(shop)}</p>
      </div>
      {fest && <p className="small-text village-strip-festival">{festivalStripLine(fest, festRead)}</p>}
      {sug && <SuggestionBubble sug={sug} today={today} onShowBook={onShowBook} onAddUpNext={onAddUpNext} onNote={onNote} />}
      {onOpenVillage && (
        <button type="button" className="btn village-visit" onClick={onOpenVillage}>
          Visit the village →
        </button>
      )}
    </section>
  )
}

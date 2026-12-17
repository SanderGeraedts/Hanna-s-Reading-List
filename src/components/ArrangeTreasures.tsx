import { useEffect, useRef } from 'react'
import type { ArrangedShelf } from '#/lib/shelfArrange'
import type { Treasure } from '#/lib/shelfTreasures'
import { SHELF_CONTROLS_ATTR } from '#/lib/shelfPan'
import { SPOTS, SPOT_IDS, thingKey } from '#/lib/roomThings'
import type { RoomSpot, ThingDef, ThingKind, ThingWhere } from '#/lib/roomThings'

/**
 * Her own things (T-0227 part 3) in the same tray: the ones she has, where each is, the ones still
 * to unlock, and what to do with the one she picked up. Saved on this device only.
 */
export interface MyThings {
  owned: readonly ThingDef[]
  locked: readonly ThingDef[]
  where: ReadonlyMap<ThingKind, ThingWhere>
  /** put the picked thing on a room surface */
  onSpot: (kind: ThingKind, spot: RoomSpot) => void
  /** take it back into her collection */
  onRemove: (kind: ThingKind) => void
}

/**
 * Arrange treasures (Hanna, 5 December 2026): a tray over the bottom of the shelf while she puts
 * her treasures and holiday keepsakes where she wants them. She picks one up (tap it on the shelf,
 * or in the tray), then taps the book it should stand next to; with a mouse she can also drag one
 * from the tray or the shelf and let go over a book. "Back to the collection" takes the picked one
 * off the shelf; "Let the shelf choose" forgets her arrangement. Done (or Esc) closes it.
 * Spots she leaves free fill with the newest, as before.
 */
export function ArrangeTreasures({
  arranged,
  picked,
  onPick,
  onToCollection,
  onReset,
  canReset,
  onDone,
  mine,
}: {
  /** her own things (T-0227); left out: only the treasures */
  mine?: MyThings
  arranged: ArrangedShelf
  picked: string | null
  onPick: (key: string | null) => void
  onToCollection: (key: string) => void
  onReset: () => void
  /** she has arranged something (placed or moved back) */
  canReset: boolean
  onDone: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const pickedRef = useRef(picked)
  pickedRef.current = picked
  const pickRef = useRef(onPick)
  pickRef.current = onPick

  useEffect(() => {
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      // Esc puts down what she holds first, then closes
      if (pickedRef.current) pickRef.current(null)
      else doneRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const all = [...arranged.shelf, ...arranged.collection]
  const holding = all.find((t) => t.key === picked) ?? null
  const onShelf = !!holding && arranged.shelf.some((t) => t.key === holding.key)
  const thing = mine?.owned.find((t) => thingKey(t.kind) === picked) ?? null
  const thingPlaced = !!thing && !!mine?.where.has(thing.kind)
  const whereLabel = (w: ThingWhere | undefined) => (!w ? 'in your collection' : 'book' in w ? 'on the bookcase' : `on the ${SPOTS[w.spot].label.toLowerCase()}`)
  const thingChip = (t: ThingDef) => {
    const key = thingKey(t.kind)
    return (
      <li key={key}>
        <button
          type="button"
          className={`arrange-chip${picked === key ? ' picked' : ''}`}
          aria-pressed={picked === key}
          title={`${t.name}, ${whereLabel(mine?.where.get(t.kind))}`}
          onPointerDown={(e) => {
            if (e.button === 0 && picked !== key) onPick(key)
          }}
          onClick={(e) => {
            if (e.detail === 0) onPick(picked === key ? null : key)
          }}
        >
          <span aria-hidden>{t.emoji}</span>
          <span className="arrange-chip-name">{t.name}</span>
          {mine?.where.has(t.kind) && (
            <span className="arrange-chip-mine" aria-label={whereLabel(mine.where.get(t.kind))}>
              ✓
            </span>
          )}
        </button>
      </li>
    )
  }

  const chip = (t: Treasure, where: 'shelf' | 'collection') => (
    <li key={t.key}>
      <button
        type="button"
        className={`arrange-chip${picked === t.key ? ' picked' : ''}`}
        aria-pressed={picked === t.key}
        title={t.label}
        // a press picks it up at once, so a mouse can drag it straight onto a book
        onPointerDown={(e) => {
          if (e.button === 0 && picked !== t.key) onPick(t.key)
        }}
        onClick={(e) => {
          // the press already picked it; a click from the keyboard (detail 0) toggles it
          if (e.detail === 0) onPick(picked === t.key ? null : t.key)
        }}
      >
        <span aria-hidden>{t.emoji}</span>
        <span className="arrange-chip-name">{t.label}</span>
        {where === 'shelf' && arranged.placed.has(t.key) && (
          <span className="arrange-chip-mine" aria-label="placed by you">
            ★
          </span>
        )}
      </button>
    </li>
  )

  return (
    <section className="arrange-tray" role="region" aria-labelledby="arrange-title" {...{ [SHELF_CONTROLS_ATTR]: '' }}>
      <div className="arrange-head">
        <h2 id="arrange-title" ref={heading} tabIndex={-1}>
          Arrange treasures
        </h2>
        <button type="button" className="btn small primary" onClick={onDone}>
          Done
        </button>
      </div>
      <p className="small-text arrange-hint" aria-live="polite">
        {thing ? (
          <>
            <strong>{thing.emoji} {thing.name}</strong>: tap the book it should stand next to, or put it in the room.
          </>
        ) : holding ? (
          <>
            <strong>{holding.emoji} {holding.label}</strong>: now tap the book it should stand next to.
          </>
        ) : (
          'Tap a treasure on the shelf or below, then tap the book it should stand next to.'
        )}
      </p>
      {arranged.shelf.length > 0 && (
        <>
          <h3 className="small-text arrange-sub">On your shelf · {arranged.shelf.length}</h3>
          <ul className="arrange-chips">{arranged.shelf.map((t) => chip(t, 'shelf'))}</ul>
        </>
      )}
      {arranged.collection.length > 0 && (
        <>
          <h3 className="small-text arrange-sub">In the collection · {arranged.collection.length}</h3>
          <ul className="arrange-chips">{arranged.collection.map((t) => chip(t, 'collection'))}</ul>
        </>
      )}
      {thing && mine && (
        <div className="arrange-spots" role="group" aria-label={`Put ${thing.name.toLowerCase()} in the room`}>
          {SPOT_IDS.map((spot) => (
            <button key={spot} type="button" className="btn small" onClick={() => mine.onSpot(thing.kind, spot)}>
              <span aria-hidden>{SPOTS[spot].emoji}</span> {SPOTS[spot].label}
            </button>
          ))}
        </div>
      )}
      {mine && (
        <>
          <h3 className="small-text arrange-sub">Your own things · on this device</h3>
          <ul className="arrange-chips">{mine.owned.map(thingChip)}</ul>
          {mine.locked.length > 0 && (
            <p className="small-text muted arrange-locked">
              Still to find: {mine.locked.map((t) => `${t.emoji} ${t.name.replace(/^An? /, '').toLowerCase()} (${t.how.toLowerCase()})`).join(' · ')}
            </p>
          )}
        </>
      )}
      {all.length === 0 && <p className="small-text muted">No treasures yet: give a book 5 stars, or read on a holiday to find its keepsake.</p>}
      <div className="arrange-actions">
        <button
          type="button"
          className="btn small"
          disabled={!onShelf && !thingPlaced}
          // let go over it while dragging a treasure from the shelf, or tap it with one picked up
          onPointerUp={() => {
            if (thingPlaced && thing) mine?.onRemove(thing.kind)
            else if (onShelf && holding) onToCollection(holding.key)
          }}
          onClick={(e) => {
            if (e.detail !== 0) return
            if (thingPlaced && thing) mine?.onRemove(thing.kind)
            else if (onShelf && holding) onToCollection(holding.key)
          }}
        >
          Back to the collection
        </button>
        <button type="button" className="btn small" disabled={!canReset} onClick={onReset}>
          Let the shelf choose
        </button>
      </div>
    </section>
  )
}

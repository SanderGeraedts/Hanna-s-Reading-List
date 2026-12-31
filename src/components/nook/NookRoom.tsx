import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { TALL, WIDE, layoutOf } from '#/lib/blanket/bedShape'
import type { Layout } from '#/lib/blanket/bedShape'
import type { OnTheBed, OnTheHook } from '#/lib/blanket/finishes'
import { bedName } from '#/lib/blanket/words'
import type { Corner, NookLook } from '#/lib/nook'
import { PIECES, SPOTS, SPOT_COUNT, pieceSlug } from '#/lib/nook'
import { BED, freePlace, guestTap, ownIn, ownPlace, pieceLower } from '#/lib/nook/pictures'
import type { LayoutId } from '#/lib/nook/pictures'
import { BasketButtons, BedBlanket, WoolBasket } from '../blanket/BedLayers'
import { AnswerButton } from '../AnswerScene'
import type { useAnswerHere } from '../useWorldAnswer'
import { RoomPictures, inPlace } from './RoomPictures'

/** The width of a place; not known yet in the very first pass, before anything is on the screen. */
function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setWidth(el.clientWidth)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [ref])
  return width
}

/** Which of the two pictures of the room fits where `ref` is; null until that is known, so no picture is fetched for nothing. */
export function useRoomLayout(ref: RefObject<HTMLElement | null>): LayoutId | null {
  const width = useWidth(ref)
  return width === null ? null : layoutOf(width).id
}

/** Nothing moves while the room can't be seen. */
function useStill(ref: RefObject<HTMLElement | null>) {
  const [still, setStill] = useState(false)
  useEffect(() => {
    let [away, hidden] = [false, document.hidden]
    const tell = () => setStill(away || hidden)
    const onHide = () => {
      hidden = document.hidden
      tell()
    }
    document.addEventListener('visibilitychange', onHide)
    const o =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([e]) => {
            away = !e.isIntersecting
            tell()
          })
    if (ref.current) o?.observe(ref.current)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      o?.disconnect()
    }
  }, [ref])
  return still
}

export interface NookRoomProps {
  corner: Corner
  layout: LayoutId
  look: NookLook
  /** Its name for a screen reader. */
  label: string
  bed: OnTheBed
  /** The books in the wool basket; without them there is no basket. */
  hook?: OnTheHook[]
  colours?: readonly string[]
  /** Her dog's name when she lies on the blanket ('' without one). */
  dog?: string | null
  /** The book she just finished lies open on the bed, the cat beside it (T-0295). */
  guest?: ReturnType<typeof useAnswerHere>
  popped?: number | null
  small?: boolean
  /** She is placing: every free spot shows. */
  arranging?: boolean
  /** The one spot that shows while its sheet is open. */
  placing?: number | null
  /** All of the room is there. */
  onReady?: () => void
  onSpot?: (spot: number) => void
  onOpen?: () => void
  onBasket?: () => void
  onBook?: (id: string) => void
}

/** The reading nook's room with everything in it, and its places to tap (T-0278, D-0162). */
export function NookRoom({ corner, layout, look, label, bed, hook, colours, dog = null, guest = null, popped, small, arranging = false, placing = null, onReady, onSpot, onOpen, onBasket, onBook }: NookRoomProps) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useWidth(ref) ?? 0
  const still = useStill(ref)
  const [failed, setFailed] = useState(false)
  const shape: Layout = layout === 'wide' ? WIDE : TALL
  const k = width / shape.w
  const pictures = (
    <RoomPictures
      // the other layout is another room: nothing of this one is in it
      key={layout}
      light={look.evening ? 'evening' : 'day'}
      corner={corner}
      layout={layout}
      season={look.season}
      colours={colours}
      dogOnBed={dog !== null}
      guest={guest?.answer.colour}
      popped={popped}
      small={small}
      onFailed={setFailed}
      onReady={onReady}
      yarn={(evening, onSettled) => ({
        blanket: <BedBlanket key="blanket" bed={bed} layout={shape} k={k} evening={evening} flat={small} onSettled={() => onSettled('blanket')} />,
        basket: hook && <WoolBasket key="basket" hook={hook} waiting={bed.waiting} layout={shape} k={k} evening={evening} onSettled={() => onSettled('basket')} />,
      })}
    />
  )
  const cls = `nook-room ${layout}${look.evening ? ' evening' : ''}${still ? ' still' : ''}${failed ? ' failed' : ''}`
  if (small)
    return (
      <span ref={ref} className={cls} aria-hidden="true">
        {pictures}
      </span>
    )
  return (
    <>
      <div ref={ref} className={cls} data-answers role={onSpot ? 'group' : undefined} aria-label={onSpot ? label : undefined}>
        <div className="nook-room-pictures" role={onSpot ? undefined : 'img'} aria-label={onSpot ? undefined : label} aria-hidden={onSpot ? true : undefined}>
          {pictures}
          {arranging && <div className="nook-room-dim" />}
        </div>
        {onSpot && Array.from({ length: SPOT_COUNT }, (_, spot) => <Spot key={spot} spot={spot} corner={corner} layout={layout} arranging={arranging} placing={placing === spot} named={failed} onSpot={onSpot} />)}
        {onOpen && <button type="button" className="nook-tap nook-bed-tap" style={inPlace(BED[layout])} onClick={onOpen} disabled={arranging} aria-label={bedName(bed, dog)} />}
        {guest && <AnswerButton key={guest.answer.key} {...guest} className={`nook-answer${dog === null ? '' : ' with-dog'}`} style={inPlace(guestTap(layout, dog !== null))} disabled={arranging} />}
        {hook && <BasketButtons hook={hook} waiting={bed.waiting} layout={shape} k={k || 1 / 3} disabled={arranging} onBasket={onBasket} onBook={onBook} />}
      </div>
      {failed && <p className="nook-room-sorry">The pictures didn't load, so your nook is plain for now.</p>}
    </>
  )
}

/** One of the twelve places. A free one shows, and can be tapped, only while she is placing. */
function Spot({ spot, corner, layout, arranging, placing, named, onSpot }: { spot: number; corner: Corner; layout: LayoutId; arranging: boolean; placing: boolean; named: boolean; onSpot: (spot: number) => void }) {
  const piece = corner.spots[spot]
  const own = ownIn(spot)
  const free = piece === null
  const showing = arranging || placing
  const place = useMemo(() => {
    const slug = piece === null ? own?.slug : pieceSlug(piece)
    return free && (showing || !slug) ? freePlace(layout, spot) : ownPlace(layout, slug!)
  }, [piece, own, free, showing, layout, spot])
  const [x, y, w, h] = place
  const name = SPOTS[spot].name
  return (
    <button
      type="button"
      data-spot={spot}
      className={`nook-tap nook-spot spot-${SPOTS[spot].id}${free ? ' free' : ''}${free && !own ? ' bare' : ''}${arranging ? ' arranging' : ''}${placing ? ' placing' : ''}${named && !free ? ' named' : ''}${x + w / 2 > 50 ? ' at-right' : ''}`}
      // at least a finger wide, round the piece's middle
      style={{ left: `${x + w / 2}%`, top: `${y + h / 2}%`, width: `max(44px, ${w}%)`, height: `max(44px, ${h}%)` }}
      onClick={() => onSpot(spot)}
      aria-label={`${name}: ${!free ? pieceLower(piece) : own ? `the room's own ${own.name}` : 'empty'}`}
    >
      {showing && free && (
        <span className="nook-spot-plus" aria-hidden="true">
          <b>+</b>
          <span>{name}</span>
        </span>
      )}
      {named && !free && <span className="nook-spot-name">{PIECES[piece]}</span>}
    </button>
  )
}

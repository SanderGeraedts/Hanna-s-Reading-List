import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { coated } from '#/lib/coated'
import type { Season } from '#/lib/garden/seasons'
import type { Corner } from '#/lib/nook'
import { SLEEPING_DOG, SPOTS, pieceSlug } from '#/lib/nook'
import { GUEST, SMALL, glassOf, guestPlace, layersOf, pieceSrc, placeOf, roomSrc, sizeOf, smallSrc, viewSrc } from '#/lib/nook/pictures'
import type { Layer, LayoutId, Light, Place } from '#/lib/nook/pictures'
import { reducedMotion } from '../blanket/yarn'
import { OpenBook, SleepingCat } from '../AnswerScene'

/** The nook's room as she sees it: pictures over each other, without anything to tap (T-0278, §5, §6, §13). */

export const inPlace = ([x, y, w, h]: Place): CSSProperties => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` })

/** Without a dog of her own the Sleeping dog is soft brown. */
const BROWN = ['#b98a5f', '#dcbd97', '#4a2f26'] as const
/** These have a map of the coat beside the picture. */
const COATED = [pieceSlug(SLEEPING_DOG), 'her-dog']

interface PictureProps {
  src: string
  /** Its address for a second try. */
  again?: string
  className?: string
  style?: CSSProperties
  lazy?: boolean
  onSettled?: (there: boolean) => void
}

/** One picture. When it doesn't come it is tried once more, and after that it stays away. */
function Picture({ src, again, className = '', style, lazy, onSettled }: PictureProps) {
  const [state, setState] = useState<'on its way' | 'there' | 'again' | 'failed'>('on its way')
  const img = useRef<HTMLImageElement>(null)
  const done = (there: boolean) => {
    setState(there ? 'there' : 'failed')
    onSettled?.(there)
  }
  const came = () => {
    // unpacked first, so that nothing on the page waits for it
    const el = img.current
    if (!el?.decode) return done(true)
    el.decode().then(
      () => done(true),
      () => done(true),
    )
  }
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth) came()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (state === 'failed') return null
  return (
    <img
      ref={img}
      src={state === 'again' && again ? again : src}
      alt=""
      decoding="async"
      draggable={false}
      loading={lazy ? 'lazy' : undefined}
      fetchPriority={lazy ? 'low' : undefined}
      className={`${className}${state === 'there' ? ' came' : ''}`}
      style={style}
      onLoad={came}
      onError={() => (state === 'on its way' && again ? setState('again') : done(false))}
    />
  )
}

/** A picture of a dog in the colours she chose. */
function CoatedPicture({ slug, src, size: [w, h], colours, className = '', style, onSettled }: PictureProps & { slug: string; size: number[]; colours: readonly string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [there, setThere] = useState(false)
  const tell = useRef(onSettled)
  tell.current = onSettled
  const dress = colours.join()
  useEffect(() => {
    let gone = false
    const img = new Image()
    const draw = () => {
      const g = canvas.current?.getContext('2d')
      if (gone || !g) return
      g.clearRect(0, 0, w, h)
      g.drawImage(coated(src, img, { w, h }, dress.split(',')), 0, 0)
      setThere(true)
      tell.current?.(true)
    }
    img.onload = draw
    img.onerror = () => !gone && tell.current?.(false)
    img.src = src
    return () => {
      gone = true
    }
  }, [src, w, h, dress])
  return <canvas ref={canvas} data-slug={slug} width={w} height={h} className={`${className}${there ? ' came' : ''}`} style={style} />
}

const isDog = (slug: string) => COATED.includes(slug)

/** One piece by itself: in the pick window, a sheet and the Basket. */
export function PiecePicture({ slug, colours }: { slug: string; colours?: readonly string[] }) {
  const src = smallSrc(slug)
  return (
    <span className="nook-piece-art" aria-hidden="true">
      {isDog(slug) ? <CoatedPicture slug={slug} src={src} size={[SMALL, SMALL]} colours={colours ?? BROWN} /> : <Picture src={src} again={smallSrc(slug, true)} lazy />}
    </span>
  )
}

export interface RoomProps {
  corner: Corner
  layout: LayoutId
  season: Season
  /** Her dog's colours; `dogOnBed`: she lies there. */
  colours?: readonly string[]
  dogOnBed?: boolean
  /** The colour of the book she just finished: it lies open on the bed, the cat asleep beside it (T-0295). */
  guest?: string
  /** The spot of the piece she has just put down: it settles there. */
  popped?: number | null
  /** The blanket and the basket, for a light. */
  yarn: (evening: boolean, onSettled: (what: string) => void) => { blanket: ReactNode; basket?: ReactNode }
  /** A past corner in the row: pictures as they come, and nothing moves. */
  small?: boolean
  onFailed?: (failed: boolean) => void
  /** Everything in the room is there, the yarn too, or won't come. */
  onReady?: () => void
}

/** The whole room in one light, back to front. */
function InOneLight({ light, stage, onReady, ...p }: RoomProps & { light: Light; stage: string }) {
  const { corner, layout, season, small } = p
  const evening = light === 'evening'
  const { behind, before, front } = useMemo(() => layersOf(corner, !!p.dogOnBed, !!p.guest), [corner, p.dogOnBed, p.guest])
  // the guests' pictures have a plain drawing of their own: the room doesn't wait for them
  const wanted = [...behind, ...before, ...front].map((l) => l.slug).filter((s) => s !== GUEST)
  const [settled, setSettled] = useState<ReadonlySet<string>>(new Set())
  const [room, setRoom] = useState(!!small)
  /** The pieces come together: all there, or what is there a moment after the room. */
  const [together, setTogether] = useState(!!small)
  const settle = (what: string) => setSettled((was) => (was.has(what) ? was : new Set(was).add(what)))
  const all = wanted.every((s) => settled.has(s))
  useEffect(() => {
    if (together || !room) return
    if (all) return setTogether(true)
    const t = setTimeout(() => setTogether(true), 1500)
    return () => clearTimeout(t)
  }, [all, room, together])
  const { blanket, basket } = p.yarn(evening, settle)
  const ready = all && room && settled.has('view') && settled.has('blanket') && (!basket || settled.has('basket'))
  const tell = useRef(onReady)
  tell.current = onReady
  useEffect(() => {
    if (ready) tell.current?.()
  }, [ready])

  // the cat lies nearer than her dog
  const cat = p.guest && <SleepingCat key="cat" className="nook-guest" style={inPlace(guestPlace(layout, 'cat', !!p.dogOnBed))} />
  const layer = ({ spot, slug }: Layer) => {
    if (slug === GUEST) return [<OpenBook key={slug} where="sofa" colour={p.guest!} className="nook-guest" style={inPlace(guestPlace(layout, 'book', !!p.dogOnBed))} />, !p.dogOnBed && cat]
    if (slug === 'her-dog' && cat) return [dressed({ spot, slug }), cat]
    return dressed({ spot, slug })
  }
  const dressed = ({ spot, slug }: Layer) => {
    const popped = spot !== undefined && spot === p.popped
    const own = {
      src: pieceSrc(layout, light, slug),
      className: `nook-room-piece${together ? ' shown' : ''}${popped ? ' pop' : ''}`,
      style: inPlace(placeOf(layout, light, slug)),
      onSettled: () => settle(slug),
    }
    const lamp = spot !== undefined && SPOTS[spot].id === 'lamp' && evening
    return [
      isDog(slug) ? (
        <CoatedPicture key={slug} slug={slug} {...own} size={sizeOf(layout, light, slug)} colours={p.colours ?? BROWN} />
      ) : (
        <Picture key={slug} {...own} again={pieceSrc(layout, light, slug, true)} lazy={small} />
      ),
      lamp && !small && <span key="glow" className={`nook-room-glow ${layout}`} />,
    ]
  }
  return (
    <div className={`nook-room-light ${light} ${stage}${room ? ' has-room' : ''}`}>
      <div className="nook-room-glass" style={inPlace(glassOf(layout))}>
        <Picture src={viewSrc(season, light)} className="nook-room-view shown" lazy={small} onSettled={() => settle('view')} />
        {!small && season !== 'summer' && (
          <div className={`nook-room-drift ${season}`}>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        )}
      </div>
      <Picture
        src={roomSrc(layout, light)}
        again={roomSrc(layout, light, true)}
        className="nook-room-layer nook-room-walls shown"
        lazy={small}
        onSettled={(there) => {
          if (there) setRoom(true)
          p.onFailed?.(!there)
        }}
      />
      {behind.map(layer)}
      {blanket}
      {before.map(layer)}
      {basket}
      {front.map(layer)}
    </div>
  )
}

/** The room; at 17:00 the evening comes over the day, once all its pictures are there. */
export function RoomPictures({ light, onReady, ...p }: RoomProps & { light: Light }) {
  const [now, setNow] = useState(light)
  const [over, setOver] = useState(false)
  const next = light === now ? null : light
  useEffect(() => {
    if (!next) return setOver(false)
    if (!over) return
    const t = setTimeout(() => setNow(next), reducedMotion() ? 0 : 620)
    return () => clearTimeout(t)
  }, [next, over])
  return (
    <>
      <InOneLight key={now} {...p} light={now} stage="now" onReady={onReady} />
      {next && <InOneLight key={next} {...p} light={next} stage={over ? 'next over' : 'next'} onFailed={undefined} onReady={() => setOver(true)} />}
    </>
  )
}

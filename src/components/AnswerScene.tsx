import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { coloursOf } from '#/lib/toys/villagerColours'
import { readsSrc, toySrc } from '#/lib/toys/pictures'
import type { Answer, Neighbour } from '#/lib/worldAnswers'
import { useToyPicture } from './toys/ToyPicture'
import { VillagerArt, VillagerFigure } from './VillagerArt'
import { useSeen } from './useWorldAnswer'

/**
 * The little scenes with which her worlds answer a book (T-0295, D-0175). The pictures are toys like the
 * rest of that world; the book in them is white, and its cover lies over it in the colour of her own book.
 */

/** A picture with a book in it; `cover` is that book's cover by itself. */
function BookToy({ src, cover, colour, plain, className = '', style }: { src: string; cover: string; colour: string; plain: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useToyPicture(src, ref)
  const over = useToyPicture(cover, ref)
  const both = shown && over
  const mask = `url("${cover}") 0 0 / 100% 100% no-repeat`
  return (
    <span ref={ref} className={`toy answer-toy ${className}`} style={style} data-toy={both ? 'picture' : 'plain'}>
      {both ? (
        <>
          <img src={shown} alt="" draggable={false} />
          <i style={{ background: `${mask} ${colour}`, backgroundBlendMode: 'multiply', mask, WebkitMask: mask }} />
        </>
      ) : (
        plain
      )}
    </span>
  )
}

/** Her book lying open: on the sand, or on the daybed. */
export function OpenBook({ where, colour, className, style }: { where: 'sand' | 'sofa'; colour: string; className?: string; style?: CSSProperties }) {
  return (
    <BookToy
      src={toySrc(`book-${where}`)}
      cover={toySrc(`book-${where}-cover`)}
      colour={colour}
      className={className}
      style={style}
      plain={
        <svg viewBox="0 0 110 72" preserveAspectRatio="xMidYMax meet">
          <path d="M12 30 L98 24 L102 56 L16 64 Z" fill={colour} />
          <path d="M18 31 Q38 20 56 30 L58 58 Q40 50 21 60 Z M56 30 Q74 18 94 27 L97 53 Q78 46 58 58 Z" fill="#fbf3e2" />
          <path d="M56 30 L58 60" stroke="#d96a75" strokeWidth="2.4" />
        </svg>
      }
    />
  )
}

/** The cat, asleep beside it. */
export function SleepingCat({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useToyPicture(toySrc('cat-sofa'), ref)
  return (
    <span ref={ref} className={`toy ${className}`} style={style} data-toy={shown ? 'picture' : 'plain'}>
      {shown ? (
        <img src={shown} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 120 80">
          <ellipse cx="52" cy="50" rx="42" ry="24" fill="#76604f" />
          <path d="M70 34 L73 18 L83 28 L93 27 L102 17 L104 36 Z" fill="#76604f" />
          <circle cx="87" cy="44" r="18" fill="#76604f" />
          <path d="M76 45 q4 3 8 0 M91 45 q4 3 8 0" stroke="#3a2e2a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      )}
    </span>
  )
}

/** Who reads, with her book in its paws, and who listens. */
function ReadingAloud({ reader, listener, colour }: { reader: Neighbour; listener?: Neighbour; colour: string }) {
  return (
    <>
      <BookToy
        className="answer-reader"
        src={readsSrc(reader.animal, reader.round)}
        cover={toySrc('reads-cover')}
        colour={colour}
        plain={
          <svg viewBox="0 0 100 108" data-fur={coloursOf(reader.animal, reader.round).main}>
            <VillagerFigure villager={reader} plain />
            <rect x="38" y="66" width="24" height="26" rx="2.5" fill={colour} />
            <rect x="43" y="72" width="14" height="3" rx="1.5" fill="#f3d9a0" />
          </svg>
        }
      />
      {listener && (
        <span className="answer-listener">
          <VillagerArt villager={listener} size={62} />
        </span>
      )}
    </>
  )
}

/**
 * The scene as one button: a tap or Enter shows its words above it, clear of who reads; the same again,
 * Escape or a press elsewhere closes them. Being on her screen for a second is enough to have seen it.
 */
export function AnswerButton({
  answer,
  seen,
  className,
  style,
  disabled,
  onOpen,
  children,
}: {
  answer: Answer
  seen: () => void
  className: string
  style?: CSSProperties
  disabled?: boolean
  /** its words open: what else is open there closes */
  onOpen?: () => void
  children?: ReactNode
}) {
  const box = useRef<HTMLSpanElement>(null)
  const words = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  useSeen(box, answer.key, seen)
  useEffect(() => {
    if (!open) return
    const w = words.current
    if (w) {
      // at the edge of a phone they move aside, to stay whole
      // (it pops in from small, so where it goes comes from the layout)
      const [at, inside] = [box.current!.getBoundingClientRect(), w.closest('[data-answers]')?.getBoundingClientRect()]
      const [from, to] = [Math.max(0, inside?.left ?? 0) + 8, Math.min(document.documentElement.clientWidth, inside?.right ?? Infinity) - 8]
      const [left, top] = [at.left + w.offsetLeft - w.offsetWidth / 2, at.top + w.offsetTop]
      const aside = left + w.offsetWidth > to ? to - left - w.offsetWidth : left < from ? from - left : 0
      if (aside) w.style.marginLeft = `${Math.round(aside)}px`
      // in a low tank they come down a little
      if (inside && top < inside.top + 6) w.style.marginBottom = `${Math.round(top - inside.top - 6)}px`
      // and they may lie under the header
      w.scrollIntoView?.({ block: 'nearest' })
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      setOpen(false)
    }
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])
  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  return (
    <span ref={box} className={`answer ${className}`} style={style} data-answer={answer.world}>
      <button
        type="button"
        className="answer-button"
        aria-label={answer.name}
        aria-expanded={open}
        disabled={disabled}
        onClick={(e) => {
          // the water under it would take it for food
          e.stopPropagation()
          seen()
          if (!open) onOpen?.()
          setOpen(!open)
        }}
      >
        {children}
        {answer.world === 'village' && answer.reader && <ReadingAloud reader={answer.reader} listener={answer.listener} colour={answer.colour} />}
      </button>
      <span role="status" className="answer-say">
        {open && (
          <span ref={words} className="answer-words">
            {answer.words}
          </span>
        )}
      </span>
    </span>
  )
}

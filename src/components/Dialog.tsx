import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode, RefObject, SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Accent } from '#/lib/look'
import { popupOpened } from '#/lib/popups'
import { lastPress, samePlace } from './useSecondTap'

/**
 * The one frame of every pop-up (T-0291, D-0151): title at the top left, × at the top right, only
 * the middle scrolls, and the buttons stand still at the bottom with the main one last. From the
 * bottom of a phone, in the middle of a computer. ×, Escape, the back button and a press beside it
 * close it, and the focus goes back to what opened it.
 *
 * `Dialog` for a pop-up, `SidePanel` for a panel beside the thing she is changing, `FullScreen`
 * for a story over the whole screen, `useAsk` for "are you sure?". Nothing else in the app opens
 * a pop-up of its own (popupGuard.test.ts).
 */

type FocusBack = () => HTMLElement | null | undefined

const isFree = () => !document.activeElement || document.activeElement === document.body

/** The page's own title: the last one that shows, for a page lies over the shelf. */
function pageTitle(): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>('h1')].reverse()
  const h = all.find((x) => x.getClientRects().length > 0) ?? all[0] ?? null
  if (h && !h.hasAttribute('tabindex')) h.tabIndex = -1
  return h
}

/** The class of the round × and ‹, for a part that draws its own head. */
export const ROUND = 'btn dialog-round'

/** A smaller strip than this is the browser's own bar, not a keyboard. */
const KEYBOARD = 80

/**
 * A phone's keyboard lies over the page and doesn't make it smaller, so the buttons of a frame at the
 * bottom would stand behind it. While a frame is open it says how much is hidden (`--keys`) and how
 * high it may be (`--keys-room`); styles.css uses them on a phone only.
 */
function clearOfKeyboard(el: HTMLElement): () => void {
  const view = window.visualViewport
  if (!view) return () => {}
  let was = ''
  const follow = () => {
    // zoomed in with two fingers, a part is out of view too: that is no keyboard
    const hidden = Math.abs(view.scale - 1) < 0.01 ? Math.round(window.innerHeight - view.height - view.offsetTop) : 0
    const now = hidden < KEYBOARD ? '' : `${hidden}px ${Math.round(view.height)}px`
    if (now === was) return
    was = now
    el.toggleAttribute('data-keys', !!now)
    if (!now) {
      el.style.removeProperty('--keys')
      el.style.removeProperty('--keys-room')
      return
    }
    el.style.setProperty('--keys', `${hidden}px`)
    el.style.setProperty('--keys-room', `calc(${Math.round(view.height)}px - 1rem)`)
    const field = document.activeElement
    if (field && el.contains(field) && field.matches('input, textarea, select')) field.scrollIntoView({ block: 'nearest' })
  }
  follow()
  view.addEventListener('resize', follow)
  view.addEventListener('scroll', follow)
  return () => {
    view.removeEventListener('resize', follow)
    view.removeEventListener('scroll', follow)
  }
}

/** Opening and closing, the same for all three frames. */
function useFrame(ref: RefObject<HTMLElement | null>, { modal, onClose, returnFocus, foot }: { modal: boolean; onClose: () => void; returnFocus?: FocusBack; foot?: HTMLElement | null }) {
  const now = useRef({ onClose, returnFocus })
  now.current = { onClose, returnFocus }
  const top = useRef<() => boolean>(() => false)
  const close = useCallback(() => {
    // a field that saves when she leaves it, saves now too
    const field = document.activeElement as HTMLElement | null
    if (field && ref.current?.contains(field) && field.matches('input, textarea, select')) field.blur()
    now.current.onClose()
  }, [ref])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (foot) el.append(foot)
    const opener = document.activeElement as HTMLElement | null
    const d = modal ? (el as HTMLDialogElement) : null
    if (d && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
    }
    const start = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>('[data-frame-title]') ?? el
    start.focus({ preventScroll: true })
    const popup = popupOpened(close)
    const letGo = clearOfKeyboard(el)
    top.current = popup.onTop
    // Escape and Android's back ask first; "choose no file" in a file field inside sends its own `cancel` up
    const onCancel = (e: Event) => {
      if (e.target !== d) return
      e.preventDefault()
      close()
    }
    // the browser may close it without asking (a second Escape). Our own close, below, also ends up
    // here when React mounts twice, but by then it is open again
    const onClosed = (e: Event) => {
      if (e.target === d && !d?.open) now.current.onClose()
    }
    d?.addEventListener('cancel', onCancel)
    d?.addEventListener('close', onClosed)
    return () => {
      popup.gone()
      letGo()
      const inside = el.contains(document.activeElement) || isFree()
      if (d) {
        d.removeEventListener('cancel', onCancel)
        d.removeEventListener('close', onClosed)
        if (typeof d.close === 'function') d.close()
        else d.removeAttribute('open')
      }
      // a panel she had left already doesn't pull her back
      if (!inside) return
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
      // what opened it may be gone, now or a moment later
      setTimeout(() => {
        if (!isFree() || document.querySelector('dialog[open]')) return
        const to = now.current.returnFocus?.() ?? pageTitle()
        to?.focus({ preventScroll: true })
      }, 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { close, onTop: useCallback(() => top.current(), []) }
}

/**
 * What happens inside a pop-up is not for the part of the page that opened it: React would still
 * tell that part. Only React is stopped; a menu that closes on a tap elsewhere still hears it.
 */
const stop = (e: SyntheticEvent) => {
  e.isPropagationStopped = () => true
}
const KEEP_INSIDE = { onPointerUp: stop, onPointerMove: stop, onMouseDown: stop, onTouchStart: stop, onTouchMove: stop, onTouchEnd: stop, onSubmit: stop, onKeyUp: stop }

function onEscape(e: KeyboardEvent, close: () => void) {
  e.stopPropagation()
  if (e.key !== 'Escape' || e.defaultPrevented) return
  e.preventDefault()
  close()
}

/** Where the buttons go: `undefined` outside a frame (they stay where they are), `null` in a part that is hidden now. */
const Foot = createContext<HTMLElement | null | undefined>(undefined)

/** The pop-up's own buttons: other ones first, the one main button last. May stand anywhere in the content. */
export function DialogFoot({ children, inline }: { children: ReactNode; /** for a part that also stands in a page: the row its buttons get there */ inline?: string }) {
  const foot = useContext(Foot)
  if (foot === undefined) return inline ? <div className={inline}>{children}</div> : children
  return foot && createPortal(children, foot)
}

/** A part that stays drawn but hidden while another step shows: its buttons leave the foot too. */
export function HiddenPart({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  const foot = useContext(Foot)
  return <Foot.Provider value={hidden ? null : foot}>{children}</Foot.Provider>
}

const footElement = () => {
  const el = document.createElement('div')
  el.className = 'dialog-foot'
  return el
}

function Head({ id, title, emoji, onBack, backLabel, onClose, closeLabel = 'Close', children }: { id: string; title: ReactNode; emoji?: string; onBack?: () => void; backLabel?: string; onClose: (e: MouseEvent) => void; closeLabel?: string; children?: ReactNode }) {
  return (
    <header className="dialog-head">
      {onBack && (
        <button type="button" className="btn dialog-round" aria-label={backLabel ?? 'Back'} onClick={onBack}>
          ‹
        </button>
      )}
      <h2 id={id} tabIndex={-1} data-frame-title>
        {emoji && <span aria-hidden="true">{emoji} </span>}
        {title}
      </h2>
      {children}
      <button type="button" className="btn dialog-round" aria-label={closeLabel} onClick={onClose}>
        ×
      </button>
    </header>
  )
}

const useName = () => `d${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

/** The focus still on something in a step that is hidden now: a moment later the browser drops it. */
const isHidden = () => !!document.activeElement?.closest('[hidden]')

/**
 * After a step the button she pressed may be gone, or hidden: the focus goes to the title, for the new step.
 * A pop-up looks after every change (nothing outside it can have the focus), a panel at its own steps.
 */
function useStep(ref: RefObject<HTMLElement | null>, ...steps: unknown[]) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (isFree() || isHidden()) (ref.current?.querySelector<HTMLElement>('[data-frame-title]') ?? ref.current)?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, steps.length ? steps : undefined)
}

export interface DialogProps {
  title: ReactNode
  emoji?: string
  size?: 'small' | 'medium' | 'wide'
  /** always as high as it may be, so it doesn't jump while its content changes */
  tall?: boolean
  /** a second step: ‹ goes back to the first */
  onBack?: () => void
  /** "Back to …", or what going back does */
  backLabel?: string
  onClose: () => void
  /** where the focus goes when what opened it is gone; else the page's title */
  returnFocus?: FocusBack
  /** only one world or game opens it: that page's accent (look.ts, D-0152); without it a pop-up is lilac */
  accent?: Accent
  className?: string
  children: ReactNode
}

export function Dialog({ title, emoji, size = 'medium', tall, onBack, backLabel, onClose, returnFocus, accent, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [foot] = useState(footElement)
  const id = useName()
  const { close } = useFrame(ref, { modal: true, onClose, returnFocus, foot })
  useStep(ref)
  const tooSoon = useTooSoon(true)
  const press = usePressBeside(ref, close, tooSoon)
  return createPortal(
    <dialog
      ref={ref}
      className={`dialog dialog-${size}${tall ? ' tall' : ''}${className ? ` ${className}` : ''}`}
      aria-labelledby={id}
      data-accent={accent}
      {...KEEP_INSIDE}
      {...press}
      onKeyDown={(e) => onEscape(e, close)}
    >
      {/* on a phone the × of Add a book comes up under the finger on + Add; from the keyboard (detail 0) it always closes */}
      <Head id={id} title={title} emoji={emoji} onBack={onBack} backLabel={backLabel} onClose={(e) => void ((e.detail > 0 && tooSoon(e)) || onClose())} />
      <Foot.Provider value={foot}>
        <div className="dialog-body">{children}</div>
      </Foot.Provider>
    </dialog>,
    document.body,
  )
}

/** So long after opening a press may still be the second tap of the one that opened it. */
const PAUSE = 500
/** A slow second tap, at the place of the first: the × of Add a book stands where + Add stood (T-0310). */
const SLOW_PAUSE = 1000

/**
 * Whether a press came too soon after opening to be meant: a double tap lands on what has just come
 * up under the finger. Goes by when she pressed, not by when a slow phone gets to it; each press too
 * soon starts the pause again, so tapping on and on doesn't get through. `slow` waits longer for the
 * first press, when it lands where the one before the opening did.
 */
function useTooSoon(slow = false): (e: SyntheticEvent) => boolean {
  const since = useRef(Infinity)
  const opener = useRef<{ x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    since.current = performance.now()
    opener.current = slow ? lastPress() : null
  }, [slow])
  return (e) => {
    const { clientX: x, clientY: y } = e.nativeEvent as globalThis.MouseEvent
    const pause = opener.current && samePlace(opener.current, { x, y }) ? SLOW_PAUSE : PAUSE
    opener.current = null
    if (e.timeStamp - since.current >= pause) return false
    since.current = Math.max(since.current, e.timeStamp)
    return true
  }
}

/** Only a press that begins and ends beside it closes it: dragging out of a field doesn't. */
function usePressBeside(ref: RefObject<HTMLDialogElement | null>, onClose: () => void, tooSoon: (e: SyntheticEvent) => boolean) {
  const beside = useRef(false)
  return {
    onPointerDown: (e: SyntheticEvent) => {
      stop(e)
      beside.current = e.target === ref.current && !tooSoon(e)
    },
    onClick: (e: SyntheticEvent) => {
      stop(e)
      const both = beside.current && e.target === ref.current
      beside.current = false
      if (both) onClose()
    },
  }
}

/**
 * A panel beside the thing she is changing: the same head and buttons, but the page stays usable,
 * so no veil, and Tab may leave. `className` says where it stands.
 */
export function SidePanel({ title, emoji, onBack, backLabel, onClose, returnFocus, accent, className, children }: Omit<DialogProps, 'size' | 'tall'>) {
  const ref = useRef<HTMLElement>(null)
  const [foot] = useState(footElement)
  const id = useName()
  useSidePanel(ref, { onClose, returnFocus, foot })
  useStep(ref, !!onBack)
  return (
    <section ref={ref} className={`side-panel${className ? ` ${className}` : ''}`} role="dialog" aria-labelledby={id} data-accent={accent}>
      <Head id={id} title={title} emoji={emoji} onBack={onBack} backLabel={backLabel} onClose={onClose} />
      <Foot.Provider value={foot}>
        <div className="dialog-body">{children}</div>
      </Foot.Provider>
    </section>
  )
}

/** The behaviour of a side panel, for one that draws its own head (the open book). */
export function useSidePanel(ref: RefObject<HTMLElement | null>, { onClose, returnFocus, foot, fieldsKeepEscape }: { onClose: () => void; returnFocus?: FocusBack; foot?: HTMLElement; /** Escape in a field stays there */ fieldsKeepEscape?: boolean }) {
  const { close, onTop } = useFrame(ref, { modal: false, onClose, returnFocus, foot })
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !onTop() || document.querySelector('dialog[open]')) return
      if (fieldsKeepEscape && e.target instanceof Element && e.target.matches('input, select, textarea')) return
      close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, onTop, fieldsKeepEscape])
}

/**
 * A story or a page of the journal over the whole screen: the same behaviour, its own picture. What
 * it draws fills it; a press that lands beside that closes it. Put `ROUND` on its ×.
 */
export function FullScreen({ label, onClose, returnFocus, className, style, onKeyDown, children }: { label: string; onClose: () => void; returnFocus?: FocusBack; className?: string; style?: CSSProperties; onKeyDown?: (e: KeyboardEvent) => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { close } = useFrame(ref, { modal: true, onClose, returnFocus })
  useStep(ref)
  const press = usePressBeside(ref, close, useTooSoon())
  return createPortal(
    <dialog
      ref={ref}
      className={`full-screen${className ? ` ${className}` : ''}`}
      aria-label={label}
      tabIndex={-1}
      style={style}
      {...KEEP_INSIDE}
      {...press}
      onKeyDown={(e) => {
        onEscape(e, close)
        if (!e.defaultPrevented) onKeyDown?.(e)
      }}
    >
      {children}
    </dialog>,
    document.body,
  )
}

interface Question {
  title: string
  /** what the other button says: "Remove" */
  yes: string
  onYes: () => void
}

/** On a phone its yes comes up right under the finger that asked, so the first moment it takes no press. */
function Ask({ question, no }: { question: Question; no: () => void }) {
  const tooSoon = useTooSoon()
  return (
    <Dialog title={question.title} size="small" onClose={no} className="dialog-ask">
      <DialogFoot>
        <button type="button" className="btn" onClick={no}>
          Keep it
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={(e) => {
            if (tooSoon(e)) return
            no()
            question.onYes()
          }}
        >
          {question.yes}
        </button>
      </DialogFoot>
    </Dialog>
  )
}

/** "Are you sure?" as a card of the app: `ask({ title, yes, onYes })`, and draw `node`. Closing it any way means no. */
export function useAsk(): [(q: Question) => void, ReactNode] {
  const [question, setQuestion] = useState<Question | null>(null)
  const no = () => setQuestion(null)
  return [setQuestion, question && <Ask question={question} no={no} />]
}

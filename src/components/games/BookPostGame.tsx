import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import { village } from '#/lib/cottage'
import { villagersOf } from '#/lib/villagers'
import { FRIEND_LIST, PAPERS, RIBBONS, SEALS, STAMPS, paperAt } from '#/lib/bookPost/catalog'
import { ALL, FRIENDS, MAX_POSTCARDS, canSwap, friendsNamed, friendsToName, unlocked } from '#/lib/bookPost/store'
import type { Post, Unlock } from '#/lib/bookPost/store'
import { choicesFor, fillBoard, fittingBooks, nameFriend, senderOf, sendersOf, sendParcel, swapWish, unpackWish, wishCtx, wishPhrase, wishText } from '#/lib/bookPost/wishes'
import type { Wrapping } from '#/lib/bookPost/wishes'
import { FriendFigure, PaperSwatch, ParcelShape, PostOfficeScene, RibbonSwatch, SCENE, SealArt, SenderArt, StampArt } from './BookPostArt'
import { BookPostcard, BookPostcardAlbum } from './BookPostcards'
import { GoodnightPostcard } from './GoodnightPostcard'
import { goodnightCards, thisWeeksGoodnight } from '#/lib/bookPost/goodnight'
import { sleepReadIds } from '#/lib/sleepSeries'
import { playChime, playPop } from './gameSound'

interface Props {
  books: readonly Book[]
  post: Post | undefined
  today: string
  onChange: (change: (now: Post | undefined) => Post | undefined) => void
  volume: number
  onShowBook?: (id: string) => void
  /** the postcards kept: 12 in the extras entry, 30 in the `games` field (T-0171) */
  max?: number
}

type Step =
  | { at: 'office' }
  | { at: 'book'; card: number }
  | { at: 'wrap'; card: number; book: string; part: number }
  | { at: 'sent'; packed: string; unlock: { kind: Unlock; index: number } | null; newFriend: number | null }
  | { at: 'album' }

const PARTS = ['Paper', 'String or ribbon', 'Stamp', 'Wax seal', 'Post it'] as const

const unlockName = (u: { kind: Unlock; index: number }) =>
  u.kind === 'stamp' ? `the ${STAMPS[u.index]?.name} stamp` : u.kind === 'paper' ? `the ${PAPERS[u.index]?.name} paper` : `the ${RIBBONS[u.index]?.name}`

const reducedMotion = () => {
  try {
    return typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return true
  }
}

/**
 * Book post (Hanna, 5 December 2026, T-0168): the village post office with three wish cards on the
 * corkboard. She picks a wish, one of her finished books that fits, a paper, a ribbon, a stamp and
 * a wax seal, and posts the parcel in the red postbox; a thank-you postcard comes back. On a phone
 * one step per screen with Next; on a wide screen the scene and the choices side by side.
 */
export function BookPostGame({ books, post, today, onChange, volume, onShowBook, max = MAX_POSTCARDS }: Props) {
  const villagers = useMemo(() => villagersOf(village(books, today)).map((v) => v.info), [books, today])
  const postmaster = villagers.find((v) => v.kind === 'postoffice')
  const ctx = useMemo(() => wishCtx(books, today), [books, today])
  const senders = useMemo(() => sendersOf(post, villagers), [post, villagers])
  const [step, setStep] = useState<Step>({ at: 'office' })
  const [wrap, setWrap] = useState<Wrapping>({ paper: 0, ribbon: 0, stamp: 0, seal: 0 })
  const [said, setSaid] = useState('')
  // the first sleep read of each week brings a goodnight postcard (T-0225): worked out, never saved
  const goodnight = useMemo(() => goodnightCards(books, sleepReadIds(books as Book[]), post, today), [books, post, today])
  const pinned = thisWeeksGoodnight(goodnight, today)
  const [pinFlipped, setPinFlipped] = useState(false)
  const toName = friendsToName(post)

  // keep three wish cards on the corkboard (once every friend who wrote has a name)
  useEffect(() => {
    if (toName > 0) return
    if (fillBoard(post, senders, ctx) !== post) onChange((now) => fillBoard(now, sendersOf(now, villagers), ctx))
  }, [post, senders, ctx, toName, villagers, onChange])

  const board = post?.w ?? []

  if (step.at === 'office' && toName > 0) return <NameFriend post={post} onName={(name) => onChange((now) => nameFriend(now, name))} />

  if (step.at === 'album') {
    return (
      <div className="bp">
        <div className="bp-bar">
          <button type="button" className="btn small" onClick={() => setStep({ at: 'office' })}>
            ← The post office
          </button>
          <h2>📬 Your postcards</h2>
        </div>
        <p className="muted small-text">Tap a postcard to turn it over. The newest {max} are kept.</p>
        <BookPostcardAlbum post={post} books={books} onShowBook={onShowBook} goodnight={goodnight} max={max} />
      </div>
    )
  }

  if (step.at === 'sent') {
    const sender = senderOf(step.packed[0], post)
    return (
      <div className="bp">
        <div className="bp-stage">
          <div className="bp-scene bp-counter-top">
            <SentCard packed={step.packed} post={post} books={books} onShowBook={onShowBook} />
          </div>
          <div className="bp-panel">
            <h2 className="bp-title">A postcard from {sender?.first ?? 'a friend'}!</h2>
            <p>Tap the postcard to turn it over and read it.</p>
            {step.unlock && (
              <p className="bp-note">
                <span aria-hidden>🎁</span> New for your parcels: {unlockName(step.unlock)}!
              </p>
            )}
            {step.newFriend !== null && (
              <p className="bp-note">
                <span aria-hidden>✉️</span> And a letter came from someone new…
              </p>
            )}
            <button type="button" className="btn primary bp-next" onClick={() => setStep({ at: 'office' })}>
              Back to the post office
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (step.at === 'book' || step.at === 'wrap') {
    const wish = unpackWish(board[step.card] ?? '')
    const sender = wish ? senderOf(wish.who, post) : null
    if (!wish || !sender) {
      return (
        <div className="bp">
          <button type="button" className="btn small" onClick={() => setStep({ at: 'office' })}>
            ← The post office
          </button>
        </div>
      )
    }
    const fits = fittingBooks(wish, ctx)
    const back = () => setStep({ at: 'office' })
    const forWhom = (
      <p className="bp-for">
        <SenderArt sender={sender} size={40} /> For {sender.name}: {wishPhrase(wish, sender)}
      </p>
    )

    if (step.at === 'book') {
      return (
        <div className="bp">
          <div className="bp-stage">
            <div className="bp-scene">
              <SceneSvg postmaster={postmaster} wrap={{}} />
            </div>
            <div className="bp-panel">
              <p className="bp-step muted small-text">Step 1 of 6 · A book</p>
              {forWhom}
              <h2 className="bp-title">Which book will you send?</h2>
              <ul className="bp-books">
                {fits.map((b) => (
                  <li key={b.id}>
                    <button type="button" className="bp-book" onClick={() => setStep({ at: 'wrap', card: step.card, book: b.id, part: 0 })}>
                      <span className="bp-spine" style={{ background: b.color }} aria-hidden />
                      <span className="bp-book-text">
                        <strong>{b.title}</strong>
                        <span className="small-text muted">{b.authors.join(', ')}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn bp-next" onClick={back}>
                ← Back
              </button>
            </div>
          </div>
        </div>
      )
    }

    const book = books.find((b) => b.id === step.book)
    const choices = choicesFor(post, today)
    const part = step.part
    const shown: Partial<Wrapping> = { paper: wrap.paper, ...(part >= 1 && { ribbon: wrap.ribbon }), ...(part >= 2 && { stamp: wrap.stamp }), ...(part >= 3 && { seal: wrap.seal }) }
    const go = (p: number) => setStep({ ...step, part: p })
    const post_ = (where: 'drag' | 'tap') => {
      const sent = sendParcel(post, step.card, { id: step.book }, wrap, senders, ctx, today, max)
      if (!sent) return
      playPop(volume)
      onChange((now) => sendParcel(now, step.card, { id: step.book }, wrap, sendersOf(now, villagers), ctx, today, max)?.post ?? now)
      setSaid(where === 'drag' ? 'Into the postbox it goes!' : 'Posted!')
      const show = () => {
        playChime(volume)
        setStep({ at: 'sent', packed: sent.post.c!.at(-1)!, unlock: sent.unlock, newFriend: sent.newFriend })
      }
      if (reducedMotion()) show()
      else setTimeout(show, 650)
    }
    // keep the choice inside what she has (a paper of last season, say)
    const pick = <K extends keyof Wrapping>(k: K, list: number[]) => (list.includes(wrap[k]) ? wrap[k] : list[0])
    if (wrap.paper !== pick('paper', choices.papers) || wrap.ribbon !== pick('ribbon', choices.ribbons) || wrap.stamp !== pick('stamp', choices.stamps)) {
      setWrap({ ...wrap, paper: pick('paper', choices.papers), ribbon: pick('ribbon', choices.ribbons), stamp: pick('stamp', choices.stamps) })
    }

    return (
      <div className="bp">
        <div className="bp-stage">
          <div className="bp-scene">
            {part === 4 ? <PostScene postmaster={postmaster} wrap={wrap} onPost={post_} /> : <SceneSvg postmaster={postmaster} wrap={shown} />}
          </div>
          <div className="bp-panel">
            <p className="bp-step muted small-text">
              Step {part + 2} of 6 · {PARTS[part]}
            </p>
            {forWhom}
            {book && <p className="small-text">Wrapping {book.title}</p>}
            {part === 0 && (
              <Choices label="Pick a paper" items={choices.papers} on={wrap.paper} name={(i) => `${paperAt(i).name}${i >= PAPERS.length ? ' (the season’s paper)' : ''}`} art={(i) => <PaperSwatch paper={i} uid={`c${i}`} />} onPick={(i) => setWrap({ ...wrap, paper: i })} />
            )}
            {part === 1 && <Choices label="Pick string or a ribbon" items={choices.ribbons} on={wrap.ribbon} name={(i) => RIBBONS[i].name} art={(i) => <RibbonSwatch ribbon={i} />} onPick={(i) => setWrap({ ...wrap, ribbon: i })} />}
            {part === 2 && <Choices label="Pick a stamp from your sheet" items={choices.stamps} on={wrap.stamp} name={(i) => `${STAMPS[i].name} stamp`} art={(i) => <StampArt stamp={i} uid={`c${i}`} size={36} />} onPick={(i) => setWrap({ ...wrap, stamp: i })} />}
            {part === 3 && <Choices label="Pick a wax colour" items={choices.seals} on={wrap.seal} name={(i) => `${SEALS[i].name} wax`} art={(i) => <SealArt seal={i} size={36} />} onPick={(i) => setWrap({ ...wrap, seal: i })} />}
            {part === 4 && (
              <>
                <h2 className="bp-title">Post it!</h2>
                <p>Drag the parcel into the red postbox, or tap it.</p>
                <button type="button" className="btn primary bp-next" onClick={() => post_('tap')}>
                  📮 Post the parcel
                </button>
              </>
            )}
            <p className="small-text bp-said" role="status" aria-live="polite">
              {said}
            </p>
            <div className="bp-nav">
              <button type="button" className="btn" onClick={() => (part === 0 ? setStep({ at: 'book', card: step.card }) : go(part - 1))}>
                ← Back
              </button>
              {part < 4 && (
                <button type="button" className="btn primary" onClick={() => go(part + 1)}>
                  Next →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // the office: the corkboard with three wishes
  const swapOk = canSwap(post, today)
  const u = unlocked(post?.n ?? 0)
  return (
    <div className="bp">
      <div className="bp-stage">
        <div className="bp-scene">
          <SceneSvg postmaster={postmaster} wrap={null} />
        </div>
        <div className="bp-panel">
          <h2 className="bp-title">The corkboard</h2>
          {board.length === 0 ? (
            <p className="bp-note">Finish a book and your friends will start pinning wishes here.</p>
          ) : (
            <ul className="bp-board">
              {board.map((s, i) => {
                const w = unpackWish(s)
                const sender = w ? senderOf(w.who, post) : null
                if (!w || !sender) return null
                return (
                  <li key={`${s}-${i}`} className="bp-wish">
                    <button type="button" className="bp-card" onClick={() => setStep({ at: 'book', card: i })}>
                      <SenderArt sender={sender} size={48} />
                      <span className="bp-card-text">
                        <strong>{sender.name}</strong>
                        <span>{wishText(w, sender)}</span>
                      </span>
                    </button>
                    {swapOk && (
                      <button
                        type="button"
                        className="btn small bp-swap"
                        onClick={() => {
                          onChange((now) => swapWish(now, i, sendersOf(now, villagers), ctx, today))
                          setSaid(`${sender.first}'s wish was swapped for a new one. Another swap tomorrow.`)
                        }}
                      >
                        Swap<span className="visually-hidden"> {sender.first}'s wish</span>
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {!swapOk && board.length > 0 && <p className="muted small-text">You swapped a wish today. Another swap tomorrow.</p>}
          {pinned ? (
            <div className="gn-pin">
              <p className="small-text gn-pin-title">🌙 Pinned this week: a goodnight postcard</p>
              <GoodnightPostcard card={pinned} post={post} flipped={pinFlipped} onFlip={() => setPinFlipped(!pinFlipped)} />
            </div>
          ) : (
            <p className="muted small-text gn-hint">🌙 Your first sleep read of the week brings a goodnight postcard.</p>
          )}
          <p className="small-text bp-said" role="status" aria-live="polite">
            {said}
          </p>
          <div className="bp-foot">
            <button type="button" className="btn" onClick={() => setStep({ at: 'album' })}>
              📬 Postcards ({Math.min(max, (post?.c?.length ?? 0) + goodnight.length)})
            </button>
            <span className="small-text muted">
              {post?.n ?? 0} {(post?.n ?? 0) === 1 ? 'parcel' : 'parcels'} posted
            </span>
          </div>
          <ul className="bp-collections small-text" aria-label="Your collections">
            <li>Friends {friendsNamed(post)}/{FRIENDS}</li>
            <li>Stamps {u.stamp}/{ALL.stamp}</li>
            <li>Papers {u.paper}/{ALL.paper}</li>
            <li>Ribbons {u.ribbon}/{ALL.ribbon}</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ---- pieces ---------------------------------------------------------------------------------- */

function SceneSvg({ postmaster, wrap }: { postmaster?: Parameters<typeof PostOfficeScene>[0]['postmaster']; wrap: Partial<Wrapping> | null }) {
  const { x, y, w, h } = SCENE.parcel
  return (
    <svg className="bp-scene-svg" viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} aria-hidden="true">
      <PostOfficeScene
        postmaster={postmaster}
        parcel={
          wrap ? (
            <g transform={`translate(${x} ${y})`}>
              <ParcelShape wrap={wrap} uid="scene" w={w} h={h} />
            </g>
          ) : (
            <g transform="translate(120 112)">
              <ParcelShape wrap={{ paper: 0, ribbon: 0 }} uid="pile-a" w={46} h={32} />
              <g transform="translate(52 6)">
                <ParcelShape wrap={{ paper: 2, ribbon: 2 }} uid="pile-b" w={34} h={26} />
              </g>
            </g>
          )
        }
      />
    </svg>
  )
}

/** The last step: the parcel on the counter, dragged (or tapped) into the red postbox. */
function PostScene({ postmaster, wrap, onPost }: { postmaster?: Parameters<typeof PostOfficeScene>[0]['postmaster']; wrap: Wrapping; onPost: (how: 'drag' | 'tap') => void }) {
  const { x, y, w, h } = SCENE.parcel
  const box = SCENE.box
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<{ id: number; ox: number; oy: number; x: number; y: number; moved: boolean } | null>(null)
  const [gone, setGone] = useState(false)
  const posted = useRef(false)
  const justDragged = useRef(false)
  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m) return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
  const post = (how: 'drag' | 'tap') => {
    if (posted.current) return
    posted.current = true
    setGone(true)
    onPost(how)
  }
  const onDown = (e: ReactPointerEvent<SVGGElement>) => {
    const pt = toSvg(e)
    if (!pt || gone) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ id: e.pointerId, ox: pt.x - x, oy: pt.y - y, x, y, moved: false })
  }
  const onMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.id) return
    const pt = toSvg(e)
    if (!pt) return
    const nx = pt.x - drag.ox
    const ny = pt.y - drag.oy
    setDrag({ ...drag, x: nx, y: ny, moved: drag.moved || Math.hypot(nx - x, ny - y) > 6 })
  }
  const onUp = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    setDrag(null)
    // a tap is the click that follows
    if (!d.moved) return
    justDragged.current = true
    const cx = d.x + w / 2
    const cy = d.y + h / 2
    if (cx > box.x - 40 && cy > box.y - 30 && cy < box.y + box.h) post('drag')
  }
  const pos = gone ? { x: box.x + box.w / 2 - 6, y: box.y + 34, s: 0.1 } : drag?.moved ? { x: drag.x, y: drag.y, s: 0.8 } : { x, y, s: 1 }
  return (
    <svg ref={svgRef} className="bp-scene-svg bp-post-svg" viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} role="group" aria-label="The counter with your parcel and the red postbox">
      <PostOfficeScene postmaster={postmaster} />
      <g
        className={`bp-parcel${drag?.moved ? ' bp-dragging' : ''}${gone ? ' bp-gone' : ''}`}
        style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${pos.s})` }}
        role="button"
        tabIndex={gone ? -1 : 0}
        aria-label="Your parcel: post it in the red postbox"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
        onClick={() => {
          if (justDragged.current) justDragged.current = false
          else post('tap')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            post('tap')
          }
        }}
      >
        <rect className="bp-grab" x={-6} y={-6} width={w + 12} height={h + 12} rx={8} />
        <ParcelShape wrap={wrap} uid="post" w={w} h={h} />
      </g>
    </svg>
  )
}

function Choices({ label, items, on, name, art, onPick }: { label: string; items: number[]; on: number; name: (i: number) => string; art: (i: number) => ReactNode; onPick: (i: number) => void }) {
  return (
    <fieldset className="bp-choices">
      <legend className="bp-title">{label}</legend>
      <div className="bp-options">
        {items.map((i) => (
          <button key={i} type="button" className="bp-option" aria-pressed={on === i} onClick={() => onPick(i)}>
            {art(i)}
            <span className="bp-option-name">{name(i)}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function SentCard({ packed, post, books, onShowBook }: { packed: string; post: Post | undefined; books: readonly Book[]; onShowBook?: (id: string) => void }) {
  const [flipped, setFlipped] = useState(false)
  return <BookPostcard packed={packed} post={post} books={books} flipped={flipped} onFlip={() => setFlipped(!flipped)} onShowBook={onShowBook} fresh />
}

/** A friend wrote for the first time: she gives them a name (a sweet one is ready). */
function NameFriend({ post, onName }: { post: Post | undefined; onName: (name: string) => void }) {
  const i = friendsNamed(post)
  const friend = FRIEND_LIST[i]
  const [name, setName] = useState(friend?.suggest ?? '')
  useEffect(() => setName(friend?.suggest ?? ''), [friend])
  if (!friend) return null
  const first = i < 4
  return (
    <div className="bp">
      <div className="bp-stage">
        <div className="bp-scene bp-letter">
          <svg viewBox="0 0 100 100" className="bp-friend-big" aria-hidden="true">
            <FriendFigure animal={friend.animal} />
          </svg>
        </div>
        <form
          className="bp-panel"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) onName(name)
          }}
        >
          <h2 className="bp-title">{first ? 'A letter at the post office!' : 'A new friend wrote to you!'}</h2>
          <p>
            A little {friend.animal} {first ? 'wants to be your post friend' : `from ${friend.group === 'classic' ? 'the village' : friend.group === 'woodland' ? 'the woods' : friend.group === 'seaside' ? 'the seaside' : 'the farm'} says hello`}. What shall we call them?
          </p>
          <label className="bp-name">
            <span>Name</span>
            <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </label>
          <button type="submit" className="btn primary bp-next" disabled={!name.trim()}>
            That’s their name
          </button>
          {friendsToName(post) > 1 && (
            <p className="muted small-text">
              {friendsToName(post) - 1} more {friendsToName(post) === 2 ? 'friend waits' : 'friends wait'} to be named.
            </p>
          )}
        </form>
      </div>
    </div>
  )
}

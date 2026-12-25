import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { PER_PAGE, SPOTS, SWAP_COST, albumLine, albumOf, earnedLine, feltOf, missingSpots, nameParts, nextTag, seasonsOf, setTcSeason, swapIn, swapLine, tagText, tcSeason } from '#/lib/darts/cards'
import type { Album, Earned, Owned, Tag } from '#/lib/darts/cards'
import type { Predict } from '#/lib/darts/predict'
import { seasonOf } from '#/lib/darts/predict'
import { countryName } from '#/lib/darts/countries'
import { usePredict } from './predict/usePredict'
import { Flag } from './predict/Flag'
import { useCards } from './useCards'

/**
 * Darts › 🃏 Cards (T-0261 Design, Hanna's grill of 24 Dec 2026): the pack of new cards, the swap
 * pile and the season's album: the top 32 on 4 pages of 8 numbered spots, the others on extra pages.
 */

/** What a card shows: the album's entry, or an empty spot's player. */
interface Face {
  name: string
  nick: string | null
  country: string | null
  seed: number | null
}

const timesText = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const chunk = <T,>(list: readonly T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

/** The felt card's face (the Design: country felt, cream stitched border, a ribbon with the name). */
export function CardFace({ face, size }: { face: Face; size?: number }) {
  const { first, last } = nameParts(face.name)
  const country = face.country ? countryName(face.country) : ''
  const style = { '--felt': feltOf(face.country), ...(size && { width: `${size}px` }) } as CSSProperties
  return (
    <span className="tcard" style={style} aria-hidden>
      <span className={face.seed ? 'tcard-no' : 'tcard-no star'}>{face.seed ? `#${face.seed}` : '☆'}</span>
      <span className="tcard-flag">{face.country ? <Flag code={face.country} /> : null}</span>
      <span className="tcard-ribbon">
        {first && <span className="tcard-first">{first}</span>}
        <span className="tcard-last">{last}</span>
        {face.nick && (
          <span className="tcard-nick" title={face.name}>
            {face.nick}
          </span>
        )}
        {country && <span className="tcard-country">{country}</span>}
      </span>
    </span>
  )
}

/** A card face down: lilac felt, stitched dartboard rings and a 🎯. */
export function CardBack({ size }: { size?: number }) {
  return (
    <span className="tcard tcard-back" style={size ? { width: `${size}px` } : undefined} aria-hidden>
      <span className="tcard-rings">🎯</span>
    </span>
  )
}

const ownedFace = (o: Owned): Face => ({ name: o.name, nick: o.nick, country: o.country, seed: o.seed })
const ownedOf = (a: Album, key: string) => a.spots.find((s) => s.card?.key === key)?.card ?? a.extras.find((o) => o.key === key) ?? null
const tagWords = (t: Tag) => (t.kind === 'spot' ? `New, spot ${t.seed}.` : t.kind === 'extra' ? 'New, extra page.' : 'Double, to the swap pile.')
const tagClass = (t: Tag) => (t.kind === 'spot' ? 'tcard-tag gold' : t.kind === 'extra' ? 'tcard-tag lilac' : 'tcard-tag oat')

/** A small dialog: the heading names it, the focus stays inside, Escape or a tap outside closes it. */
function Dialog({ title, onClose, children, id }: { title: string; onClose: () => void; children: ReactNode; id: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const first = box.current?.querySelector<HTMLElement>('input:checked, input, button')
    first?.focus()
  }, [])
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !box.current) return
    const all = [...box.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:checked, select')]
    if (!all.length) return
    const at = all.indexOf(document.activeElement as HTMLElement)
    if (e.shiftKey && at <= 0) {
      e.preventDefault()
      all[all.length - 1].focus()
    } else if (!e.shiftKey && at === all.length - 1) {
      e.preventDefault()
      all[0].focus()
    }
  }
  return (
    <div className="tcards-backdrop" onClick={onClose}>
      <div ref={box} className="tcards-dialog dash-card" role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
        <h3 id={id}>{title}</h3>
        {children}
      </div>
    </div>
  )
}

interface Flipped {
  card: Earned
  tag: Tag
  face: Face
}

export function CardsTab({ accountId, today }: { accountId: string | null; today: string }) {
  const [p] = usePredict()
  const store = useCards(accountId)
  const seasons = useMemo(() => seasonsOf(p, today), [p, today])
  const current = seasons[0] ?? seasonOf(today)
  const [season, setSeason] = useState(current)
  const shown = seasons.includes(season) ? season : current
  const look = shown !== current
  const saved = tcSeason(store.tc, shown)
  const album = useMemo(() => albumOf(p, shown, saved), [p, shown, saved])

  // a result undone took cards away: what was opened past the end comes back down, so a new card waits in the pack
  useEffect(() => {
    if (look || saved.n <= album.all.length) return
    store.change((t) => setTcSeason(t, shown, { ...tcSeason(t, shown), n: album.all.length }, Date.now()))
  }, [look, saved.n, album.all.length, shown, store])

  const save = (n: number, w = saved.w) => store.change((t) => setTcSeason(t, current, { n, w }, Date.now()))

  // the pack stage
  const [stage, setStage] = useState<{ from: number } | null>(null)
  const [flipped, setFlipped] = useState<Flipped | null>(null)
  const [all, setAll] = useState<Flipped[] | null>(null)
  const [glow, setGlow] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [live, setLive] = useState('')
  const openBtn = useRef<HTMLButtonElement>(null)
  const flipBtn = useRef<HTMLButtonElement>(null)
  const swapBtn = useRef<HTMLButtonElement>(null)
  const albumRef = useRef<HTMLHeadingElement>(null)
  const stageNew = useRef<string[]>([])
  // reduced motion: a gold outline that stays until the tab is left, instead of a 2 s glow
  const glowOff = () => {
    if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) window.setTimeout(() => setGlow([]), 2000)
  }

  const flipOne = (a: Album): Flipped | null => {
    const tag = nextTag(p, a)
    const card = a.pack[0]
    if (!tag || !card) return null
    const after = albumOf(p, current, { ...saved, n: a.opened + 1 })
    const o = ownedOf(after, card.key)
    return { card, tag, face: o ? ownedFace(o) : { name: card.name, nick: null, country: null, seed: null } }
  }

  const total = stage ? album.all.length - stage.from : 0
  const at = stage ? album.opened - stage.from : 0

  const flip = () => {
    const f = flipOne(album)
    if (!f) return
    save(album.opened + 1)
    if (f.tag.kind !== 'double') stageNew.current.push(f.card.key)
    setFlipped(f)
    setLive(`Card ${at + 1} of ${total}: ${[f.face.name, f.face.nick, f.face.country ? countryName(f.face.country) : ''].filter(Boolean).join(', ')}. ${tagWords(f.tag)}`)
  }
  const next = () => {
    setFlipped(null)
    requestAnimationFrame(() => flipBtn.current?.focus())
  }
  const flipAll = () => {
    const out: Flipped[] = flipped ? [flipped] : []
    let a = album
    for (;;) {
      const f = flipOne(a)
      if (!f) break
      out.push(f)
      if (f.tag.kind !== 'double') stageNew.current.push(f.card.key)
      a = albumOf(p, current, { ...saved, n: a.opened + 1 })
    }
    save(album.all.length)
    setFlipped(null)
    setAll(out)
    const n = (k: Tag['kind']) => out.filter((f) => f.tag.kind === k).length
    setLive([`${n('spot')} new`, `${n('extra')} extra`, `${n('double')} ${n('double') === 1 ? 'double' : 'doubles'}`].join(' · '))
  }
  const openStage = () => {
    stageNew.current = []
    setStatus('')
    setAll(null)
    setFlipped(null)
    setStage({ from: album.opened })
    requestAnimationFrame(() => flipBtn.current?.focus())
  }
  const closeStage = (done = false) => {
    setStage(null)
    setFlipped(null)
    setAll(null)
    const left = album.pack.length
    setStatus(left && !done ? `${left} ${left === 1 ? 'card' : 'cards'} still in the pack.` : '')
    if (done || !left) {
      setGlow(stageNew.current)
      glowOff()
      requestAnimationFrame(() => {
        albumRef.current?.scrollIntoView?.({ block: 'start' })
        ;(left ? openBtn.current : (swapBtn.current ?? albumRef.current))?.focus()
      })
    } else requestAnimationFrame(() => openBtn.current?.focus())
  }

  // the swap dialog and the card details
  const [swapping, setSwapping] = useState(false)
  const [pick, setPick] = useState<number | null>(null)
  const [details, setDetails] = useState<{ o: Owned; el: HTMLElement } | null>(null)
  const missing = missingSpots(album)
  const swap = swapLine(album)
  const doSwap = () => {
    const seed = pick ?? missing[0]?.seed
    if (!seed) return
    const next = swapIn(album, saved, seed)
    if (next === saved) return
    save(saved.n, next.w)
    setSwapping(false)
    setGlow([album.spots[seed - 1].name])
    glowOff()
    setStatus(`${album.spots[seed - 1].name} is in spot #${seed}.`)
    requestAnimationFrame(() => document.getElementById(`tcard-spot-${seed}`)?.focus())
  }

  const filled = album.spots.filter((s) => s.card).length
  const empty = !album.all.length && !album.pack.length && !saved.w.length
  const glows = (o: Owned) => glow.includes(o.key) || glow.includes(o.name)

  const pages = chunk(album.spots, PER_PAGE)
  const extraPages = chunk(album.extras, PER_PAGE)

  const card = (o: Owned, label: string, id?: string) => (
    <button type="button" id={id} className={glows(o) ? 'tcard-btn glow' : 'tcard-btn'} aria-label={label} onClick={(e) => setDetails({ o, el: e.currentTarget })}>
      <CardFace face={ownedFace(o)} />
    </button>
  )

  return (
    <div className="darts-cards tcards">
      <section className="dash-card darts-wide" aria-labelledby="tcards-title">
        <div className="tcards-head">
          <h2 id="tcards-title">🃏 Cards</h2>
          {seasons.length > 1 && (
            <label className="tcards-season">
              <span>Season</span>
              <select value={shown} onChange={(e) => setSeason(e.target.value)}>
                {seasons.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="small-text muted">{albumLine(album)}</p>
        {store.demo && <p className="small-text muted">Demo cards: nothing is saved.</p>}
        {empty && <p className="small-text muted">No cards yet. Every match you call right in your brackets gives you the winner's card.</p>}
        <p className="visually-hidden" role="status" aria-live="polite">
          {status}
        </p>
        {status && (
          <p className="small-text" aria-hidden>
            {status}
          </p>
        )}

        {stage ? (
          <div className="tcards-stage" onKeyDown={(e) => e.key === 'Escape' && closeStage()}>
            <p className="visually-hidden" aria-live="polite">
              {live}
            </p>
            {all ? (
              <>
                <ul className="tcards-all" aria-label="The cards you flipped">
                  {all.map((f, i) => (
                    <li key={i} className="tcards-all-card" style={{ animationDelay: `${i * 100}ms` }}>
                      <CardFace face={f.face} />
                      <span className={tagClass(f.tag)}>{tagText(f.tag)}</span>
                    </li>
                  ))}
                </ul>
                <p>{live}</p>
              </>
            ) : flipped ? (
              <div className="tcards-flip">
                <span className="tcards-turn">
                  <CardFace face={flipped.face} size={220} />
                </span>
                <span className={tagClass(flipped.tag)}>{tagText(flipped.tag)}</span>
              </div>
            ) : album.pack.length ? (
              <button type="button" className="tcards-fan" aria-label={`Flip card ${at + 1} of ${total}`} tabIndex={-1} onClick={flip}>
                {album.pack.slice(0, 3).map((_, i) => (
                  <span key={i} className="tcards-fan-card" style={{ '--i': i } as CSSProperties}>
                    <CardBack size={220} />
                  </span>
                ))}
              </button>
            ) : null}
            {!all && album.pack.length > 0 && <p>{flipped ? `Card ${at} of ${total}` : `Card ${at + 1} of ${total}`}</p>}
            <div className="tcards-stage-buttons">
              {!all && album.pack.length > 0 && (
                <button ref={flipBtn} type="button" className="btn primary" onClick={flipped ? next : flip}>
                  {flipped ? 'Next card' : 'Flip'}
                </button>
              )}
              {(all || !album.pack.length) && (
                <>
                  <p>All in your album.</p>
                  <button ref={flipBtn} type="button" className="btn primary" onClick={() => closeStage(true)}>
                    Done
                  </button>
                </>
              )}
              {!all && album.pack.length > (flipped ? 0 : 1) && (
                <button type="button" className="link-btn" onClick={flipAll}>
                  Flip them all
                </button>
              )}
              {!all && album.pack.length > 0 && (
                <button type="button" className="btn quiet" onClick={() => closeStage()}>
                  Close
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="tcards-top">
            {!look && album.pack.length > 0 && (
              <div className="tcards-pack">
                <span className="tcards-envelope" aria-hidden>
                  <span className="tcards-flap" />
                  <span className="tcards-envelope-dart">🎯</span>
                </span>
                <div>
                  <p>{`New pack · ${album.pack.length} ${album.pack.length === 1 ? 'card' : 'cards'}`}</p>
                  <button ref={openBtn} type="button" className="btn primary" onClick={openStage}>
                    Open the pack
                  </button>
                </div>
              </div>
            )}
            {!look && (
              <div className="tcards-pile">
                <span className="tcards-pile-stack" aria-hidden>
                  {Array.from({ length: Math.min(3, album.doubles) }, (_, i) => (
                    <span key={i} className="tcards-pile-card" style={{ '--i': i } as CSSProperties}>
                      <CardBack size={56} />
                    </span>
                  ))}
                </span>
                <div>
                  <p>{swap.pile}</p>
                  {swap.can ? (
                    <button
                      ref={swapBtn}
                      type="button"
                      className="btn primary"
                      onClick={() => {
                        setPick(missing[0]?.seed ?? null)
                        setSwapping(true)
                      }}
                    >
                      Swap 3 for a missing card
                    </button>
                  ) : (
                    swap.note && <p className="small-text muted">{swap.note}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="dash-card darts-wide" aria-labelledby="tcards-album-title">
        <h3 id="tcards-album-title" ref={albumRef} tabIndex={-1}>
          Top 32
        </h3>
        <div className="tcards-spreads">
          {pages.map((page, i) => (
            <div key={i} className="tcards-page">
              <h4 className="small-text">{`Page ${i + 1} · spots ${i * PER_PAGE + 1}–${Math.min(SPOTS, i * PER_PAGE + PER_PAGE)}`}</h4>
              <ul className="tcards-grid" aria-label={`Top 32, page ${i + 1}`}>
                {page.map((s) => (
                  <li key={s.seed}>
                    {s.card ? (
                      card(s.card, `Spot ${s.seed}: ${s.card.name}${s.card.country ? `, ${countryName(s.card.country)}` : ''}, ${s.card.swapped && !s.card.earned ? 'swapped in' : `earned ${timesText(s.card.earned)}`}`, `tcard-spot-${s.seed}`)
                    ) : (
                      <span className="tcard-empty">
                        <span className="visually-hidden">{`Spot ${s.seed}: ${s.name}, not collected yet`}</span>
                        <span className="tcard-empty-face" aria-hidden>
                          <span className="tcard-no">{`#${s.seed}`}</span>
                          <span className="tcard-flag">{s.country ? <Flag code={s.country} /> : null}</span>
                          <span className="tcard-empty-name">{s.name}</span>
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="visually-hidden">{`${filled} of ${SPOTS} spots filled`}</p>
      </section>

      <section className="dash-card darts-wide" aria-labelledby="tcards-extra-title">
        <h3 id="tcards-extra-title">Extra pages</h3>
        {!extraPages.length ? (
          <p className="small-text muted">Players outside the top 32 get their card here.</p>
        ) : (
          <div className="tcards-spreads">
            {extraPages.map((page, i) => (
              <div key={i} className="tcards-page">
                <h4 className="small-text">{`Extra page ${i + 1}`}</h4>
                <ul className="tcards-grid" aria-label={`Extra page ${i + 1}`}>
                  {page.map((o) => (
                    <li key={o.key}>{card(o, `${o.name}${o.country ? `, ${countryName(o.country)}` : ''}, earned ${timesText(o.earned)}`)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {swapping && (
        <Dialog
          id="tcards-swap-title"
          title="Pick a missing card"
          onClose={() => {
            setSwapping(false)
            requestAnimationFrame(() => swapBtn.current?.focus())
          }}
        >
          <fieldset className="tcards-swap-list">
            <legend className="visually-hidden">Missing top-32 spots</legend>
            {missing.map((s) => (
              <label key={s.seed} className="tcards-swap-option">
                <input type="radio" name="tcards-swap" checked={(pick ?? missing[0]?.seed) === s.seed} onChange={() => setPick(s.seed)} />
                <span>{`#${s.seed} ${s.name}${s.country ? ` · ${countryName(s.country)}` : ''}`}</span>
              </label>
            ))}
          </fieldset>
          <div className="tcards-stage-buttons">
            <button type="button" className="btn primary" onClick={doSwap}>
              {`Swap ${SWAP_COST} doubles for ${album.spots[(pick ?? missing[0]?.seed ?? 1) - 1]?.name ?? ''}`}
            </button>
            <button
              type="button"
              className="btn quiet"
              onClick={() => {
                setSwapping(false)
                requestAnimationFrame(() => swapBtn.current?.focus())
              }}
            >
              Cancel
            </button>
          </div>
        </Dialog>
      )}

      {details && (
        <Dialog
          id="tcards-details-title"
          title={details.o.name}
          onClose={() => {
            const el = details.el
            setDetails(null)
            requestAnimationFrame(() => el.focus())
          }}
        >
          <CardFace face={ownedFace(details.o)} size={220} />
          <p>{earnedLine(details.o)}</p>
          {details.o.wins.length > 0 && (
            <ul className="small-text">
              {details.o.wins.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              const el = details.el
              setDetails(null)
              requestAnimationFrame(() => el.focus())
            }}
          >
            Close
          </button>
        </Dialog>
      )}
    </div>
  )
}

/** The pack's count for the tab's badge: unopened cards of the current season. */
export function usePackCount(accountId: string | null, today: string, p: Predict): number {
  const store = useCards(accountId)
  return useMemo(() => {
    const season = seasonsOf(p, today)[0]
    return season ? albumOf(p, season, tcSeason(store.tc, season)).pack.length : 0
  }, [p, today, store.tc])
}

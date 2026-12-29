import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Episode, Podcast } from '#/lib/podcasts/store'
import {
  MAX_PODCASTS,
  MAX_PODCAST_NAME,
  countStep,
  episodeState,
  feedUrlOk,
  hasNew,
  heardCount,
  heardUpTo,
  kindOf,
  markHeard,
  markOpen,
  markSeen,
  markSkipped,
  newPodcastId,
  openCount,
  tapeColour,
  upNext,
} from '#/lib/podcasts/store'
import { changeOne, openPodcasts, usePodcastSheet } from '#/lib/podcasts/sheet'
import type { PodcastsChange as Change, SheetOpen } from '#/lib/podcasts/sheet'
import type { Earn } from '#/lib/podcasts/treehouse'
import { episodesOf, reloadFeed, useFeeds } from '#/lib/podcasts/useFeeds'
import type { FeedState } from '#/lib/podcasts/useFeeds'
import { podcastEpisodes, searchPodcasts } from '#/server/podcasts'
import type { PodcastHit } from '#/server/podcasts'


/** "3 Dec 2026" */
const dateOf = (d: number) => new Date(d * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** A podcast's picture, or a tape-coloured square with its first letter. */
export function PodcastArt({ podcast, feed, size = 44 }: { podcast: Podcast; feed?: FeedState; size?: number }) {
  const art = feed?.status === 'ok' ? feed.feed.art : undefined
  const [failed, setFailed] = useState(false)
  if (art && !failed) return <img className="podcast-art" src={art} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  return (
    <span className="podcast-art podcast-art-none" style={{ width: size, height: size, background: tapeColour(podcast.i) }} aria-hidden>
      {podcast.n.slice(0, 1).toUpperCase()}
    </span>
  )
}

/**
 * The podcast sheet (Hanna, 5 December 2026): her podcasts, adding one, and one podcast's Up next
 * and episodes. Opened from the cassette player on the shelf and the dashboard block.
 */
export function PodcastSheet({ podcasts, onChange }: { podcasts: Podcast[] | undefined; onChange: Change }) {
  const open = usePodcastSheet()
  const list = podcasts ?? []
  const feeds = useFeeds(list)
  const heading = useRef<HTMLHeadingElement>(null)
  const close = () => openPodcasts(null)
  const shown: SheetOpen = open && typeof open === 'object' && !list.some((p) => p.i === open.id) ? 'list' : open
  useEffect(() => {
    if (!shown) return
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown && (typeof shown === 'object' ? shown.id : shown)])
  if (!shown || typeof document === 'undefined') return null
  const one = typeof shown === 'object' ? list.find((p) => p.i === shown.id)! : null
  const title = one ? one.n : shown === 'add' ? 'Add a podcast' : 'Podcasts'
  return createPortal(
    <div className="quick-backdrop" data-look="walnut" onClick={close}>
      <section className="quick-sheet podcast-sheet" role="dialog" aria-modal="true" aria-labelledby="podcast-sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          {shown !== 'list' && (
            <button type="button" className="btn icon small" aria-label="Back to your podcasts" onClick={() => openPodcasts('list')}>
              ‹
            </button>
          )}
          <h2 id="podcast-sheet-title" ref={heading} tabIndex={-1}>
            {shown === 'list' && <span aria-hidden>📼 </span>}
            {title}
          </h2>
          <button type="button" className="btn icon small" aria-label="Close" onClick={close}>
            ×
          </button>
        </div>
        {shown === 'list' && <PodcastList list={list} feeds={feeds} />}
        {shown === 'add' && <AddPodcast count={list.length} onAdd={(p) => (onChange((l) => [...l, p].slice(0, MAX_PODCASTS)), openPodcasts({ id: p.i }))} />}
        {one && <OnePodcast key={one.i} podcast={one} feed={feeds.get(one.i)} onChange={(f, earn) => onChange((l) => changeOne(l, one.i, f), earn)} onRemove={() => (onChange((l) => l.filter((p) => p.i !== one.i)), openPodcasts('list'))} />}
      </section>
    </div>,
    document.body,
  )
}

function PodcastList({ list, feeds }: { list: Podcast[]; feeds: Map<string, FeedState> }) {
  return (
    <>
      {list.length === 0 && <p className="small-text">Add the podcasts you listen to. Each one gets a cassette tape next to the player on your shelf, and the app keeps your place.</p>}
      <ul className="podcast-list">
        {list.map((p) => {
          const eps = episodesOf(feeds, p)
          const next = upNext(p, eps)
          const fresh = hasNew(p, eps)
          return (
            <li key={p.i}>
              <button type="button" className="podcast-row" onClick={() => openPodcasts({ id: p.i })}>
                <PodcastArt podcast={p} feed={feeds.get(p.i)} />
                <span className="podcast-row-text">
                  <strong>
                    {p.n}
                    {fresh && <span className="podcast-new"> · new</span>}
                  </strong>
                  <span className="muted small-text">{rowLine(p, feeds.get(p.i), next)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {list.length < MAX_PODCASTS ? (
        <button type="button" className="btn" onClick={() => openPodcasts('add')}>
          + Add a podcast
        </button>
      ) : (
        <p className="muted small-text">The tape stack is full ({MAX_PODCASTS} podcasts). Remove one to add another.</p>
      )}
    </>
  )
}

function rowLine(p: Podcast, feed: FeedState | undefined, next: Episode | null) {
  if (kindOf(p) === 'counter') return `${p.c ?? 0} episode${p.c === 1 ? '' : 's'} heard · counted by hand`
  if (!feed || feed.status === 'loading') return 'Looking for episodes…'
  if (feed.status === 'failed') return 'Episodes can’t be read right now'
  return next ? `Up next: ${next.t}` : 'You’re up to date'
}

function AddPodcast({ count, onAdd }: { count: number; onAdd: (p: Podcast) => void }) {
  const [term, setTerm] = useState('')
  const [hits, setHits] = useState<PodcastHit[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const [linkNote, setLinkNote] = useState<string | null>(null)
  const [byHand, setByHand] = useState('')
  if (count >= MAX_PODCASTS) return <p className="small-text">The tape stack is full ({MAX_PODCASTS} podcasts). Remove one to add another.</p>
  const search = async () => {
    if (term.trim().length < 2) return
    setBusy(true)
    const found = await searchPodcasts({ data: { term } }).catch(() => [] as PodcastHit[])
    setHits(found)
    setBusy(false)
  }
  // a new podcast starts with its newest episode seen, so the light only shows what comes later
  const addFeed = async (base: Omit<Podcast, 'i'>) => {
    setBusy(true)
    const feed = await podcastEpisodes({ data: base.a ? { a: base.a } : { u: base.u } }).catch(() => null)
    setBusy(false)
    if (!feed && base.u) {
      setLinkNote('This link didn’t give a podcast feed. Check that you copied the whole private RSS link.')
      return
    }
    const newest = feed?.episodes[feed.episodes.length - 1]
    onAdd({ ...base, i: newPodcastId(), n: (base.u && feed?.name ? feed.name : base.n).slice(0, MAX_PODCAST_NAME) || 'Podcast', ...(newest && { v: newest.d }) })
  }
  return (
    <div className="podcast-add">
      <form
        className="podcast-search"
        onSubmit={(e) => {
          e.preventDefault()
          void search()
        }}
      >
        <label className="small-text" htmlFor="podcast-term">
          Search by name
        </label>
        <div className="podcast-search-row">
          <input id="podcast-term" className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Podcast name" autoComplete="off" />
          <button type="submit" className="btn" disabled={busy || term.trim().length < 2}>
            Search
          </button>
        </div>
      </form>
      {busy && <p className="muted small-text">Looking…</p>}
      {hits && !busy && hits.length === 0 && <p className="muted small-text">Nothing found. Try a shorter name, or add it below.</p>}
      {hits && hits.length > 0 && (
        <ul className="podcast-list">
          {hits.map((h) => (
            <li key={h.id}>
              <button type="button" className="podcast-row" disabled={busy} onClick={() => void addFeed({ n: h.name, a: h.id })}>
                {h.art ? <img className="podcast-art" src={h.art} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" /> : <span className="podcast-art podcast-art-none" aria-hidden />}
                <span className="podcast-row-text">
                  <strong>{h.name}</strong>
                  {h.by && <span className="muted small-text">{h.by}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <details className="podcast-more">
        <summary>Members-only podcast? Paste its private feed link</summary>
        <p className="muted small-text">Find the private RSS link in your membership (Patreon, Supercast…). It’s personal: it stays with your shelf. If it ever leaks, reset it there and paste the new one.</p>
        <form
          className="podcast-search-row"
          onSubmit={(e) => {
            e.preventDefault()
            setLinkNote(null)
            const u = link.trim()
            if (!feedUrlOk(u)) return setLinkNote('That doesn’t look like a private feed link (it starts with https://).')
            void addFeed({ n: 'Podcast', u })
          }}
        >
          <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" aria-label="Private feed link" autoComplete="off" />
          <button type="submit" className="btn" disabled={busy || !link.trim()}>
            Add
          </button>
        </form>
        {linkNote && <p className="small-text podcast-note">{linkNote}</p>}
      </details>

      <details className="podcast-more">
        <summary>Can’t find it (Spotify-only)? Count it by hand</summary>
        <p className="muted small-text">It gets a tape too, with a simple “+1 heard” counter instead of an episode list.</p>
        <form
          className="podcast-search-row"
          onSubmit={(e) => {
            e.preventDefault()
            const n = byHand.trim().slice(0, MAX_PODCAST_NAME)
            if (n) onAdd({ i: newPodcastId(), n })
          }}
        >
          <input className="input" value={byHand} onChange={(e) => setByHand(e.target.value)} placeholder="Podcast name" aria-label="Podcast name" maxLength={MAX_PODCAST_NAME} />
          <button type="submit" className="btn" disabled={!byHand.trim()}>
            Add
          </button>
        </form>
      </details>
    </div>
  )
}

const PAGE = 40

function OnePodcast({ podcast: p, feed, onChange, onRemove }: { podcast: Podcast; feed?: FeedState; onChange: (f: (p: Podcast) => Podcast, earn?: Earn) => void; onRemove: () => void }) {
  const eps = feed?.status === 'ok' ? feed.feed.episodes : []
  const [shown, setShown] = useState(PAGE)
  const [menu, setMenu] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  // looking at the list puts the player's light out for this podcast
  useEffect(() => {
    if (eps.length && hasNew(p, eps)) onChange((x) => markSeen(x, eps))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eps.length, eps[eps.length - 1]?.d])
  const next = upNext(p, eps)
  const newestFirst = [...eps].reverse()
  return (
    <div className="podcast-one">
      <div className="podcast-one-head">
        <PodcastArt podcast={p} feed={feed} size={64} />
        <p className="small-text">
          <strong>{heardCount(p, eps)}</strong> episode{heardCount(p, eps) === 1 ? '' : 's'} heard
          {kindOf(p) !== 'counter' && eps.length > 0 && <span className="muted"> · {openCount(p, eps)} to go</span>}
        </p>
      </div>

      {kindOf(p) === 'counter' ? (
        <div className="podcast-counter">
          <button type="button" className="btn" aria-label="One less" disabled={!p.c} onClick={() => onChange((x) => countStep(x, -1), { take: p.i })}>
            −1
          </button>
          <span className="podcast-count">{p.c ?? 0}</span>
          <button type="button" className="btn primary" onClick={() => onChange((x) => countStep(x, 1), { add: p.i })}>
            +1 heard
          </button>
        </div>
      ) : (
        <>
          {(!feed || feed.status === 'loading') && <p className="muted small-text">Looking for episodes…</p>}
          {feed?.status === 'failed' && (
            <p className="small-text podcast-note">
              The episodes can’t be read right now. Your ticks are safe.{' '}
              <button type="button" className="link-btn" onClick={() => reloadFeed(p)}>
                Try again
              </button>
            </p>
          )}
          {feed?.status === 'ok' && (
            <>
              <div className="podcast-upnext">
                <span className="muted small-text">Up next</span>
                {next ? (
                  <>
                    <strong>{next.t}</strong>
                    <span className="muted small-text">
                      {dateOf(next.d)}
                      {next.m ? ` · ${next.m} min` : ''}
                    </span>
                    <div className="podcast-upnext-actions">
                      <button type="button" className="btn primary" onClick={() => onChange((x) => markHeard(x, next, eps), { add: next.k, min: next.m })}>
                        ✓ Heard it
                      </button>
                      <button type="button" className="btn" onClick={() => onChange((x) => markSkipped(x, next, eps))}>
                        Skip
                      </button>
                    </div>
                  </>
                ) : (
                  <strong>You’re up to date 🎉</strong>
                )}
              </div>
              <div className="segmented podcast-order" role="group" aria-label="Up next order">
                <button type="button" className={p.o !== 1 ? 'active' : undefined} aria-pressed={p.o !== 1} onClick={() => onChange(({ o: _o, ...x }) => x)}>
                  In order
                </button>
                <button type="button" className={p.o === 1 ? 'active' : undefined} aria-pressed={p.o === 1} onClick={() => onChange((x) => ({ ...x, o: 1 }))}>
                  Newest first
                </button>
              </div>
              <ul className="podcast-episodes">
                {newestFirst.slice(0, shown).map((e) => {
                  const state = episodeState(p, e)
                  return (
                    <li key={e.k} className={`podcast-ep ${state}`}>
                      <button
                        type="button"
                        className="podcast-tick"
                        aria-pressed={state === 'heard'}
                        aria-label={state === 'new' ? `Mark ${e.t} as heard` : `Mark ${e.t} as not heard`}
                        onClick={() => onChange((x) => (state === 'new' ? markHeard(x, e, eps) : markOpen(x, e, eps)), state === 'new' ? { add: e.k, min: e.m } : state === 'heard' ? { take: e.k } : undefined)}
                      >
                        {state === 'heard' ? '✓' : state === 'skipped' ? '–' : ''}
                      </button>
                      <span className="podcast-ep-text">
                        <span>{e.t}</span>
                        <span className="muted small-text">
                          {dateOf(e.d)}
                          {e.m ? ` · ${e.m} min` : ''}
                          {state === 'skipped' ? ' · skipped' : ''}
                        </span>
                      </span>
                      <button type="button" className="link-btn podcast-ep-more" aria-expanded={menu === e.k} aria-label={`More for ${e.t}`} onClick={() => setMenu(menu === e.k ? null : e.k)}>
                        ⋯
                      </button>
                      {menu === e.k && (
                        <span className="podcast-ep-menu">
                          <button type="button" className="btn small" onClick={() => (onChange((x) => heardUpTo(x, e, eps)), setMenu(null))}>
                            I’ve heard everything up to this one
                          </button>
                          {state !== 'skipped' && (
                            <button type="button" className="btn small" onClick={() => (onChange((x) => markSkipped(x, e, eps)), setMenu(null))}>
                              Skip this one
                            </button>
                          )}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
              {eps.length > shown && (
                <button type="button" className="btn small" onClick={() => setShown((n) => n + PAGE * 2)}>
                  Show older episodes
                </button>
              )}
            </>
          )}
        </>
      )}

      <div className="podcast-remove">
        {removing ? (
          <>
            <p className="small-text">Remove {p.n}? Its tape leaves the shelf and your ticks for it are deleted. This can’t be undone.</p>
            <button type="button" className="btn danger" onClick={onRemove}>
              Remove
            </button>{' '}
            <button type="button" className="btn" onClick={() => setRemoving(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button type="button" className="link-btn muted" onClick={() => setRemoving(true)}>
            Remove this podcast
          </button>
        )}
      </div>
    </div>
  )
}

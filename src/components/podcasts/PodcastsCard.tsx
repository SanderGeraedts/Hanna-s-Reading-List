import type { Podcast } from '#/lib/podcasts/store'
import { countStep, hasNew, kindOf, markHeard, upNext } from '#/lib/podcasts/store'
import { changeOne, openPodcasts } from '#/lib/podcasts/sheet'
import type { PodcastsChange as Change } from '#/lib/podcasts/sheet'
import { episodesOf, useFeeds } from '#/lib/podcasts/useFeeds'
import { PodcastArt } from './PodcastSheet'


/**
 * The Podcasts block on the dashboard (Hanna, 5 December 2026): one line per podcast with its Up
 * next and a Heard it button, quick to use on her phone. Tap a line for the whole podcast.
 */
export function PodcastsCard({ podcasts, onChange }: { podcasts: Podcast[] | undefined; onChange: Change }) {
  const list = podcasts ?? []
  const feeds = useFeeds(list)
  return (
    <section className="dash-card podcasts-card" aria-labelledby="podcasts-title">
      <div className="dash-card-head">
        <h2 id="podcasts-title">
          <span aria-hidden>📼 </span>Podcasts
        </h2>
        <button type="button" className="link-btn small-text" onClick={() => openPodcasts(list.length ? 'list' : 'add')}>
          {list.length ? 'All' : 'Add one'}
        </button>
      </div>
      {list.length === 0 ? (
        <p className="muted small-text">Add the podcasts you listen to: the app keeps your place in each one, and they get cassette tapes on your shelf.</p>
      ) : (
        <ul className="podcast-dash">
          {list.map((p) => {
            const feed = feeds.get(p.i)
            const eps = episodesOf(feeds, p)
            const next = upNext(p, eps)
            const counter = kindOf(p) === 'counter'
            return (
              <li key={p.i}>
                <button type="button" className="podcast-dash-open" onClick={() => openPodcasts({ id: p.i })} aria-label={`Open ${p.n}`}>
                  <PodcastArt podcast={p} feed={feed} size={36} />
                </button>
                <span className="podcast-dash-text">
                  <strong>
                    {p.n}
                    {hasNew(p, eps) && <span className="podcast-new"> · new</span>}
                  </strong>
                  <span className="muted small-text">
                    {counter
                      ? `${p.c ?? 0} heard`
                      : feed?.status === 'failed'
                        ? 'Episodes can’t be read right now'
                        : feed?.status !== 'ok'
                          ? 'Looking…'
                          : next
                            ? next.t
                            : 'Up to date'}
                  </span>
                </span>
                {counter ? (
                  <button type="button" className="btn small" onClick={() => onChange((l) => changeOne(l, p.i, (x) => countStep(x, 1)), { add: p.i })}>
                    +1
                  </button>
                ) : (
                  next && (
                    <button type="button" className="btn small" aria-label={`Heard ${next.t}`} onClick={() => onChange((l) => changeOne(l, p.i, (x) => markHeard(x, next, eps)), { add: next.k, min: next.m })}>
                      ✓ Heard
                    </button>
                  )
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

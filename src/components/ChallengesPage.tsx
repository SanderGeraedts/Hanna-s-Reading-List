import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { challengeYears, fullCardsLine } from '#/lib/trophies'
import { challengeRings, completedChallenges } from '#/lib/challengeRings'
import { toCelebrate } from '#/lib/challengeCelebrate'
import { bingoSwaps, swapEvent } from '#/lib/bingoSwap'
import { bingoYear } from '#/lib/bingo'
import { GoalCard } from './DashboardExtras'
import { MoreGoalsCard } from './MoreGoals'
import { useYearGoal } from './useYearGoal'
import { BingoCard } from './DashboardMore'
import { AlphabetCard } from './AlphabetCard'
import { ChallengeCard } from './ChallengeCard'
import { ChallengeRings } from './ChallengeRings'
import { FeltDefs } from './FeltPatch'
import { confetti } from './Confetti'
import { ChallengeParty } from './ChallengeParty'
import { MinutesChallengeCard, SeriesChallengeCard } from './ReadyChallenges'
import { YearOfMonthsCard } from './MonthStamps'
import { ArrangeGrid } from './ArrangeGrid'
import { useArrangeBarHeight } from './useArrangeBarHeight'
import { useNarrow } from './common'
import { cleanTwoColumns, showIn } from '#/lib/twoColumns'
import type { TwoColumns } from '#/lib/twoColumns'
import { NewChallengeForm, OwnChallengeCard, useOwnChallenges } from './OwnChallenges'
import { DartsPackCard } from './darts/BoardGames'
import { useDartsFrom } from './darts/useDarts'
import { dartsCheckouts, pagesOn, usualOn } from '#/lib/darts/part2'
import { dartsPack } from '#/lib/darts/pack'
import { sleepReadIds } from '#/lib/sleepSeries'
import { MAX_CHALLENGES, PILE_CHALLENGE, isMonthly, showsIn } from '#/lib/ownChallenges'
import { challengesFullLine } from '#/lib/extras'
import { challengeFor, ownMonthPicks } from '#/lib/monthChallenge'
import { troubleLine } from '#/lib/trouble'
import { useCreatureChoices } from './useCreatureChoices'
import { TreatsBlock } from './TreatsBlock'
import { useAllGoals } from './useYearGoal'
import { SomedayMonthCard } from './SomedayMonthCard'
import { repick } from '#/lib/somedayMonth'

export type ChallengeSection = 'goal' | 'monthly' | 'bingo' | 'alphabet' | 'world' | 'season' | 'minutes' | 'series'

// the seasons are folded into the monthly themes and the world lives on the world map (Hanna, 29 Nov 2026)
const CHALLENGE_IDS: readonly ChallengeSection[] = ['goal', 'monthly', 'bingo', 'alphabet', 'minutes', 'series']
/** rings kept for the badges and the confetti, but no longer shown on this page */
const RINGS_OFF_PAGE: readonly string[] = ['world', 'season']
/**
 * a block on the page: one of the fixed challenges, one of her own ("own:<id>"), or Treat
 * yourself (T-0139), which is a block but not a challenge: no ring, no confetti
 */
type ChallengeId = ChallengeSection | `own:${string}` | 'treats' | 'someday'
const CHALLENGE_NAMES: Record<ChallengeSection, string> = {
  goal: 'Reading goal',
  monthly: 'Monthly challenge',
  bingo: 'Book bingo',
  alphabet: 'A–Z challenge',
  world: 'Around the world',
  season: 'Seasonal',
  minutes: 'Minutes a day',
  series: 'Read the series',
}
const DEFAULT_ORDER: TwoColumns<ChallengeId> = {
  columns: [
    ['goal', 'bingo', 'minutes', 'treats'],
    ['monthly', 'someday', 'alphabet', 'series'],
  ],
  hidden: [],
}

/** What this device has already celebrated with confetti (D-0064 §4). */
const celebratedKey = (accountId: string | null) => `hannas-reading-list:challenges-done:${accountId ?? 'local'}`

/** The Challenges page's arrangement, remembered on this device for this account. */
function useChallengeLayout(accountId: string | null) {
  const key = `hannas-reading-list:challenges-layout:${accountId ?? 'local'}`
  // kept as saved; cleaned against the challenges shown when it is used
  const [layout, setState] = useState<unknown>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null')
    } catch {
      return null
    }
  })
  const setLayout = (next: TwoColumns<ChallengeId>) => {
    setState(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  return [layout, setLayout] as const
}

interface Props {
  books: Book[]
  accountId: string | null
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void
  /** the challenge to scroll to, from "Open ›" on the dashboard */
  focus?: ChallengeSection
  /** how many books are on her wishlist, for Treat yourself (T-0139) */
  wishCount?: number
  /** switches the shelf to the Wishlist bookcase */
  onOpenWishlist?: () => void
  /** 📝 Plan on the title A–Z card: the A–Z plan page for that year (T-0248) */
  onOpenPlan?: (year: number) => void
}

/**
 * All challenges on one page, big and complete, with a year switch to look
 * back (the dashboard has a compact version of each, with "Open ›"). Earlier
 * years are shown, not changed.
 *
 * Since D-0064 the page opens with a ring per challenge, and the first visit
 * after one is finished drops a short burst of confetti.
 */
export function ChallengesPage({ books, accountId, onShowBook, onUpdate, focus, wishCount = 0, onOpenWishlist, onOpenPlan }: Props) {
  // next year too, so she can draft its challenges already (T-0130, D-0098)
  const years = useMemo(() => {
    const past = challengeYears(books)
    return [...past, past[past.length - 1] + 1]
  }, [books])
  const thisYear = years[years.length - 2]
  const [year, setYear] = useState(thisYear)
  const [editing, setEditing] = useState(false)
  /** which monthly own challenge's months are open for picking (T-0126) */
  const [editingOwn, setEditingOwn] = useState<string | null>(null)
  // the order of the challenges, which she arranges like the dashboard (per device)
  const [savedLayout, setLayout] = useChallengeLayout(accountId)
  // her challenges without the extras entry; the extras are Treat yourself's (T-0139, D-0107)
  const [own, setOwn, ownNotSent, extras, setExtras, extrasDeviceOnly, , updateExtras, extrasHeard] = useOwnChallenges(accountId)
  // never more than the server keeps: with treats, one place is theirs (T-0139)
  const fullLine = challengesFullLine(own.length, extras, MAX_CHALLENGES)
  const allGoals = useAllGoals(accountId)
  // her choices, for the bingo swaps (D-0067): the same log as the creatures and the garden
  const choices = useCreatureChoices(accountId)
  const swaps = useMemo(() => bingoSwaps(choices.log), [choices.log])
  // the new-challenge form: empty, or filled in by the Pile challenge button (T-0014)
  const [adding, setAdding] = useState<false | 'new' | 'pile'>(false)
  // the series picks live in the Read the series card, not as cards of their own (D-0065 §4)
  // an until-the-goal challenge shows in every year it runs (T-0131)
  const ownThisYear = useMemo(
    () => own.filter((c) => showsIn(c, year, books, Number(localDay().slice(0, 4))) && c.rule !== 'finishseries'),
    [own, year, books],
  )
  // Treat yourself: this year and next, not when looking back (T-0139)
  const known = useMemo<ChallengeId[]>(
    // the Someday book of the month (T-0198): a block like Treat yourself, without a ring
    () => [...CHALLENGE_IDS, 'someday' as const, ...ownThisYear.map((c) => `own:${c.id}` as const), ...(year >= thisYear ? (['treats'] as const) : [])],
    [ownThisYear, year, thisYear],
  )
  // a year looked back on has no Treat yourself: the defaults leave it out too
  const defaults = useMemo<TwoColumns<ChallengeId>>(
    () =>
      known.includes('treats')
        ? DEFAULT_ORDER
        : { columns: [DEFAULT_ORDER.columns[0].filter((id) => id !== 'treats'), DEFAULT_ORDER.columns[1]], hidden: [] },
    [known],
  )
  const layout = useMemo(() => cleanTwoColumns(savedLayout, known, defaults), [savedLayout, known, defaults])
  const nameOf = (id: ChallengeId) =>
    id === 'treats'
      ? 'Treat yourself'
      : id === 'someday'
        ? 'Someday book of the month'
        : id.startsWith('own:')
        ? (ownThisYear.find((c) => `own:${c.id}` === id)?.name ?? 'Challenge')
        : CHALLENGE_NAMES[id as ChallengeSection]
  const [arranging, setArranging] = useState(false)
  const arrangeBar = useArrangeBarHeight()
  const narrow = useNarrow()
  // the darts challenge pack (T-0151): from the kick-off day, no coins, not in the totals
  const darts = useDartsFrom({ accountId, signedIn: !!accountId, notSent: ownNotSent, extras, saveExtras: setExtras }, books)
  const pack = useMemo(() => {
    const k = darts.darts.k
    if (!k || k > darts.today || year < Number(k.slice(0, 4)) || year > Number(darts.today.slice(0, 4))) return null
    const sleep = sleepReadIds(books)
    return dartsPack({ books, sleep, year, from: k, upTo: darts.today, pagesOn: pagesOn(darts.byDay), usualOn: usualOn(darts.byDay), checkouts: dartsCheckouts(darts.game) })
  }, [books, year, darts.darts.k, darts.today, darts.byDay, darts.game])
  const goal = useYearGoal(accountId, year)
  const rings = useMemo(
    () => challengeRings({ books, year, goal, own, swaps }).filter((r) => !RINGS_OFF_PAGE.includes(r.id)),
    [books, year, goal, own, swaps],
  )
  const fullCards = useMemo(() => fullCardsLine(books, year, undefined, swaps), [books, year, swaps])
  // the card being played, so a swap is saved under the right card number (D-0067 §2)
  const cardNow = useMemo(() => bingoYear(books, year, undefined, swaps).card, [books, year, swaps])
  const at = years.indexOf(year)
  // every monthly challenge of the year, for the "also in" note when one book is in two (T-0126)
  const monthlySources = useMemo(
    () => [
      { key: 'monthly', name: 'Monthly challenge', picksOf: (y: number) => challengeFor(books, y) },
      ...ownThisYear.filter(isMonthly).map((c) => ({ key: c.id, name: c.name, picksOf: ownMonthPicks(c, books) })),
    ],
    [books, ownThisYear],
  )
  const othersThan = (key: string) => monthlySources.filter((m) => m.key !== key)

  // "Open ›" on the dashboard: scroll to that challenge
  useEffect(() => {
    if (focus) document.getElementById(`challenge-${focus}`)?.scrollIntoView({ block: 'start' })
  }, [focus])

  /**
   * One short burst for a challenge finished since this device last looked
   * (D-0064 §4). The first run on a device records everything and fires
   * nothing; storage blocked means no confetti rather than one every visit.
   */
  const key = celebratedKey(accountId)
  const complete = useMemo(
    () => completedChallenges({ books, own, swaps, goals: goal === null ? {} : { [year]: goal } }),
    [books, own, swaps, goal, year],
  )
  useEffect(() => {
    let seen: string[] | null = null
    try {
      const raw = localStorage.getItem(key)
      seen = raw ? (JSON.parse(raw) as string[]) : null
    } catch {
      return
    }
    const { burst, remember } = toCelebrate(complete, Array.isArray(seen) ? seen : null)
    try {
      localStorage.setItem(key, JSON.stringify(remember))
    } catch {
      /* storage blocked: no confetti, rather than the same burst every visit */
      return
    }
    // straight away, not on a timer: the page re-renders as her choices and goals
    // arrive, and a timer would be cleared by the next run before it ever fired
    if (burst) confetti()
  }, [complete, key])

  /** A Hidden chip was restored (Enter): focus moves to the next chip or to the block's handle (T-0044, F7). */
  const pageRef = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<{ nextId: ChallengeId | null; blockId: ChallengeId } | null>(null)
  useEffect(() => {
    const r = restoreFocus.current
    if (!r) return
    restoreFocus.current = null
    const q = (sel: string) => pageRef.current?.querySelector<HTMLElement>(sel) ?? null
    const chip = r.nextId ? q(`.hidden-blocks [data-hidden="${CSS.escape(r.nextId)}"]`) : null
    if (chip) return chip.focus()
    q(`.dashboard-grid [data-block="${CSS.escape(r.blockId)}"] .block-handle`)?.focus()
  }, [layout])

  return (
    // the same scrolling layer over the shelf as the dashboard
    <div className="dashboard" ref={pageRef}>
    <div className="challenges-page">
      <header className="challenges-head">
        <h1>Challenges</h1>
        <div className="period-pick" role="group" aria-label="Year">
          <button
            className="btn icon small"
            aria-label="Previous year"
            disabled={at <= 0}
            onClick={() => setYear(years[at - 1])}
          >
            ‹
          </button>
          <strong className="challenges-year">{year}</strong>
          <button
            className="btn icon small"
            aria-label="Next year"
            disabled={at >= years.length - 1}
            onClick={() => setYear(years[at + 1])}
          >
            ›
          </button>
        </div>
      </header>

      {/* the felt filters for the yarn rings and the month stamps, once on the page (T-0230) */}
      <FeltDefs />
      <ChallengeRings rings={rings} year={year} defs={false} />
      {rings.length === 0 && <p className="muted small-text">No challenges in {year} yet.</p>}
      {fullCards && <p className="small-text bingo-full">{fullCards} 🎉</p>}
      {/* a full bingo card or a finished alphabet: a party (29 Nov 2026) */}
      <ChallengeParty books={books} accountId={accountId} swaps={swaps} />

      <div className={`dashboard-bar${arranging ? ' arranging' : ''}`} ref={arrangeBar}>
        {arranging ? (
          <>
            <div className="dashboard-bar-actions">
              <button className="btn small" onClick={() => setLayout(DEFAULT_ORDER)}>
                Reset
              </button>
              <button className="btn small primary" onClick={() => setArranging(false)}>
                Done
              </button>
            </div>
            {layout.hidden.length > 0 && (
              <div className="hidden-blocks">
                <span className="muted small-text">Hidden:</span>
                {layout.hidden.map((id, i) => (
                  <button
                    key={id}
                    data-hidden={id}
                    className="btn small"
                    onClick={() => {
                      restoreFocus.current = { nextId: layout.hidden[i + 1] ?? null, blockId: id }
                      setLayout(showIn(layout, id))
                    }}
                  >
                    + {nameOf(id)}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="dashboard-bar-actions">
            {year >= thisYear && (
              <>
                <button className="btn small tall" onClick={() => setAdding('new')} disabled={!!adding}>
                  ＋ New challenge
                </button>
                <button className="btn small tall" onClick={() => setAdding('pile')} disabled={!!adding}>
                  <span aria-hidden>📚</span> Pile challenge
                </button>
              </>
            )}
            <button className="btn small tall" onClick={() => setArranging(true)}>
              <span aria-hidden>⠿</span> Arrange
            </button>
          </div>
        )}
      </div>
      {adding && (
        <NewChallengeForm
          key={adding}
          books={books}
          year={year}
          preset={adding === 'pile' ? PILE_CHALLENGE : undefined}
          full={fullLine}
          onSave={(c) => {
            if (fullLine) return
            setOwn([...own, c])
            setAdding(false)
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      {ownNotSent && (
        <p className="muted small-text" role="status">
          {troubleLine('challenge-not-sent').what} {troubleLine('challenge-not-sent').safe}{' '}
          {troubleLine('challenge-not-sent').fix}
        </p>
      )}
      <ArrangeGrid
        layout={layout}
        onLayout={setLayout}
        arranging={arranging}
        narrow={narrow}
        label={nameOf}
        anchor={(id) => `challenge-${id}`}
        render={(id) =>
          id === 'treats' ? (
            <TreatsBlock
              books={books}
              challenges={own}
              extras={extras}
              onExtras={setExtras}
              goals={allGoals}
              thisYear={thisYear}
              wishCount={wishCount}
              onOpenWishlist={onOpenWishlist}
              deviceOnly={extrasDeviceOnly}
            />
          ) : id === 'someday' ? (
            <SomedayMonthCard
              key={`someday-${year}`}
              books={books}
              sd={extras.sdMonth}
              year={year}
              onShowBook={onShowBook}
              {...(extrasHeard && {
                onRepick: () =>
                  updateExtras((now) => {
                    const next = repick(now.sdMonth, books)
                    return next ? { ...now, sdMonth: next } : now
                  }),
              })}
            />
          ) : id.startsWith('own:') ? (
            (() => {
              const c = ownThisYear.find((x) => `own:${x.id}` === id)
              return c && isMonthly(c) ? (
                // a book a month: the same card as the Monthly challenge (T-0126, D-0094)
                <ChallengeCard
                  books={books}
                  onShowBook={onShowBook}
                  onUpdate={onUpdate}
                  editing={editingOwn === c.id}
                  onEditing={(open) => setEditingOwn(open ? c.id : null)}
                  own={c}
                  onOwnChange={(next) => setOwn(own.map((x) => (x.id === c.id ? next : x)))}
                  onOwnDelete={() => {
                    setEditingOwn(null)
                    setOwn(own.filter((x) => x.id !== c.id))
                  }}
                  others={othersThan(c.id)}
                />
              ) : c ? (
                <OwnChallengeCard
                  challenge={c}
                  year={year}
                  books={books}
                  onShowBook={onShowBook}
                  editable={year >= thisYear}
                  onChange={(next) => setOwn(own.map((x) => (x.id === c.id ? next : x)))}
                  onDelete={() => setOwn(own.filter((x) => x.id !== c.id))}
                />
              ) : null
            })()
          ) : id === 'goal' ? (
            <>
              <GoalCard key={`goal-${year}`} books={books} accountId={accountId} year={year} />
              {/* more goals (1 Dec 2026): monthly, pages for the year, a smaller pile */}
              <MoreGoalsCard
                key={`moregoals-${year}`}
                books={books}
                goals={extras.goals}
                year={year}
                {...(year >= thisYear && {
                  onSave: (goals) => {
                    const next = { ...extras }
                    if (goals) next.goals = goals
                    else delete next.goals
                    setExtras(next)
                  },
                })}
              />
            </>
          ) : id === 'monthly' ? (
            <>
            {/* the month's theme and its stamps (Hanna, 29 Nov 2026) */}
            <YearOfMonthsCard key={`months-${year}`} books={books} own={ownThisYear} year={year} />
            <ChallengeCard
              key={`monthly-${year}`}
              books={books}
              onShowBook={onShowBook}
              onUpdate={onUpdate}
              editing={editing}
              onEditing={setEditing}
              year={year}
              others={othersThan('monthly')}
            />
            </>
          ) : id === 'bingo' ? (
            <BingoCard
              key={`bingo-${year}`}
              books={books}
              onUpdate={onUpdate}
              year={year}
              onShowBook={onShowBook}
              swaps={swaps}
              onSwap={(slot, square) => choices.record(swapEvent(year, cardNow, slot, square))}
            />
          ) : id === 'minutes' ? (
            <MinutesChallengeCard key={`minutes-${year}`} books={books} year={year} />
          ) : id === 'series' ? (
            <SeriesChallengeCard
              key={`series-${year}`}
              books={books}
              year={year}
              own={own}
              editable={year >= thisYear}
              full={fullLine}
              onAdd={(c) => !fullLine && setOwn([...own, c])}
              onRemove={(cid) => setOwn(own.filter((x) => x.id !== cid))}
              onShowBook={onShowBook}
            />
          ) : (
            <AlphabetCard key={`alphabet-${year}`} books={books} onShowBook={onShowBook} onUpdate={onUpdate} year={year} onPlan={onOpenPlan} />
          )
        }
      />
      {pack && <DartsPackCard pack={pack} />}
    </div>
    </div>
  )
}

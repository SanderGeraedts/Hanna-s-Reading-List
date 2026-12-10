import { useId, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { BRANCHES, branchOf, pickBranch, pickWords, treeFinishes, treeYears, yearTree } from '#/lib/tree/choiceTree'
import { PICKS_PER_YEAR, STEPS } from '#/lib/tree/store'
import type { BranchLetter, Tree } from '#/lib/tree/store'
import { FeltFilter } from '../VillagerArt'
import { ChoiceOffer, pickedLine } from './ChoiceOffer'
import { TreeArt } from './TreeArt'

interface Props {
  books: Book[]
  /** her Choice tree picks (the `tree` extras key) */
  tree: Tree | undefined
  /** one change to it, made on it as it is at that moment */
  onChange?: (change: (now: Tree | undefined) => Tree | undefined) => void
  /** her saved extras have been read this visit: a pick may save */
  canSave?: boolean
  onShowBook?: (id: string) => void
  today?: string
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const shortDay = (day: string) => DAY.format(new Date(`${day}T12:00:00Z`))

/**
 * The 🌳 Choice tree page (Hanna, 10 December 2026, T-0190): the year's tree with every pick she
 * made, the choices still waiting (a finish card she skipped keeps its choice here), the crowns
 * and, once all four branches are done, the tree in bloom. A new tree each 1 January; earlier
 * years stay to look at. Saved in the `tree` extras key, only her picks.
 */
export function ChoiceTreePage({ books, tree, onChange, canSave = true, onShowBook, today = localDay() }: Props) {
  const felt = `tree-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const finishes = useMemo(() => treeFinishes(books, today), [books, today])
  const years = useMemo(() => treeYears(tree, books, today, finishes), [tree, books, today, finishes])
  const [chosen, setChosen] = useState<number | null>(null)
  const year = chosen !== null && years.includes(chosen) ? chosen : years[0]
  const t = useMemo(() => yearTree(tree, books, year, today, finishes), [tree, books, year, today, finishes])
  const other = years.map((y) => (y === year ? null : yearTree(tree, books, y, today, finishes))).find((x) => x && x.waiting > 0)
  const [said, setSaid] = useState<string | null>(null)
  const active = !!onChange && canSave

  const pick = (y: number, branch: BranchLetter) => {
    if (!active) return
    const step = yearTree(tree, books, y, today, finishes).steps[branch] + 1
    onChange!((now) => pickBranch(now, books, y, branch, today))
    setSaid(pickedLine(branch, step))
  }

  const thisYear = Number(today.slice(0, 4))
  return (
    <div className="dashboard">
      <div className="tree-page">
        <svg className="tree-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <FeltFilter id={felt} />
          </defs>
        </svg>
        <header className="challenges-head">
          <h1>🌳 Choice tree</h1>
        </header>
        <p className="muted small-text tree-sum">
          Every book you finish (not a sleep read) lets you pick one of two bonuses. Each pick grows a branch; five steps give it a crown, and
          with four crowns your tree blooms. A new tree grows every 1 January.
        </p>

        {years.length > 1 && (
          <div className="chips tree-years" role="group" aria-label="Year">
            {years.map((y) => (
              <button key={y} type="button" className="format-chip" aria-pressed={y === year} onClick={() => setChosen(y)}>
                {y}
              </button>
            ))}
          </div>
        )}

        <section className="tree-card" aria-labelledby="tree-year-title">
          <h2 id="tree-year-title" className="tree-title">
            {year === thisYear ? `Your ${year} tree` : `${year}`}
          </h2>
          <TreeArt tree={t} felt={felt} />
          <p className="tree-line small-text">
            {t.bloomed
              ? `🌸 In full bloom! Every branch has its crown.${year === thisYear ? ' A new tree starts on 1 January.' : ''}`
              : `${t.picks.length} of ${PICKS_PER_YEAR} steps picked${t.crowns.length ? ` · ${t.crowns.length} ${t.crowns.length === 1 ? 'crown' : 'crowns'}` : ''}`}
          </p>
          {t.waiting > 0 && <ChoiceOffer tree={t} onPick={pick} canSave={active} heading />}
          {said && (
            <p className="tree-said small-text" role="status">
              {said}
            </p>
          )}
          {!active && onChange && <p className="muted small-text">Loading your Choice tree…</p>}
          {other && (
            <p className="small-text tree-other">
              Your {other.year} tree still has {other.waiting === 1 ? 'a choice' : `${other.waiting} choices`} waiting.{' '}
              <button type="button" className="link-btn" onClick={() => setChosen(other.year)}>
                Show {other.year}
              </button>
            </p>
          )}
          {t.waiting === 0 && !t.bloomed && year === thisYear && <p className="muted small-text">Finish a book and your next choice is waiting here and on its finish card.</p>}
        </section>

        <section className="tree-card" aria-labelledby="tree-branches-title">
          <h2 id="tree-branches-title" className="tree-title">
            Branches
          </h2>
          <ul className="tree-branches">
            {BRANCHES.map((b) => {
              const n = t.steps[b.letter]
              return (
                <li key={b.letter} className={`tree-branch-row${n >= STEPS ? ' crowned' : ''}`} style={{ '--tree-branch': b.colour } as CSSProperties}>
                  <span className="tree-branch-emoji" aria-hidden="true">
                    {n >= STEPS ? '👑' : b.emoji}
                  </span>
                  <span>
                    <strong>{b.name}</strong>{' '}
                    <span className="small-text muted">
                      {n} of {STEPS}
                      {n >= STEPS ? ` · ${b.crown}` : ` · next: ${b.steps[n].name.toLowerCase()} (${b.steps[n].gives})`}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        {t.picks.length > 0 && (
          <section className="tree-card" aria-labelledby="tree-picks-title">
            <h2 id="tree-picks-title" className="tree-title">
              Your picks
            </h2>
            <ol className="tree-picks">
              {t.picks.map((p) => (
                <li key={p.index}>
                  <span aria-hidden="true">{branchOf(p.branch).steps[p.step - 1].emoji}</span> {pickWords(p.branch, p.step)}
                  {p.finish && (
                    <span className="small-text muted">
                      {' '}
                      · for{' '}
                      <button type="button" className="link-btn" onClick={() => onShowBook?.(p.finish!.book.id)} disabled={!onShowBook}>
                        {p.finish.book.title}
                      </button>
                      , {shortDay(p.finish.day)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  )
}

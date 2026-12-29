import { useState } from 'react'
import type { Book } from '#/lib/library'
import type { Tint } from '#/lib/paperLook'
import type { BranchLetter, Tree } from '#/lib/tree/store'
import { STEPS } from '#/lib/tree/store'
import { branchOf, treeForBook } from '#/lib/tree/choiceTree'
import type { YearTree } from '#/lib/tree/choiceTree'

interface Props {
  /** the year tree with a choice waiting */
  tree: YearTree
  /** her pick: the branch, for this tree's year */
  onPick?: (year: number, branch: BranchLetter) => void
  /** her saved extras have been read this visit: a pick may save */
  canSave?: boolean
  /** a heading of its own (on the Choice tree page) instead of the finish card's small label */
  heading?: boolean
}

/** The pastel of each branch, near its felt colour on the tree. */
export const BRANCH_TINT: Record<BranchLetter, Tint> = { p: 'lilac', c: 'butter', v: 'pink', g: 'mint' }

/**
 * "Choose your bonus" (T-0190): the two branches offered for her next waiting choice, each its
 * next step in a card washed in its pastel. One tap picks it; the next finish brings a new pair. Skipping
 * simply leaves the choice waiting on the 🌳 Choice tree page.
 */
export function ChoiceOffer({ tree, onPick, canSave = true, heading = false }: Props) {
  if (tree.waiting <= 0 || tree.offer.length === 0) return null
  const active = !!onPick && canSave
  const label = tree.waiting > 1 ? `Choose your bonus · ${tree.waiting} waiting` : 'Choose your bonus'
  return (
    <div className="tree-offer" data-tree-year={tree.year}>
      {heading ? <h3 className="tree-offer-title">{label}</h3> : <span className="finish-part-label small-text">🌳 {label}</span>}
      <div className="tree-offer-options">
        {tree.offer.map((letter) => {
          const b = branchOf(letter)
          const step = tree.steps[letter] + 1
          const s = b.steps[step - 1]
          return (
            <button
              key={letter}
              type="button"
              className="tree-option"
              data-tint={BRANCH_TINT[letter]}
              disabled={!active}
              aria-label={`${b.name}, step ${step} of ${STEPS}: ${s.name}, ${s.gives}`}
              onClick={() => active && onPick!(tree.year, letter)}
            >
              <span className="tree-option-emoji" aria-hidden="true">
                {s.emoji}
              </span>
              <span className="tree-option-words">
                <strong>{s.name}</strong>
                <span className="small-text">
                  {b.name} · step {step} of {STEPS}
                  {step === STEPS ? ' · 👑 crown' : ''}
                </span>
                <span className="small-text muted">{s.gives}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** What she was told after a pick: "You picked a lantern (a lantern by the stone)." */
export function pickedLine(branch: BranchLetter, step: number): string {
  const b = branchOf(branch)
  const s = b.steps[step - 1]
  return `You picked ${s.name.toLowerCase()} (${s.gives}).${step === STEPS ? ` The ${b.name.toLowerCase()} branch has its crown! 👑` : ' It is on your Choice tree.'}`
}

/**
 * The finish card's "Choose your bonus" (T-0190): the offer while this book's choice waits, and
 * after her pick a short line about it until the card goes.
 */
export function FinishBonus({
  tree,
  books,
  book,
  today,
  canSave,
  onPick,
}: {
  tree: Tree | undefined
  books: readonly Book[]
  book: Book
  today: string
  canSave?: boolean
  onPick: (year: number, branch: BranchLetter) => void
}) {
  const [said, setSaid] = useState<string | null>(null)
  if (said)
    return (
      <p className="tree-offer tree-offer-done small-text" role="status">
        🌳 {said}
      </p>
    )
  const t = treeForBook(tree, books, book.id, today)
  if (!t) return null
  return (
    <ChoiceOffer
      tree={t}
      canSave={canSave}
      onPick={(year, branch) => {
        onPick(year, branch)
        setSaid(pickedLine(branch, t.steps[branch] + 1))
      }}
    />
  )
}

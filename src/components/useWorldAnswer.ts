import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import type { Book } from '#/lib/library'
import type { Tree } from '#/lib/tree/store'
import { NO_MARK, answersToday, markSeen, readMark, subscribeMark, writeMark } from '#/lib/worldAnswersMark'
import type { Answer, AnswerWorld, Found } from '#/lib/worldAnswers'

/** What her worlds have to show (T-0295, D-0175): the pages read it here, the tabs get `waiting`. */
export interface WorldAnswer {
  answer: Answer | null
  /** the world where something waits that she hasn't seen: the gold dot */
  waiting: AnswerWorld | null
  /** she looked at it */
  seen: () => void
}
const NOTHING: WorldAnswer = { answer: null, waiting: null, seen: () => {} }
export const WorldAnswerContext = createContext<WorldAnswer>(NOTHING)

/** This world's scene, or null. */
export function useAnswerHere(world: AnswerWorld) {
  const { answer, seen } = useContext(WorldAnswerContext)
  return answer?.world === world ? { answer, seen } : null
}

/** Dev server only: `?surprise=all` lets every fitting book bring one, until `?surprise=off`. */
const TRY_KEY = 'hrl-dev-surprise'
function tryAll(): boolean {
  if (!import.meta.env.DEV || import.meta.env.MODE === 'test') return false
  try {
    const asked = new URLSearchParams(window.location.search).get('surprise')
    if (asked === 'all') sessionStorage.setItem(TRY_KEY, 'all')
    if (asked === 'off') sessionStorage.removeItem(TRY_KEY)
    return sessionStorage.getItem(TRY_KEY) === 'all'
  } catch {
    return false
  }
}

type Lib = typeof import('#/lib/worldAnswers')
let lib: Lib | null = null
/** The shops, the animals and the words come after the page: the first load has nothing of them. */
export const loadAnswers = () => import('#/lib/worldAnswers').then((m) => (lib = m))

/** Works it out once her books are in; `view` is the page she is on. */
export function useWorldAnswer({ books, tree, ready, accountId, view }: { books: readonly Book[]; tree?: Tree; ready: boolean; accountId: string | null; view: string }): WorldAnswer {
  const [today, setToday] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  useEffect(() => {
    setAll(tryAll())
    const read = () => setToday(answersToday())
    read()
    const timer = window.setInterval(read, 60_000)
    return () => clearInterval(timer)
  }, [])
  const [answers, setAnswers] = useState(lib)
  useEffect(() => {
    if (!ready || answers) return
    let on = true
    // offline without it: her worlds are as always
    loadAnswers().then((m) => on && setAnswers(m), () => {})
    return () => void (on = false)
  }, [ready, answers])
  const mark = useSyncExternalStore(
    subscribeMark,
    () => readMark(accountId),
    () => NO_MARK,
  )
  const on = ready && today !== null ? answers : null
  const found = useMemo(() => (on ? on.worldAnswer({ books, tree, today: today!, mark, all }) : null), [on, books, tree, today, mark, all])

  // the one that waits stays the one, whatever she finishes or fills in meanwhile
  const wait = found?.waiting ? found.answer.key : null
  useEffect(() => {
    if (wait && mark.wait !== wait) writeMark(accountId, { ...readMark(accountId), wait })
  }, [wait, mark, accountId])

  // past midnight what she is looking at stays until she leaves the page
  const [stay, setStay] = useState<{ view: string; key: string; day: string } | null>(null)
  if (stay && stay.view !== view) setStay(null)
  const kept = useMemo<Found | null>(
    () => (on && stay && (stay.day < today! || all) && mark.seen.at(-1) === stay.key ? on.worldAnswer({ books, tree, today: stay.day, mark, all, stay: true }) : null),
    [on, stay, today, books, tree, mark, all],
  )
  const shown = kept ?? found
  const now = useRef({ shown, today, view })
  now.current = { shown, today, view }
  const seen = useCallback(() => {
    const { shown, today, view } = now.current
    if (!shown?.waiting || !today) return
    const { key } = shown.answer
    if (readMark(accountId).seen.at(-1) === key) return
    setStay({ view, key, day: today })
    writeMark(accountId, markSeen(readMark(accountId), key, today))
  }, [accountId])
  const answer = shown?.answer ?? null
  // the same object while it says the same, so the pages don't draw anew with every edit of a book
  const text = JSON.stringify(answer)
  return useMemo(() => {
    const a = JSON.parse(text) as Answer | null
    return { answer: a, waiting: shown?.waiting && a ? a.world : null, seen }
  }, [text, shown?.waiting, seen])
}

/** How long it has to be in sight. */
const LOOKED = 1000
const STEP = 250

/**
 * Calls `seen` once the scene has really been on her screen for a second: in the window, nothing over
 * it (the header, a window, the phone's bar), and the page not hidden.
 */
export function useSeen(ref: RefObject<HTMLElement | null>, key: string | undefined, seen: () => void) {
  const tell = useRef(seen)
  tell.current = seen
  useEffect(() => {
    if (!key) return
    let looked = 0
    const timer = window.setInterval(() => {
      looked = ref.current && inSight(ref.current) ? looked + STEP : 0
      if (looked < LOOKED) return
      window.clearInterval(timer)
      tell.current()
    }, STEP)
    return () => window.clearInterval(timer)
  }, [ref, key])
}

function inSight(el: HTMLElement): boolean {
  if (document.hidden) return false
  const r = el.getBoundingClientRect()
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
  if (r.width === 0 || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false
  const top = document.elementFromPoint?.(x, y)
  if (top === undefined) return true
  // a fish may swim over it; a window or the header may not lie over it
  return !!top && !!el.closest('[data-answers]')?.contains(top)
}

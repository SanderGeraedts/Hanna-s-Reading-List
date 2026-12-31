import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChallengeFits } from './ChallengeFits'
import { useAsk } from './Dialog'
import { ownFits, ownNone } from '#/lib/challengeFits'
import type { Book } from '#/lib/library'
import { localDay as localDayNow } from '#/lib/library'
import { booksForChallenge, readSleepCounts, writeSleepCounts } from '#/lib/sleepCounts'
import {
  RULE_LABELS,
  RULES,
  UNITS,
  UNIT_LABELS,
  andRules,
  canCombine,
  challengeBooks,
  challengeDone,
  MAX_CHALLENGES,
  cleanChallenges,
  doneParts,
  maxTarget,
  needsValue,
  newChallengeId,
  ruleOptions,
  ruleText,
  unitOf,
  challengeStart,
  CHALLENGE_IDEAS,
  IDEA_GROUPS,
  MONTHS,
  ideaPreset,
  inYear,
  BADGE_COLOURS,
  BADGE_PICTURES,
  DEFAULT_BADGE,
  badgeColourHex,
} from '#/lib/ownChallenges'
import type { GoalUnit, OwnChallenge, RuleKind } from '#/lib/ownChallenges'
import { cleanExtras, extrasEmpty, extrasFrom, extrasOf, extrasOnDeviceOnly, listToSave, withoutExtras } from '#/lib/extras'
import type { Extras } from '#/lib/extras'
import { addKeptDays, keptToSaveBack, mergeKeptDays } from '#/lib/keptDays'
import { dogToSaveBack, mergeDog } from '#/lib/dog/store'
import { cleanPending, practiceChange, practiceToSaveBack } from '#/lib/practice'
import { checkoutToSaveBack, mergeCheckout } from '#/lib/darts/checkoutStore'
import { mergeSint, sintToSaveBack } from '#/lib/sintStore'
import { concertsToSaveBack, mergeConcerts } from '#/lib/concerts'
import { arrangementToSaveBack, mergeArrangement } from '#/lib/arrangeStore'
import { mergeRepaired, repairedToSaveBack } from '#/lib/repair'
import { gardenToSaveBack, mergeGarden } from '#/lib/walledGarden'
import { mergePack, packToSaveBack } from '#/lib/packing'
import { bindToSaveBack, mergeBind } from '#/lib/bookbinding'
import { mergeGamesExtras } from '#/lib/games'
import { mergePost, postToSaveBack } from '#/lib/bookPost/store'
import { mergeVeg, vegToSaveBack } from '#/lib/veg/store'
import { mergeTree, treeToSaveBack } from '#/lib/tree/store'
import { mergeSdMonth, sdMonthToSaveBack } from '#/lib/somedayMonth/store'
import type { PendingPractice } from '#/lib/practice'
import { cleanPendingSeat, seatIn, seatToSaveBack } from '#/lib/music/seat'
import type { PendingSeat } from '#/lib/music/seat'
import { mergeSlow, slowToSaveBack } from '#/lib/slowBooksStore'
import { loadChallenges, saveChallenges } from '#/server/shelf'

const localKey = (accountId: string | null) => `hannas-reading-list:own-challenges:${accountId ?? 'local'}`

function readLocal(key: string): OwnChallenge[] {
  try {
    return cleanChallenges(JSON.parse(localStorage.getItem(key) ?? '[]'))
  } catch {
    return []
  }
}

/**
 * Another view of the same page saved her challenges or extras (T-0152 review): every other view
 * that holds them reads them again, so the room sees darts days the dashboard just saved.
 */
const CHANGED = 'hannas-reading-list:own-challenges-changed'
const announce = (key: string, from: object) => {
  try {
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: { key, from } }))
  } catch {
    /* no window (server render): nothing else to tell */
  }
}

function writeLocal(key: string, list: OwnChallenge[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

const synced = (key: string) => {
  try {
    return localStorage.getItem(`${key}:synced`) === '1'
  } catch {
    return false
  }
}
const markSynced = (key: string) => {
  try {
    localStorage.setItem(`${key}:synced`, '1')
  } catch {
    /* storage blocked */
  }
}

/**
 * Whether her account's saved list is in this view (T-0274): `waiting` while it is being read, `yes`
 * when it is (or this device has a copy, or there is no account), `no` when it couldn't be read and
 * this device never had it, so a save from here could wipe what she has.
 */
export type AccountData = 'waiting' | 'yes' | 'no'

/**
 * Her own challenges: the server's list wins (so every device shows the same);
 * a list only this browser knows is sent up. Offline, the copy here will do.
 */
export function useOwnChallenges(accountId: string | null) {
  const key = localKey(accountId)
  const [list, setList] = useState<OwnChallenge[]>(() => readLocal(key))
  /** her treats as kept on this device, for when 50 challenges leave no room for them (T-0139) */
  const [device, setDevice] = useState<Extras>(() => readDevice(key))
  /** her challenge is kept here but hasn't reached the server at Sander's home (D-0088) */
  const [notSent, setNotSent] = useState(false)
  const [me] = useState(() => ({}))
  /** the server's list has been read this visit (or there is no account): safe for a save nobody tapped */
  const [heard, setHeard] = useState(false)
  /** what this view knows of her account's saved list (T-0274): still asking, known, or never seen on this device */
  const [known, setKnown] = useState<AccountData>(accountId ? 'waiting' : 'yes')
  useEffect(() => {
    const onChange = (e: Event) => {
      const d = (e as CustomEvent<{ key: string; from: object }>).detail
      if (!d || d.key !== key || d.from === me) return
      setList(readLocal(key))
      setDevice(readDevice(key))
    }
    window.addEventListener(CHANGED, onChange)
    return () => window.removeEventListener(CHANGED, onChange)
  }, [key, me])

  useEffect(() => {
    setList(readLocal(key))
    setDevice(readDevice(key))
    setHeard(!accountId)
    setKnown(accountId ? 'waiting' : 'yes')
    if (!accountId) return
    let live = true
    loadChallenges()
      .then((remote) => {
        if (!live) return
        // no shelf record on the server yet: there is nothing a save could overwrite
        setKnown('yes')
        if (remote === null) return
        const local = readLocal(key)
        // once this browser has seen the server's list, the server always wins
        // (so a challenge deleted on another device stays deleted)
        if (remote.length > 0 || local.length === 0 || synced(key)) {
          markSynced(key)
          // kept days are only ever added (D-0110 §3): one kept here while offline, or while the
          // save failed, is ORed into the server's list and saved back, never dropped
          const device = readDevice(key)
          const fromServer = extrasFrom(remote, device, MAX_CHALLENGES)
          const back = keptToSaveBack(fromServer.keptDays, mergeKeptDays(extrasOf(local).keptDays, device.keptDays))
          // her dog's progress only grows (D-0120 §3): care done here that the server lacks goes back up
          const dogBack = dogToSaveBack(fromServer.dog, mergeDog(device.dog, extrasOf(local).dog))
          // a tick or untick that never reached the server (T-0156): laid on the server's practice, saved back
          const tick = practiceToSaveBack(fromServer.practice, readPending(key))
          // repaired days are only ever added too (skip days): one repaired here goes back up
          const repairBack = repairedToSaveBack(fromServer.repaired, mergeRepaired(extrasOf(local).repaired, device.repaired))
          // the checkout puzzle only grows too (3 Dec 2026): a day played here that the server lacks goes back up
          const checkoutBack = checkoutToSaveBack(fromServer.checkout, mergeCheckout(extrasOf(local).checkout, device.checkout))
          // her shoe evenings and pepernoten only grow too (5 Dec 2026)
          const sintBack = sintToSaveBack(fromServer.sint, mergeSint(extrasOf(local).sint, device.sint))
          // her concerts merge concert by concert, the newest change winning (5 Dec 2026): one added,
          // changed or deleted here that never reached the server goes back up
          const concertsBack = concertsToSaveBack(fromServer.concerts, mergeConcerts(extrasOf(local).concerts, device.concerts))
          // her arrangement of the shelf treasures (5 Dec 2026): the newest change wins, as a whole
          const arrangeBack = arrangementToSaveBack(fromServer.arrange, mergeArrangement(extrasOf(local).arrange, device.arrange))
          // her games (5 Dec 2026): the newest garden, and packed months from either device, go back up
          const gardenBack = gardenToSaveBack(fromServer.garden, mergeGarden(extrasOf(local).garden, device.garden))
          const packBack = packToSaveBack(fromServer.pack, mergePack(extrasOf(local).pack, device.pack))
          // her bindery (T-0167): the newest, as a whole
          const bindBack = bindToSaveBack(fromServer.bind, mergeBind(extrasOf(local).bind, device.bind))
          // Book post (T-0168): parcels posted, names and Got its from either device go back up
          const postBack = postToSaveBack(fromServer.post, mergePost(extrasOf(local).post, device.post))
          // the Veg patch (T-0189): picks and recipes from either device go back up
          const vegBack = vegToSaveBack(fromServer.veg, mergeVeg(extrasOf(local).veg, device.veg))
          // the Choice tree (T-0190): picks from either device go back up
          const treeBack = treeToSaveBack(fromServer.tree, mergeTree(extrasOf(local).tree, device.tree))
          // the Someday book of the month (T-0198): a pick or a re-pick from either device, the newest winning
          const sdBack = sdMonthToSaveBack(fromServer.sdMonth, mergeSdMonth(extrasOf(local).sdMonth, device.sdMonth))
          // a pick of her instrument that never reached the server (T-0281): laid on the server's seat, saved back
          const seatBack = seatToSaveBack(fromServer.seat, readPendingSeat(key))
          // the Slow books switches (T-0294): the newest change wins, also when an older app dropped them
          const slowBack = slowToSaveBack(fromServer.slow, mergeSlow(extrasOf(local).slow, device.slow))
          writeLocal(key, remote)
          setList(remote)
          if (!tick) writePending(key, null)
          if (!seatBack) writePendingSeat(key, null)
          if (back || dogBack || tick || repairBack || checkoutBack || sintBack || concertsBack || arrangeBack || gardenBack || packBack || bindBack || postBack || vegBack || treeBack || sdBack || seatBack || slowBack) {
            const x: Extras = { ...fromServer, ...(back && { keptDays: back }), ...(dogBack && { dog: dogBack }), ...(repairBack && { repaired: repairBack }), ...(checkoutBack && { checkout: checkoutBack }), ...(sintBack && { sint: sintBack }), ...(concertsBack && { concerts: concertsBack }), ...(arrangeBack && { arrange: arrangeBack }), ...(gardenBack && { garden: gardenBack }), ...(packBack && { pack: packBack }), ...(postBack && { post: postBack }), ...(bindBack && { bind: bindBack }), ...(vegBack && { veg: vegBack }), ...(treeBack && { tree: treeBack }), ...(sdBack && { sdMonth: sdBack }), ...(slowBack && { slow: slowBack }) }
            if (tick) {
              if (tick.practice) x.practice = tick.practice
              else delete x.practice
            }
            if (seatBack) {
              if (seatBack.seat) x.seat = seatBack.seat
              else delete x.seat
            }
            keepDevice(x)
            if (withoutExtras(remote).length < MAX_CHALLENGES) store(listToSave(remote, x, year(), MAX_CHALLENGES))
          }
        } else {
          saveChallenges({ data: { challenges: local } })
            .then((ok) => ok && markSynced(key))
            .catch(() => {})
        }
        setHeard(true)
      })
      // offline, or the server doesn't keep challenges yet: this device's copy, if it ever had one
      .catch(() => live && setKnown(synced(key) ? 'yes' : 'no'))
    return () => {
      live = false
    }
  }, [accountId, key])

  /** the whole saved list as it is now: this browser's copy (another view may have saved since), else this view's */
  const latest = (): OwnChallenge[] => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return cleanChallenges(JSON.parse(raw))
    } catch {
      /* storage blocked: this view's copy */
    }
    return list
  }

  const store = (next: OwnChallenge[]) => {
    const clean = cleanChallenges(next)
    setList(clean)
    writeLocal(key, clean)
    announce(key, me)
    if (accountId) {
      setNotSent(false)
      saveChallenges({ data: { challenges: clean } })
        .then((ok) => {
          if (ok) {
            markSynced(key)
            // the practice change is on the server now (T-0156)
            writePending(key, null)
            writePendingSeat(key, null)
          }
          setNotSent(false)
        })
        .catch(() => setNotSent(true))
    }
  }
  const year = () => new Date().getFullYear()
  /**
   * Her challenges saved; the extras entry (D-0107) stays, first in the list, while it fits.
   * Her challenges are never cut off for it: with 50 of her own it stays on this device.
   */
  const save = (next: OwnChallenge[]) => {
    const x = extrasFrom(latest(), readDevice(key), MAX_CHALLENGES)
    if (!extrasEmpty(x)) keepDevice(x)
    store(listToSave(next, x, year(), MAX_CHALLENGES))
  }
  /** the treats and small settings: kept on this device, and saved with her challenges when they fit */
  /**
   * `drop`: game keys moved to the `games` field on the server (T-0171), taken out after the merge.
   * `fresh`: `next` was made on the extras as they are now (`updateExtras`).
   */
  const saveExtras = (next: Extras, drop?: readonly ('bind' | 'post')[], fresh = false) => {
    const base = latest()
    // kept days are only ever added (D-0110 §3): another view may have kept a day since this one loaded
    const before = extrasFrom(base, readDevice(key), MAX_CHALLENGES)
    const keptDays = mergeKeptDays(before.keptDays, next.keptDays)
    const x: Extras = { ...next }
    if (keptDays) x.keptDays = keptDays
    else delete x.keptDays
    // her dog's progress only grows (D-0120 §3), also against another view's save
    const dog = mergeDog(before.dog, next.dog)
    if (dog) x.dog = dog
    else delete x.dog
    // repaired days are only ever added (skip days), also against another view's save
    const repaired = mergeRepaired(before.repaired, next.repaired)
    if (repaired) x.repaired = repaired
    else delete x.repaired
    // the checkout puzzle's days and routes are only ever added (3 Dec 2026); the view of `next` wins
    const checkout = mergeCheckout(before.checkout, next.checkout)
    if (checkout) x.checkout = checkout
    else delete x.checkout
    // her shoe evenings and pepernoten only grow, her concerts and her arrangement keep their newest
    // change (5 Dec 2026), also against a save from a view (or another tab) that hadn't seen it yet
    const sint = mergeSint(before.sint, next.sint)
    if (sint) x.sint = sint
    else delete x.sint
    const concerts = mergeConcerts(before.concerts, next.concerts)
    if (concerts) x.concerts = concerts
    else delete x.concerts
    const arrange = mergeArrangement(before.arrange, next.arrange)
    if (arrange) x.arrange = arrange
    else delete x.arrange
    // the Veg patch only grows (T-0189): a pick or a recipe from another view is never undone
    const veg = mergeVeg(next.veg, before.veg)
    if (veg) x.veg = veg
    else delete x.veg
    // the Choice tree only grows (T-0190): a pick from another view is never undone
    const tree = mergeTree(next.tree, before.tree)
    if (tree) x.tree = tree
    else delete x.tree
    // the Someday book of the month (T-0198): a re-pick wins, then the newest change
    const sdMonth = mergeSdMonth(next.sdMonth, before.sdMonth)
    if (sdMonth) x.sdMonth = sdMonth
    else delete x.sdMonth
    // the Slow books switches (T-0294): the newest change, also against a view that loaded before it
    const slow = mergeSlow(before.slow, next.slow)
    if (slow) x.slow = slow
    else delete x.slow
    // her seat (T-0281) changes only through `updateExtras`: a view that loaded before a pick never undoes it
    if (!fresh) {
      if (before.seat) x.seat = before.seat
      else delete x.seat
    }
    // her games (5 Dec 2026): the newest garden and packed months only grow
    const games = mergeGamesExtras(before, next)
    delete x.garden
    delete x.pack
    delete x.bind
    delete x.post
    Object.assign(x, games)
    for (const k of drop ?? []) delete x[k]
    keepDevice(x)
    if (withoutExtras(base).length < MAX_CHALLENGES) store(listToSave(base, x, year(), MAX_CHALLENGES))
  }
  /** a removed book's days that no other book covers, kept as reading days (T-0143, D-0110) */
  const keepDays = (days: readonly string[]) => {
    if (!days.length) return
    const now = extrasFrom(latest(), readDevice(key), MAX_CHALLENGES)
    saveExtras({ ...now, keptDays: addKeptDays(now.keptDays, days) })
  }
  /**
   * One small change to the extras, made on them as they are at this moment (the latest saved
   * list, then the device copy, D-0110 §3), so a tick from another device is never undone
   * (T-0156, D-0125 §3). `drop`: game keys moved to the `games` field (T-0171), taken out.
   */
  const updateExtras = (change: (now: Extras) => Extras, drop?: readonly ('bind' | 'post')[]) => {
    const now = extrasFrom(latest(), readDevice(key), MAX_CHALLENGES)
    const next = change(now)
    // remember a practice tick or untick until it reaches the server (T-0156 tester send-back)
    const moved = practiceChange(now.practice, next.practice)
    if (moved && accountId) writePending(key, moved)
    // the same for a pick of her instrument (T-0281)
    if (accountId && now.seat !== next.seat) writePendingSeat(key, { year: year(), instrument: seatIn(next.seat, year()) })
    saveExtras(next, drop, true)
  }
  const keepDevice = (x: Extras) => {
    setDevice(x)
    try {
      localStorage.setItem(`${key}:extras`, JSON.stringify(x))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
    announce(key, me)
  }
  // every challenge view gets the list without the extras entry (T-0139)
  const challenges = useMemo(() => withoutExtras(list), [list])
  const extras = useMemo(() => extrasFrom(list, device, MAX_CHALLENGES), [list, device])
  const deviceOnly = extrasOnDeviceOnly(list, device, MAX_CHALLENGES)
  return [challenges, save, notSent, extras, saveExtras, deviceOnly, keepDays, updateExtras, heard, known] as const
}

/** This device's practice change that may not have reached the server yet (T-0156). */
function readPending(key: string): PendingPractice | null {
  try {
    return cleanPending(JSON.parse(localStorage.getItem(`${key}:practice-pending`) ?? 'null'))
  } catch {
    return null
  }
}

function writePending(key: string, p: PendingPractice | null) {
  try {
    if (p) localStorage.setItem(`${key}:practice-pending`, JSON.stringify(p))
    else localStorage.removeItem(`${key}:practice-pending`)
  } catch {
    /* storage blocked */
  }
}

/** This device's pick of her instrument that may not have reached the server yet (T-0281). */
function readPendingSeat(key: string): PendingSeat | null {
  try {
    return cleanPendingSeat(JSON.parse(localStorage.getItem(`${key}:seat-pending`) ?? 'null'))
  } catch {
    return null
  }
}

function writePendingSeat(key: string, p: PendingSeat | null) {
  try {
    if (p) localStorage.setItem(`${key}:seat-pending`, JSON.stringify(p))
    else localStorage.removeItem(`${key}:seat-pending`)
  } catch {
    /* storage blocked */
  }
}

/** The treats kept on this device (T-0139), cleaned like the saved ones. */
function readDevice(key: string): Extras {
  try {
    const raw = JSON.parse(localStorage.getItem(`${key}:extras`) ?? 'null')
    return raw && typeof raw === 'object' ? cleanExtras(raw as Record<string, unknown>, new Date().getFullYear()) : {}
  } catch {
    return {}
  }
}

/** Making (or changing) a challenge: a name, how many books, pages or hours, and what counts. */
export function NewChallengeForm({
  books,
  year,
  start,
  preset,
  onSave,
  onCancel,
  full,
}: {
  books: Book[]
  year: number
  /** the challenge to change; none for a new one */
  start?: OwnChallenge
  /** a new challenge filled in already (the Pile challenge button), still saved as a new one */
  preset?: Omit<OwnChallenge, 'id' | 'year'>
  /** why no new challenge fits (T-0139): Save stays greyed out and the form says so */
  full?: string
  onSave: (c: OwnChallenge) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(start?.name ?? preset?.name ?? '')
  // a number of books, or a book a month (T-0126, D-0094)
  const [monthly, setMonthly] = useState(start?.kind === 'monthly' || preset?.kind === 'monthly')
  // one year, or until she reaches the goal (T-0131, D-0099), or every year (Hanna, 29 Nov 2026)
  const [untilDone, setUntilDone] = useState(!!(start?.untilDone ?? preset?.untilDone))
  const [repeat, setRepeat] = useState(!!(start?.repeat ?? preset?.repeat))
  // only in one month (Hanna, 2 Dec 2026): '' means the whole year
  const [month, setMonth] = useState(start?.month ?? preset?.month ?? '')
  const [target, setTarget] = useState(String(start?.target ?? preset?.target ?? 5))
  const [unit, setUnit] = useState<GoalUnit>(unitOf(start ?? preset ?? {}))
  const [rule, setRule] = useState<RuleKind>(start?.rule ?? preset?.rule ?? 'any')
  const [value, setValue] = useState(start?.value ?? preset?.value ?? '')
  // the second rule (D-0066 §3): '' means she has not added one
  const [and, setAnd] = useState<RuleKind | ''>(start?.and ?? '')
  const [andValue, setAndValue] = useState(start?.andValue ?? '')
  // the badge she earns by finishing it: her picture and colour (Hanna, 2 Dec 2026)
  const [badge, setBadge] = useState<string>(start?.badge ?? DEFAULT_BADGE)
  const [colour, setColour] = useState<string>(start?.colour ?? BADGE_COLOURS[0].key)
  const [sleepCounts, setSleepCounts] = useState(() => !!start && readSleepCounts().has(start.id))
  const options = useMemo(() => ruleOptions(rule, books), [rule, books])
  const andOptions = useMemo(() => (and ? ruleOptions(and, books) : []), [and, books])
  const formId = useId()
  const second = useRef<HTMLSelectElement>(null)
  const addAnd = useRef<HTMLButtonElement>(null)
  const n = Number(target)
  const ruleOk = (r: RuleKind, v: string, list: Array<{ value: string }>) => !needsValue(r) || list.some((o) => o.value === v)
  const ok =
    name.trim() !== '' &&
    (monthly || (Number.isInteger(n) && n >= 1 && n <= maxTarget(unit))) &&
    ruleOk(rule, value, options) &&
    (!and || ruleOk(and, andValue, andOptions))

  /** a ready-made idea fills in the form; she can still change anything (Hanna, 29 Nov 2026) */
  const takeIdea = (p: Omit<OwnChallenge, 'id' | 'year'>) => {
    setName(p.name)
    setMonthly(false)
    setUntilDone(false)
    setRepeat(!!p.repeat)
    setMonth(p.month ?? '')
    setTarget(String(p.target))
    setUnit(unitOf(p))
    setRule(p.rule)
    setValue(p.value ?? '')
    setAnd('')
    setAndValue('')
  }

  const pickRule = (next: RuleKind) => {
    setRule(next)
    setValue('')
    // no rule twice, and Any book / Finish a series take no second rule
    if (and && (!canCombine(next) || !andRules(next).includes(and))) {
      setAnd('')
      setAndValue('')
    }
  }

  return (
    <form
      className="dash-card own-challenge-form"
      aria-label={start ? 'Change challenge' : 'New challenge'}
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok || full) return
        const id = start?.id ?? newChallengeId()
        // "Sleep reads count" is kept on this device (sleepCounts.ts), not with the challenge
        writeSleepCounts(id, sleepCounts)
        onSave({
          id,
          name: name.trim(),
          target: monthly ? 12 : n,
          year,
          rule,
          ...(needsValue(rule) && { value }),
          ...(unit !== 'books' && !monthly && { unit }),
          ...(monthly && { kind: 'monthly' as const, months: start?.months ?? {} }),
          ...(!monthly && untilDone && { untilDone: true as const }),
          ...(!monthly && !untilDone && repeat && { repeat: true as const }),
          ...(!monthly && !untilDone && month && { month }),
          ...(and && { and }),
          ...(and && needsValue(and) && { andValue }),
          // left out when it is the default, so a challenge saved before badges stays as it was
          ...((badge !== DEFAULT_BADGE || start?.badge) && { badge }),
          ...((colour !== BADGE_COLOURS[0].key || start?.colour) && { colour }),
        })
      }}
    >
      <h2>{start ? 'Change challenge' : `New challenge for ${year}`}</h2>
      {!start && !preset && (
        <label>
          <span className="muted small-text">Start from an idea (you can change it before saving)</span>
          <select
            className="input"
            value=""
            onChange={(e) => {
              const idea = CHALLENGE_IDEAS[Number(e.target.value)]
              if (idea) takeIdea(ideaPreset(idea, localDayNow()))
            }}
          >
            <option value="">Pick an idea…</option>
            {/* her four groups (Hanna, 2 Dec 2026) */}
            {IDEA_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.ideas.map((idea) => (
                  <option key={idea.label} value={CHALLENGE_IDEAS.indexOf(idea)}>
                    {`${idea.icon} ${idea.label}`}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {!start && (
        <div className="segmented" role="group" aria-label="Kind of challenge">
          <button type="button" aria-pressed={!monthly} className={!monthly ? 'active' : undefined} onClick={() => setMonthly(false)}>
            A number of books
          </button>
          <button
            type="button"
            aria-pressed={monthly}
            className={monthly ? 'active' : undefined}
            onClick={() => {
              setMonthly(true)
              if (rule === 'finishseries') pickRule('any')
            }}
          >
            A book a month
          </button>
        </div>
      )}
      {!monthly && (
        <div className="segmented" role="group" aria-label="How long">
          <button
            type="button"
            aria-pressed={!untilDone && !repeat}
            className={!untilDone && !repeat ? 'active' : undefined}
            onClick={() => {
              setUntilDone(false)
              setRepeat(false)
            }}
          >
            For {start?.year ?? year}
          </button>
          <button
            type="button"
            aria-pressed={repeat && !untilDone}
            className={repeat && !untilDone ? 'active' : undefined}
            onClick={() => {
              setUntilDone(false)
              setRepeat(true)
            }}
          >
            Every year
          </button>
          <button
            type="button"
            aria-pressed={untilDone}
            className={untilDone ? 'active' : undefined}
            onClick={() => {
              setUntilDone(true)
              setRepeat(false)
            }}
          >
            Until I reach the goal
          </button>
        </div>
      )}
      {!monthly && !untilDone && (
        <label>
          <span className="muted small-text">When</span>
          <select className="input" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">The whole year</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                Only in {m.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="field-row">
        <label>
          <span className="muted small-text">Name</span>
          <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Fantasy year" autoFocus />
        </label>
        {/* not one wrapping label: the number and the unit are two controls with two names */}
        {!monthly && (
        <div className="goal-amount">
          <label className="muted small-text" htmlFor={`${formId}-amount`}>
            How many
          </label>
          <span className="goal-amount-row">
            <input
              id={`${formId}-amount`}
              className="input"
              type="number"
              min={1}
              max={maxTarget(unit)}
              inputMode="numeric"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            <select className="input" value={unit} aria-label="Unit" onChange={(e) => setUnit(e.target.value as GoalUnit)}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {UNIT_LABELS[u]}
                </option>
              ))}
            </select>
          </span>
        </div>
        )}
      </div>
      <div className="field-row">
        <label>
          <span className="muted small-text">{monthly ? 'Shown first when picking' : 'What counts'}</span>
          <select className="input" value={rule} onChange={(e) => pickRule(e.target.value as RuleKind)}>
            {/* a rule no longer offered (cover colour) stays on the list for the challenge that has it */}
            {[...RULES, ...(RULES.includes(rule) ? [] : [rule])].filter((r) => !monthly || r !== 'finishseries').map((r) => (
              <option key={r} value={r}>
                {RULE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        {needsValue(rule) && (
          <label>
            <span className="muted small-text">Which</span>
            <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Pick one…</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {/* her switch per challenge (Hanna, 3 December 2026): off is as before, sleep reads never count */}
      <label className="check">
        <input type="checkbox" checked={sleepCounts} onChange={(e) => setSleepCounts(e.target.checked)} />
        <span>🌙 Sleep reads count</span>
      </label>
      {canCombine(rule) &&
        (and === '' ? (
          <button
            type="button"
            className="btn small"
            ref={addAnd}
            onClick={() => {
              const first = andRules(rule)[0]
              setAnd(first)
              setAndValue('')
              window.setTimeout(() => second.current?.focus(), 0)
            }}
          >
            ＋ and also
          </button>
        ) : (
          <fieldset className="field-row and-row" aria-label="What else counts">
            <label>
              <span className="muted small-text">And also</span>
              <select
                className="input"
                ref={second}
                value={and}
                onChange={(e) => {
                  setAnd(e.target.value as RuleKind)
                  setAndValue('')
                }}
              >
                {[...andRules(rule), ...(and && !andRules(rule).includes(and) ? [and] : [])].map((r) => (
                  <option key={r} value={r}>
                    {RULE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
            {needsValue(and) && (
              <label>
                <span className="muted small-text">Which</span>
                <select className="input" aria-label="Which, second rule" value={andValue} onChange={(e) => setAndValue(e.target.value)}>
                  <option value="">Pick one…</option>
                  {andOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              className="btn icon small"
              aria-label="Remove the second rule"
              title="Remove the second rule"
              onClick={() => {
                setAnd('')
                setAndValue('')
                window.setTimeout(() => addAnd.current?.focus(), 0)
              }}
            >
              ×
            </button>
          </fieldset>
        ))}
      <fieldset className="own-badge-pick">
        <legend className="muted small-text">Your badge when you finish it</legend>
        <span className="medal earned gold own-badge-preview" data-own="" style={{ '--own-colour': badgeColourHex(colour) } as React.CSSProperties} aria-hidden>
          <span className="medal-icon">{badge}</span>
        </span>
        <div className="own-badge-options" role="group" aria-label="Badge picture">
          {BADGE_PICTURES.map((p) => (
            <button key={p} type="button" className={`own-badge-option${p === badge ? ' active' : ''}`} aria-pressed={p === badge} onClick={() => setBadge(p)}>
              {p}
            </button>
          ))}
        </div>
        <div className="own-badge-options" role="group" aria-label="Badge colour">
          {BADGE_COLOURS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`own-badge-colour${c.key === colour ? ' active' : ''}`}
              style={{ background: c.hex }}
              aria-pressed={c.key === colour}
              aria-label={c.label}
              title={c.label}
              onClick={() => setColour(c.key)}
            />
          ))}
        </div>
      </fieldset>
      <p className="muted small-text">Sleep reads don't count.</p>
      {full && <p className="muted small-text">{full}</p>}
      <div className="dashboard-bar-actions">
        <button type="button" className="btn small" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn small primary" disabled={!ok || !!full}>
          Save
        </button>
      </div>
    </form>
  )
}

/** One of her own challenges: how far she is, and the books that count. */
export function OwnChallengeCard({
  challenge: c,
  books,
  onShowBook,
  editable,
  onChange,
  onDelete,
  year,
}: {
  challenge: OwnChallenge
  books: Book[]
  onShowBook: (id: string) => void
  /** this year's: can be changed or deleted */
  editable: boolean
  onChange: (c: OwnChallenge) => void
  onDelete: () => void
  /** the year on show: a challenge that comes back every year counts that year's books */
  year?: number
}) {
  const [editing, setEditing] = useState(false)
  const [ask, question] = useAsk()
  // yes works on the list there is by then: a sync may have come in while the question was open
  const latest = useRef(onDelete)
  latest.current = onDelete
  const shown = useMemo(() => (year === undefined ? c : inYear(c, year)), [c, year])
  // her "Sleep reads count" switch, kept on this device (sleepCounts.ts)
  const sleepCount = readSleepCounts().has(c.id)
  const counts = useMemo(() => booksForChallenge(shown, books, sleepCount ? new Set([shown.id]) : new Set<string>()), [shown, books, sleepCount])
  const counted = useMemo(() => challengeBooks(shown, counts), [shown, counts])
  const done = useMemo(() => challengeDone(shown, counted, counts), [shown, counted, counts])
  const share = Math.min(1, done / c.target)

  if (editing)
    return (
      <NewChallengeForm
        books={books}
        year={c.year}
        start={c}
        onSave={(next) => {
          onChange(next)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )

  return (
    <section className="dash-card own-challenge" aria-label={c.name}>
      <div className="dash-card-head">
        {/* her badge for it (Hanna, 2 Dec 2026): grey until she finishes it */}
        <span
          className={`medal own-badge-mini ${done >= c.target ? 'earned gold' : 'locked'}`}
          data-own={done >= c.target ? '' : undefined}
          style={{ '--own-colour': badgeColourHex(c.colour ?? BADGE_COLOURS[0].key) } as React.CSSProperties}
          title={done >= c.target ? 'Your badge: earned!' : 'Your badge, once you finish it'}
          aria-hidden
        >
          <span className="medal-icon">{c.badge ?? DEFAULT_BADGE}</span>
        </span>
        <h2>{c.name}</h2>
        {editable && (
          <>
            <button className="btn small" onClick={() => setEditing(true)}>
              Change
            </button>
            <button
              className="btn icon small"
              aria-label={`Delete ${c.name}`}
              title="Delete"
              onClick={() => ask({ title: `Delete the challenge “${c.name}”?`, yes: 'Delete', onYes: () => latest.current() })}
            >
              ×
            </button>
          </>
        )}
      </div>
      <p className="muted small-text">
        {ruleText(c, books)}
        {c.untilDone && ` · since ${new Date(challengeStart(c)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, until you reach it`}
        {c.repeat && ' · comes back every year 🔁'}
        {sleepCount && ' · sleep reads count 🌙'}
      </p>
      <p>
        <span className="own-challenge-count">{doneParts(c, done).done}</span> <span className="muted">{doneParts(c, done).rest}</span>
        {done >= c.target && <span> · Done! 🎉</span>}
      </p>
      <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={c.target} aria-valuenow={Math.min(done, c.target)}>
        <span style={{ width: `${share * 100}%` }} />
      </div>
      {done < c.target && <ChallengeFits fits={ownFits(books, shown)} none={ownNone(c.name)} onShowBook={onShowBook} />}
      {counted.length > 0 && (
        <ul className="own-challenge-books">
          {counted.map((b) => (
            <li key={b.id}>
              <button title={b.title} aria-label={b.title} onClick={() => onShowBook(b.id)}>
                {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" /> : <span className="cover-chip" style={{ background: b.color }} />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {question}
    </section>
  )
}

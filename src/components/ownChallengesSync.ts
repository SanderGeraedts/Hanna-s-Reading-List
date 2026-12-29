import { cleanChallenges } from '#/lib/ownChallenges'
import type { OwnChallenge } from '#/lib/ownChallenges'
import { cleanExtras, extrasEmpty, extrasEntry, extrasOf, withoutExtras } from '#/lib/extras'
import type { Extras } from '#/lib/extras'
import { mergeLists, sameList } from '#/lib/ownMerge'
import { cleanPending, setPractised } from '#/lib/practice'
import { loadChallenges, saveChallenges } from '#/server/shelf'

/**
 * Her challenges and extras between this device and her account (T-0297): the one place that reads
 * and saves them, shared by every view on the page.
 *
 * The server writes the whole list it is sent, so an older copy sent up would wipe what another
 * device saved. Therefore:
 *
 * - this device keeps two lists: what she has now (`key`) and what it last knew the account had
 *   (`key:base`). What differs is hers to send, also after a reload. `key:sent` is a list on its way:
 *   without an answer it may or may not have arrived, and the next read tells;
 * - a list only goes up when the account's was read or saved a moment ago (`FRESH_MS`). If not, the
 *   account's list is read first and her change put on top of it (`mergeLists`);
 * - when it can't be read, nothing is sent. Her change stays here, the page says so, and it is tried
 *   again after `RETRY_MS`, when the page comes back into view and when the internet is back;
 * - one thing at a time: a read that a save has overtaken is thrown away.
 *
 * What this can't close: the moment between reading and writing. Only the server could.
 */

/** Whether her account's list is in: `no` when it couldn't be read and this device never had it (T-0274). */
export type AccountData = 'waiting' | 'yes' | 'no'

/** Something about her saved list she should know, or null while all is well. */
export type ListTrouble = 'challenge-not-sent' | 'list-full' | 'changed-twice'

/** How long after a read or a save the account's list still counts as known. */
export const FRESH_MS = 60_000
export const RETRY_MS = 30_000
/** no answer by then: as good as no internet */
export const ANSWER_MS = 20_000

export const localKey = (accountId: string | null) => `hannas-reading-list:own-challenges:${accountId ?? 'local'}`
const NONE: OwnChallenge[] = []
const thisYear = () => new Date().getFullYear()

function answered<T>(p: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('no answer')), ANSWER_MS)
    p.then(resolve, reject).finally(() => clearTimeout(t))
  })
}

export class OwnSync {
  readonly key: string
  private readonly accountId: string | null
  private readonly views = new Set<() => void>()
  /** what this browser refused to store: it holds until the page is closed */
  private readonly memory = new Map<string, string>()
  /** when the account's list was last read or saved; null: not known, so read before saving */
  private freshAt: number | null = null
  private busy: 'reading' | 'saving' | null = null
  /** goes up when a save starts: a read from before it is out of date */
  private turn = 0
  private readAgain = false
  private failed = false
  private full = false
  private clash = false
  private timer: ReturnType<typeof setTimeout> | undefined

  known: AccountData
  /** the account's list has been read this visit (or there is no account): safe for a save nobody tapped */
  heard: boolean

  constructor(accountId: string | null) {
    this.accountId = accountId
    this.key = localKey(accountId)
    this.known = accountId ? 'waiting' : 'yes'
    this.heard = !accountId
  }

  // ---- this device's copy ----

  private get(k: string): string | null {
    const held = this.memory.get(k)
    if (held !== undefined) return held
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  }

  /** false when the browser wouldn't store it */
  private put(k: string, v: string): boolean {
    try {
      localStorage.setItem(k, v)
      this.memory.delete(k)
      return true
    } catch {
      this.memory.set(k, v)
      return false
    }
  }

  /** the same text gives the same object, so a view only draws again when something changed */
  private readonly parsedOnce = new Map<string, { text: string | null; value: unknown }>()
  private value<T>(k: string, clean: (raw: unknown) => T): T {
    const text = this.get(k)
    const had = this.parsedOnce.get(k)
    if (had && had.text === text) return had.value as T
    let raw: unknown = null
    try {
      raw = JSON.parse(text ?? 'null')
    } catch {
      /* unreadable: as if it isn't there */
    }
    const value = clean(raw)
    this.parsedOnce.set(k, { text, value })
    return value
  }
  private parsed(k: string): OwnChallenge[] | null {
    return this.value(k, (raw) => (Array.isArray(raw) ? cleanChallenges(raw) : null))
  }

  list = (): OwnChallenge[] => this.parsed(this.key) ?? NONE
  device = (): Extras => this.value(`${this.key}:extras`, (raw) => (raw && typeof raw === 'object' ? cleanExtras(raw as Record<string, unknown>, thisYear()) : {}))

  keepDevice(x: Extras) {
    this.put(`${this.key}:extras`, JSON.stringify(x))
    this.tell()
  }

  private get synced() {
    return this.get(`${this.key}:synced`) === '1'
  }

  /** What this device last knew the account had; null when it has never seen it. */
  private base(): OwnChallenge[] | null {
    // no copy here (any more): a base alone would read as "she deleted everything"
    if (this.parsed(this.key) === null) return null
    const kept = this.parsed(`${this.key}:base`)
    if (kept || !this.synced) return kept
    // a copy from before T-0297: taken as what the account had, except a practice tick known to be unsent
    const list = this.list()
    const tick = this.value(`${this.key}:practice-pending`, cleanPending)
    if (!tick) return list
    const x = { ...extrasOf(list) }
    const practice = setPractised(x.practice, tick.day, !tick.on)
    if (practice) x.practice = practice
    else delete x.practice
    return cleanChallenges([...(extrasEmpty(x) ? [] : [extrasEntry(x, thisYear())]), ...withoutExtras(list)])
  }

  /** `mine` first and `theirs` second: stopped in between, her change still counts as unsent. */
  private keep(mine: OwnChallenge[], theirs: OwnChallenge[]) {
    const stored = this.put(this.key, JSON.stringify(mine))
    const text = JSON.stringify(theirs)
    // a base newer than the stored copy would turn that copy's age into changes of hers
    if (stored) this.put(`${this.key}:base`, text)
    else this.memory.set(`${this.key}:base`, text)
    if (stored) this.put(`${this.key}:synced`, '1')
    this.drop(`${this.key}:practice-pending`)
    this.drop(`${this.key}:sent`)
  }

  private drop(k: string) {
    this.memory.delete(k)
    try {
      localStorage.removeItem(k)
    } catch {
      /* storage blocked */
    }
  }

  /** a save from here got no answer: the account may have it or not */
  private get inDoubt() {
    return this.busy !== 'saving' && this.get(`${this.key}:sent`) !== null
  }

  /** she has something here that the account doesn't have yet, as far as this device knows */
  private get unsent() {
    return !!this.accountId && !sameList(this.list(), this.base() ?? [])
  }

  // ---- the views ----

  open(view: () => void): () => void {
    this.views.add(view)
    if (this.views.size === 1 && this.accountId) {
      document.addEventListener('visibilitychange', this.onVisible)
      window.addEventListener('online', this.read)
    }
    this.read()
    return () => {
      this.views.delete(view)
      if (this.views.size) return
      clearTimeout(this.timer)
      document.removeEventListener('visibilitychange', this.onVisible)
      window.removeEventListener('online', this.read)
      if (syncs.get(this.key) === this) syncs.delete(this.key)
    }
  }

  private tell() {
    for (const view of [...this.views]) view()
  }

  /** her latest change is not in her account */
  get notSent() {
    return this.failed || this.full
  }

  get trouble(): ListTrouble | null {
    return this.full ? 'list-full' : this.failed ? 'challenge-not-sent' : this.clash ? 'changed-twice' : null
  }

  // ---- her account ----

  /** Another device may have been used while this page was out of sight. */
  private readonly onVisible = () => {
    if (document.visibilityState !== 'visible') return
    this.freshAt = null
    this.read()
  }

  /** The whole list as she has it now: kept here at once, and sent as soon as that is safe. */
  store(next: readonly OwnChallenge[]) {
    // from here on it must be clear what she changed
    const base = this.base()
    if (base && this.accountId && this.parsed(`${this.key}:base`) === null) this.put(`${this.key}:base`, JSON.stringify(base))
    this.put(this.key, JSON.stringify(cleanChallenges(next)))
    this.clash = false
    this.tell()
    this.send()
  }

  private send() {
    if (!this.accountId || this.busy === 'saving' || (!this.unsent && !this.inDoubt)) return
    if (this.inDoubt || this.freshAt === null || Date.now() - this.freshAt >= FRESH_MS) return this.read()
    const list = this.list()
    // a read on its way was asked before this save: done again afterwards
    if (this.busy === 'reading') this.readAgain = true
    this.busy = 'saving'
    this.turn++
    this.put(`${this.key}:sent`, JSON.stringify(list))
    answered(saveChallenges({ data: { challenges: list } })).then(
      (ok) => {
        if (!this.views.size) return
        this.busy = null
        if (ok) {
          this.freshAt = Date.now()
          this.failed = false
          this.keep(this.list(), list)
        } else {
          // no shelf in her account yet: it goes up once there is one
          this.freshAt = null
          this.drop(`${this.key}:sent`)
          this.later()
        }
        this.next(ok)
      },
      () => {
        if (!this.views.size) return
        this.busy = null
        // it may have arrived after all: what the account has is no longer known
        this.freshAt = null
        this.failed = true
        this.later()
        this.next(false)
      },
    )
  }

  /** after a save: what was asked meanwhile */
  private next(ok: boolean) {
    this.tell()
    if (this.readAgain) {
      this.readAgain = false
      this.read()
    } else if (ok) this.send()
  }

  readonly read = () => {
    if (!this.accountId || this.busy === 'reading') return
    if (this.busy === 'saving') {
      this.readAgain = true
      return
    }
    this.busy = 'reading'
    const turn = ++this.turn
    answered(loadChallenges()).then(
      (remote) => {
        if (turn !== this.turn || !this.views.size) return
        this.busy = null
        this.known = 'yes'
        if (remote) {
          this.freshAt = Date.now()
          this.meet(cleanChallenges(remote))
        } else if (this.unsent) this.later() // no shelf in her account yet: it goes up once there is one
        this.tell()
      },
      () => {
        if (turn !== this.turn || !this.views.size) return
        this.busy = null
        this.freshAt = null
        if (this.known === 'waiting') this.known = this.synced ? 'yes' : 'no'
        this.failed = this.unsent || this.inDoubt
        if (this.failed) this.later()
        this.tell()
      },
    )
  }

  /** The account's newest list comes in: her unsent changes go on top of it, and up. */
  private meet(theirs: OwnChallenge[]) {
    this.heard = true
    const mine = this.parsed(this.key)
    const sent = mine && this.parsed(`${this.key}:sent`)
    const m = mergeLists(sent && sameList(sent, theirs) ? sent : this.base(), mine ?? [], theirs, this.device(), thisYear())
    this.full = m.full
    if (m.full) {
      // neither list is touched: something would be cut off
      this.freshAt = null
      return
    }
    if (m.clash) this.clash = true
    this.keep(m.list, theirs)
    if (!extrasEmpty(m.extras)) this.put(`${this.key}:extras`, JSON.stringify(m.extras))
    if (this.unsent) this.send()
    else {
      this.failed = false
      clearTimeout(this.timer)
    }
  }

  private later() {
    clearTimeout(this.timer)
    if (this.views.size) this.timer = setTimeout(this.read, RETRY_MS)
  }
}

const syncs = new Map<string, OwnSync>()

/** The one for this account on this page. */
export function ownSync(accountId: string | null): OwnSync {
  const key = localKey(accountId)
  let s = syncs.get(key)
  if (!s) syncs.set(key, (s = new OwnSync(accountId)))
  return s
}

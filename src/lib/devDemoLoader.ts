/**
 * `?demo=1` on the dev server (T-0153): fills this browser's signed-out shelf with the demo
 * shelf and reloads without the parameter. Only ever called behind `import.meta.env.DEV`, so a
 * production build drops it and the demo with it; `dev` is checked here again all the same.
 * It writes only this browser's own signed-out storage, never an account or a server.
 */
import { creaturesKey } from '#/components/useCreatureChoices'
import { extrasEntry } from './extras'
import { POPUP_DEMO_KEY } from './popupBook'

export const SIGNED_OUT_SHELF_KEY = 'hannas-reading-list:v1'
/** the demo shelf from before a Predict your year preview (T-0253), back with ?preview=off */
export const PREDICT_SHELF_BACKUP_KEY = 'hrl-dev-preview:predict-shelf-backup'
/** her signed-out own challenges, where the extras entry (her dog among them) rides (D-0107) */
const OWN_LOCAL = 'hannas-reading-list:own-challenges:local'

/** Whether this page load asks for the demo shelf: only on the dev server, only with ?demo=1. */
export const demoRequested = (dev: boolean, search: string) => dev && new URLSearchParams(search).get('demo') === '1'

export async function loadDemoIfAsked(opts: {
  dev: boolean
  search: string
  storage: Pick<Storage, 'setItem'>
  today: string
  /** goes on without `demo` in the address */
  reload: (search: string) => void
}): Promise<boolean> {
  if (!demoRequested(opts.dev, opts.search)) return false
  const { demoShelf, demoCreatureLog, fillDemoPile } = await import('./devDemo')
  // &pile=full (T-0259): a full demo pile, to try the swap question
  const pileFull = new URLSearchParams(opts.search).get('pile') === 'full'
  const write = () => {
    const shelf = demoShelf(opts.today)
    opts.storage.setItem(SIGNED_OUT_SHELF_KEY, JSON.stringify(pileFull ? fillDemoPile(shelf, opts.today) : shelf))
    opts.storage.setItem(creaturesKey(null), JSON.stringify(demoCreatureLog(opts.today)))
    // a demo dog (Hanna, 2 December: "there is no dog in the demo"): a made-up name, never hers.
    // Her dog lives in the signed-out extras; the demo device has met a dog called Biscuit.
    const dogExtras = { dog: { n: 'Biscuit' } }
    opts.storage.setItem(`${OWN_LOCAL}:extras`, JSON.stringify(dogExtras))
    opts.storage.setItem(OWN_LOCAL, JSON.stringify([extrasEntry(dogExtras, Number(opts.today.slice(0, 4)))]))
    // the Pop-up book starts a year earlier on the demo shelf, so its series grow over several seasons (T-0237)
    opts.storage.setItem(POPUP_DEMO_KEY, '1')
  }
  write()
  // the page may still save the shelf it loaded once more; write again just before leaving
  await new Promise((r) => setTimeout(r, 50))
  write()
  const params = new URLSearchParams(opts.search)
  params.delete('demo')
  params.delete('pile')
  const rest = params.toString()
  opts.reload(rest ? `?${rest}` : '')
  return true
}

/**
 * `?preview=darts-night` / `?preview=off` on the dev server (T-0153): puts the preview's darts
 * (or, with `?preview=holiday`, a holiday that is on today: holiday mode, 30 November 2026)
 * settings into this browser's signed-out extras (keeping the old ones), or, with
 * `?preview=holiday-over`, a holiday that has just ended (Packing's suitcase, T-0182), or gives them back,
 * then reloads without the parameter. The clock itself is set by previewClockScript().
 */
export async function applyPreviewIfAsked(opts: {
  dev: boolean
  search: string
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  reload: (search: string) => void
}): Promise<boolean> {
  if (!opts.dev) return false
  const params = new URLSearchParams(opts.search)
  const asked = params.get('preview')
  // 🔮 Predict your year (T-0253): July and December get the demo shelf made again for that day,
  // so the year has made-up reading; the demo shelf it replaces comes back with ?preview=off
  // 🛂 the passport previews (T-0255) the same way, with made-up places on the year's books
  if (asked === 'predict-july' || asked === 'predict-reveal' || asked === 'passport-jan' || asked === 'passport' || asked === 'passport-next') {
    const { predictDemoShelf } = await import('./predictYearDemo')
    const { passportDemoShelf, isPassportPreview } = await import('./passportDemo')
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const before = opts.storage.getItem(SIGNED_OUT_SHELF_KEY)
    let shelf: unknown = null
    try {
      shelf = JSON.parse(before ?? 'null')
    } catch {
      shelf = null
    }
    const next = isPassportPreview(asked) ? passportDemoShelf(shelf, today, asked) : predictDemoShelf(shelf, today, asked === 'predict-reveal')
    if (next) {
      if (opts.storage.getItem(PREDICT_SHELF_BACKUP_KEY) === null && before) opts.storage.setItem(PREDICT_SHELF_BACKUP_KEY, before)
      const value = JSON.stringify(next)
      opts.storage.setItem(SIGNED_OUT_SHELF_KEY, value)
      await new Promise((r) => setTimeout(r, 50))
      opts.storage.setItem(SIGNED_OUT_SHELF_KEY, value)
    }
    params.delete('preview')
    const rest = params.toString()
    opts.reload(rest ? `?${rest}` : '')
    return true
  }
  if (asked === 'off') {
    const shelfBackup = opts.storage.getItem(PREDICT_SHELF_BACKUP_KEY)
    if (shelfBackup !== null) {
      opts.storage.setItem(SIGNED_OUT_SHELF_KEY, shelfBackup)
      opts.storage.removeItem(PREDICT_SHELF_BACKUP_KEY)
    }
  }
  if (asked !== 'darts-night' && asked !== 'world-cup' && asked !== 'holiday' && asked !== 'holiday-over' && asked !== 'off') return false
  const { PREVIEW_BACKUP_KEY, PREVIEW_HOLIDAY_BACKUP_KEY, previewDarts, previewHoliday, previewHolidayOver, previewWorldCup } = await import('./devPreview')
  const { extrasFrom, listToSave } = await import('./extras')
  const { MAX_CHALLENGES } = await import('./ownChallenges')
  // her extras (darts settings among them) ride in one entry of her signed-out challenges list
  const key = 'hannas-reading-list:own-challenges:local'
  const parse = (k: string, fallback: unknown) => {
    try {
      return JSON.parse(opts.storage.getItem(k) ?? 'null') ?? fallback
    } catch {
      return fallback
    }
  }
  const list = parse(key, []) as Parameters<typeof extrasFrom>[0]
  const extras = extrasFrom(list, parse(`${key}:extras`, {}) as Parameters<typeof extrasFrom>[1], MAX_CHALLENGES)
  const year = new Date().getFullYear()
  /** the list to write; written twice, as the page that is still open may save its own copy once more (like the demo) */
  let next: unknown = null
  if (asked === 'darts-night') {
    if (opts.storage.getItem(PREVIEW_BACKUP_KEY) === null) opts.storage.setItem(PREVIEW_BACKUP_KEY, JSON.stringify(extras.darts ?? null))
    next = listToSave(list, { ...extras, darts: previewDarts(extras.darts ?? {}) }, year, MAX_CHALLENGES)
  } else if (asked === 'world-cup') {
    // the World Cup with her dog (3 Dec 2026): a World Cup window running now; the old darts settings kept for ?preview=off
    if (opts.storage.getItem(PREVIEW_BACKUP_KEY) === null) opts.storage.setItem(PREVIEW_BACKUP_KEY, JSON.stringify(extras.darts ?? null))
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    next = listToSave(list, { ...extras, darts: previewWorldCup(extras.darts ?? {}, today) }, year, MAX_CHALLENGES)
  } else if (asked === 'holiday') {
    // holiday mode (30 November 2026): a holiday that is on today; the old settings kept for ?preview=off
    if (opts.storage.getItem(PREVIEW_HOLIDAY_BACKUP_KEY) === null) opts.storage.setItem(PREVIEW_HOLIDAY_BACKUP_KEY, JSON.stringify(extras.holiday ?? null))
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    next = listToSave(list, { ...extras, holiday: previewHoliday(extras.holiday, today) }, year, MAX_CHALLENGES)
  } else if (asked === 'holiday-over') {
    // More Packing (T-0182): a holiday that ended on the newest day before today with a book
    // finished on it, so Packing's suitcase waits; the old settings kept for ?preview=off
    if (opts.storage.getItem(PREVIEW_HOLIDAY_BACKUP_KEY) === null) opts.storage.setItem(PREVIEW_HOLIDAY_BACKUP_KEY, JSON.stringify(extras.holiday ?? null))
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const { holidayFinished } = await import('./holiday')
    const shelf = parse(SIGNED_OUT_SHELF_KEY, []) as Parameters<typeof holidayFinished>[1]
    const days = [...new Set((Array.isArray(shelf) ? shelf : []).flatMap((b) => b?.finished ?? []).filter((x) => typeof x === 'string' && x < today))].sort().reverse()
    const last = days.find((day) => holidayFinished(previewHolidayOver(undefined, day), shelf, today).length > 0) ?? days[0]
    if (last) next = listToSave(list, { ...extras, holiday: previewHolidayOver(extras.holiday, last) }, year, MAX_CHALLENGES)
  } else {
    const back = { ...extras }
    let changed = false
    const backup = opts.storage.getItem(PREVIEW_BACKUP_KEY)
    if (backup !== null) {
      const before = JSON.parse(backup)
      if (before) back.darts = before
      else delete back.darts
      opts.storage.removeItem(PREVIEW_BACKUP_KEY)
      changed = true
    }
    const holidayBackup = opts.storage.getItem(PREVIEW_HOLIDAY_BACKUP_KEY)
    if (holidayBackup !== null) {
      const before = JSON.parse(holidayBackup)
      if (before) back.holiday = before
      else delete back.holiday
      opts.storage.removeItem(PREVIEW_HOLIDAY_BACKUP_KEY)
      changed = true
    }
    if (changed) next = listToSave(list, back, year, MAX_CHALLENGES)
  }
  if (next !== null) {
    const value = JSON.stringify(next)
    opts.storage.setItem(key, value)
    // the open page (her dog, darts, a kept day) may still save the extras it loaded, which would
    // undo the preview before the reload: write again just before leaving (UX review, 30 November)
    await new Promise((r) => setTimeout(r, 50))
    opts.storage.setItem(key, value)
  }
  params.delete('preview')
  const rest = params.toString()
  opts.reload(rest ? `?${rest}` : '')
  return true
}

import type { Darts } from './darts/store'
import { setDartsDay } from './darts/store'
import type { Holiday } from './holidayStore'
import { DOG_DOINGS, SURPRISES, TREASURES, VISITORS } from './garden/gardenDay'
import type { DogDoing, GardenDay, Surprise, Treasure, Visitor } from './garden/gardenDay'
import { SEASONS } from './garden/seasons'
import type { Season } from './garden/seasons'
import { WEATHERS } from './garden/weather'
import type { GardenWeather } from './garden/weather'
import { addDaysIso } from './darts/ical'
import { HER, WORLD_CUP, decodeWindows, encodeWindows } from './darts/tournaments'
import type { WorldsFinal } from './darts/worldsFinal'
import { WORLDS_SEEN_KEYS } from './darts/worldsFinal'
import type { CandlePreview } from './paperLook'
import type { Constellation } from './stars/constellations'
import type { LitConstellation } from './stars/starSky'

/**
 * Dev-only previews for local testing (T-0153), like `?demo=1`: `?preview=darts-night` shows the
 * room on a darts day after 18:00 without Christmas, until `?preview=off`. Only ever used behind
 * `import.meta.env.DEV`; a production build holds none of it (devDemo.test.ts checks `dist/`).
 * It changes only this browser's own signed-out storage, never an account or a server.
 */

/** This browser's preview, kept until `?preview=off`. */
export const PREVIEW_KEY = 'hrl-dev-preview'
/** `?preview=candle` / `?preview=cream` (T-0275): the paper look by candlelight or by day, whatever the clock says. */
export const CANDLE_PREVIEW_KEY = 'hrl-dev-candle'

/** The candlelight preview kept in this browser; only read behind `import.meta.env.DEV`. */
export function candlePreview(): CandlePreview {
  try {
    const v = localStorage.getItem(CANDLE_PREVIEW_KEY)
    return v === 'candle' || v === 'cream' ? v : null
  } catch {
    return null
  }
}
/** The darts settings from before the preview, given back by `?preview=off`. */
export const PREVIEW_BACKUP_KEY = 'hrl-dev-preview:darts-backup'
/** A Thursday darts evening outside the Christmas season. */
export const DARTS_NIGHT_DAY = '2026-10-15'
export const DARTS_NIGHT_HOUR = 19
export const DARTS_NIGHT_MINUTE = 30

/** The darts settings for the preview: a game kicked off before that day, the look on, that day a darts day. */
export function previewDarts(d: Darts): Darts {
  const kicked = d.k && d.k <= DARTS_NIGHT_DAY ? d.k : '2026-09-01'
  return setDartsDay({ ...d, k: kicked, l: 1 }, DARTS_NIGHT_DAY, true, DARTS_NIGHT_DAY)
}

/**
 * The celebration days' previews (Hanna, 29 November 2026): `?preview=<name>` sets the page's clock
 * to that day in 2027 (time still runs), until `?preview=off`. The birthday previews keep today's
 * clock and lend a birthday instead: today (`birthday`, `dog-birthday`) or in 3 days
 * (`birthday-week`, for the birthday book). Nothing is written to her settings.
 */
export const CELEBRATION_PREVIEWS: Record<
  string,
  { at?: [number, number, number, number, number]; todayAt?: [number, number]; birthdayIn?: number; dogIn?: number }
> = {
  birthday: { birthdayIn: 0 },
  'birthday-week': { birthdayIn: 3 },
  'dog-birthday': { dogIn: 0 },
  valentine: { at: [2027, 2, 14, 10, 0] },
  'book-week': { at: [2027, 3, 13, 10, 0] },
  easter: { at: [2027, 3, 28, 10, 0] },
  'world-book-day': { at: [2027, 4, 23, 10, 0] },
  'kings-day': { at: [2027, 4, 27, 10, 0] },
  'mothers-day': { at: [2027, 5, 9, 10, 0] },
  'fathers-day': { at: [2027, 6, 20, 10, 0] },
  pride: { at: [2027, 6, 10, 10, 0] },
  'summer-start': { at: [2027, 6, 21, 10, 0] },
  'summer-holiday': { at: [2027, 7, 15, 10, 0] },
  kinderboekenweek: { at: [2027, 10, 6, 10, 0] },
  halloween: { at: [2027, 10, 30, 20, 30] },
  'autumn-cosy': { at: [2027, 11, 3, 19, 0] },
  sinterklaas: { at: [2027, 12, 5, 19, 0] },
  'sinterklaas-morning': { at: [2027, 12, 6, 9, 0] },
  // Sinterklaas extras (5 Dec 2026): a shoe evening (today counts as read), the morning after, and 5 December's present
  'sinterklaas-evening': { at: [2027, 11, 25, 19, 0] },
  'sinterklaas-shoe-morning': { at: [2027, 11, 26, 9, 0] },
  'sinterklaas-5dec': { at: [2027, 12, 5, 10, 0] },
  'winter-start': { at: [2027, 12, 21, 18, 0] },
  'new-years-eve': { at: [2027, 12, 31, 23, 30] },
  'new-year': { at: [2028, 1, 1, 10, 0] },
  // the New Year goal card (T-0174): 2 January 2027, so last year is 2026
  'fresh-start': { at: [2027, 1, 2, 10, 0] },
  // 🔮 Predict your year (T-0253): the January card, the 1 July sneak peek and the year story's reveal
  'predict-jan': { at: [2027, 1, 2, 10, 0] },
  'predict-july': { at: [2027, 7, 1, 10, 0] },
  'predict-reveal': { at: [2027, 12, 31, 10, 0] },
  // 🌙 Sleep read of the month (T-0258): the card for July with a year of picks, lone winners and moons; the first card (December 2026)
  'sleep-month': { at: [2027, 8, 2, 10, 0] },
  'sleep-month-jan': { at: [2027, 1, 2, 10, 0] },
  // 🛋️ the Reading nook (T-0254): opening day, May with 3 to pick, a full corner, and 3 January 2028
  'nook-empty': { at: [2027, 1, 1, 10, 0] },
  nook: { at: [2027, 5, 12, 10, 0] },
  'nook-full': { at: [2027, 12, 20, 10, 0] },
  'nook-next': { at: [2028, 1, 3, 10, 0] },
  // 🛏️ the granny blanket and the wool basket (T-0293): made-up books, from nothing to 412 squares
  'nook-blanket-first': { at: [2027, 1, 5, 10, 0] },
  'nook-blanket-one': { at: [2027, 1, 20, 10, 0] },
  'nook-blanket-year': { at: [2027, 9, 20, 10, 0] },
  'nook-blanket-full': { at: [2027, 12, 20, 10, 0] },
  'nook-blanket-january': { at: [2027, 1, 3, 10, 0] },
  'nook-blanket-all': { at: [2027, 10, 10, 10, 0] },
  'nook-blanket-dog': { at: [2027, 9, 20, 10, 0] },
  // 🧵 the Night page's crocheted sheep quilt (T-0302, nightQuiltDemo.ts): eleven months, every kind of sheep, January
  'night-quilt': { at: [2027, 12, 30, 22, 0] },
  'night-quilt-kinds': { at: [2027, 12, 30, 22, 0] },
  'night-quilt-january': { at: [2027, 1, 20, 22, 0] },
  // 🍭 the Sweet shop (T-0265): today, with made-up jars this year and before, or an empty year
  sweets: { todayAt: [12, 0] },
  'sweets-empty': { todayAt: [12, 0] },
  'sweets-many': { todayAt: [12, 0] },
  // 🧁 the Macarons page (T-0266): today, with made-up macarons this year and before, a big year or an empty year
  macarons: { todayAt: [12, 0] },
  'macarons-28': { todayAt: [12, 0] },
  'macarons-big': { todayAt: [12, 0] },
  'macarons-100': { todayAt: [12, 0] },
  'macarons-empty': { todayAt: [12, 0] },
  // 🛂 the reading passport (T-0255): 1 Jan 2027 (empty), 15 Sep 2027 (7 countries) and 3 Jan 2028 (a new passport)
  'passport-jan': { at: [2027, 1, 1, 10, 0] },
  passport: { at: [2027, 9, 15, 10, 0] },
  'passport-next': { at: [2028, 1, 3, 10, 0] },
  // year awards (2 Dec 2026): award night for this year's books
  'award-night': { at: [2026, 12, 21, 19, 0] },
  // the first day of each season (Hanna, 5 Dec 2026): the book room, the window and the dashboard's accent switch
  'season-spring': { at: [2027, 3, 1, 10, 0] },
  'season-summer': { at: [2027, 6, 1, 10, 0] },
  'season-autumn': { at: [2027, 9, 1, 10, 0] },
  'season-winter': { at: [2027, 12, 1, 10, 0] },
  // the dashboard's morning and evening view (2 Dec 2026): today, at 08:00 or 20:00
  morning: { todayAt: [8, 0] },
  evening: { todayAt: [20, 0] },
  // bedtime in the room (T-0226): today at 21:30; `bedtime-read` also puts her latest sleep read on the pillow
  bedtime: { todayAt: [21, 30] },
  'bedtime-read': { todayAt: [21, 30] },
  // Christmas in darts (T-0203): today, with the Christmas hats and the Christmas break sign
  'christmas-darts': { todayAt: [19, 0] },
  // New Year's Eve's countdown (T-0204): 31 December 2027 in the evening
  nye: { at: [2027, 12, 31, 21, 48] },
}

/**
 * The inline script the dev page runs before anything else: it keeps `?preview=` in this browser
 * and, while the darts-night preview is on, sets the page's clock to that evening (time still runs).
 * A function, so a production build, which never calls it, drops it.
 */
export const previewClockScript = () => `(function(){try{var V=new URLSearchParams(location.search).get('village');if(V==='off')localStorage.removeItem('hrl-dev-village');else if(V)localStorage.setItem('hrl-dev-village',V)}catch(e){}})();(function(){try{var D=new URLSearchParams(location.search).get('villageDay');if(D==='off')localStorage.removeItem('hrl-dev-village-day');else if(D)localStorage.setItem('hrl-dev-village-day',D)}catch(e){}})();(function(){try{var G=new URLSearchParams(location.search).get('garden');if(G==='off')localStorage.removeItem(${JSON.stringify(GARDEN_PREVIEW_KEY)});else if(G)localStorage.setItem(${JSON.stringify(GARDEN_PREVIEW_KEY)},G)}catch(e){}})();(function(){try{var W=new URLSearchParams(location.search).get('worlds');if(!W)return;${JSON.stringify(WORLDS_SEEN_KEYS)}.forEach(function(k){localStorage.removeItem(k)});if(W==='off')localStorage.removeItem(${JSON.stringify(WORLDS_PREVIEW_KEY)});else localStorage.setItem(${JSON.stringify(WORLDS_PREVIEW_KEY)},W)}catch(e){}})();(function(){try{var K=${JSON.stringify(PREVIEW_KEY)},C=${JSON.stringify(CANDLE_PREVIEW_KEY)};var M=${JSON.stringify(CELEBRATION_PREVIEWS)};var q=new URLSearchParams(location.search).get('preview');
if(q==='darts-night'||(q&&M[q]))localStorage.setItem(K,q);if(q==='off'){localStorage.removeItem(K);localStorage.removeItem(C)}if(q==='candle'||q==='cream')localStorage.setItem(C,q);
var p=localStorage.getItem(K),R=Date,t;
if(p==='darts-night')t=[${+DARTS_NIGHT_DAY.slice(0, 4)},${+DARTS_NIGHT_DAY.slice(5, 7)},${+DARTS_NIGHT_DAY.slice(8, 10)},${DARTS_NIGHT_HOUR},${DARTS_NIGHT_MINUTE}];
else if(p&&M[p]){var m=M[p];if(m.todayAt){var d0=new R();t=[d0.getFullYear(),d0.getMonth()+1,d0.getDate(),m.todayAt[0],m.todayAt[1]]}else if(!m.at){var n=m.birthdayIn!=null?m.birthdayIn:m.dogIn,d=new R(R.now()+n*864e5),s=('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
if(m.birthdayIn!=null)window.__hrlPreviewBirthday=s;else window.__hrlPreviewDogBirthday=s;window.__hrlDevPreview=p;return}else t=m.at}else return;
var off=new R(t[0],t[1]-1,t[2],t[3],t[4]).getTime()-R.now();
var P=function(){var a=[].slice.call(arguments);if(!(this instanceof P))return new R(R.now()+off).toString();return a.length?new (Function.prototype.bind.apply(R,[null].concat(a)))():new R(R.now()+off)};
P.prototype=R.prototype;P.now=function(){return R.now()+off};P.parse=R.parse;P.UTC=R.UTC;window.Date=P;window.__hrlDevPreview=p}catch(e){}})()`

/**
 * `?garden=<what>` (Garden part 2, 2 Dec 2026): today's garden shows that surprise, visitor or dog's
 * doing instead of the day's own, until `?garden=off`. Several at once with commas:
 * `?garden=rainbow,fox`, `?garden=dig-key`, `?garden=walk`. Only this browser; nothing is saved
 * anywhere else. `?garden=quiet` shows a day with nothing new, and `?garden=winter,night,rain` another
 * season, hour or weather (T-0289).
 */
export const GARDEN_PREVIEW_KEY = 'hrl-dev-garden'

/** The season, the weather and the hour the preview asks for: `?garden=winter,night,rain` (D-0156). */
export function gardenLookOf(q: string | null): { season?: Season; weather?: GardenWeather; night?: boolean } {
  const parts = (q ?? '').split(',').map((s) => s.trim())
  const season = SEASONS.find((s) => parts.includes(s))
  const weather = WEATHERS.find((w) => parts.includes(w))
  return { ...(season && { season }), ...(weather && { weather }), ...(parts.includes('night') ? { night: true } : parts.includes('day') ? { night: false } : {}) }
}
/** The same, from what this browser kept. */
export function gardenLook() {
  try {
    return gardenLookOf(localStorage.getItem(GARDEN_PREVIEW_KEY))
  } catch {
    return {}
  }
}

/** Today's garden with the preview's pieces put in. */
export function gardenPreviewOf(q: string | null, base: GardenDay, dog: boolean): GardenDay {
  if (!q) return base
  const out: GardenDay = { ...base }
  for (const part of q.split(',').map((s) => s.trim())) {
    if (part === 'quiet') Object.assign(out, { surprise: null, visitor: null, dog: dog ? 'rest' : null, treasure: null })
    else if (SURPRISES.includes(part as Surprise)) out.surprise = part as Surprise
    else if (VISITORS.includes(part as Visitor)) {
      out.visitor = part as Visitor
      if (dog) Object.assign(out, { dog: 'greet', treasure: null })
    } else if (dog && part.startsWith('dig')) {
      const t = part.slice(4) as Treasure
      Object.assign(out, { dog: 'dig', treasure: TREASURES.includes(t) ? t : 'bone' })
    } else if (dog && DOG_DOINGS.includes(part as DogDoing)) Object.assign(out, { dog: part, treasure: null })
  }
  return out
}

/** The garden preview kept in this browser, put into today's garden. */
export function gardenPreview(base: GardenDay, dog: boolean): GardenDay {
  try {
    return gardenPreviewOf(localStorage.getItem(GARDEN_PREVIEW_KEY), base, dog)
  } catch {
    return base
  }
}

/**
 * `?preview=world-cup` (3 Dec 2026): a World Cup window that started 6 days ago and runs another
 * week, every day of it a darts day, so the pairs knock-out with her dog shows on the Darts tab
 * (with the demo's dog, `?demo=1`). Her old darts settings come back with `?preview=off`.
 */
export function previewWorldCup(d: Darts, today: string): Darts {
  // it starts today, so her first match is live on the Darts tab (the live scoreboard, T-0197)
  const start = today
  const end = addDaysIso(today, 12)
  const kicked = d.k && d.k <= start ? d.k : addDaysIso(today, -30)
  const windows = [...decodeWindows(d.t).filter((w) => w.code !== WORLD_CUP), { code: WORLD_CUP, start, end }]
  let next: Darts = { ...d, k: kicked, t: encodeWindows(windows) }
  for (let day = start; day <= end; day = addDaysIso(day, 1)) next = setDartsDay(next, day, true, day)
  return next
}

/**
 * `?worlds=final` / `won` / `rival` (3 Dec 2026): the Worlds final's big night shows today, as if
 * she were in the final (`final`: the big walk-on and the festive room), had just won it (`won`:
 * the celebration, the gold flight and the replay), or a rival had won it (`rival`: the replay
 * card), until `?worlds=off`. Only the look: nothing is saved and no game changes.
 */
export const WORLDS_PREVIEW_KEY = 'hrl-dev-worlds'

/** Today's Worlds final with the preview put in (`q` from WORLDS_PREVIEW_KEY). */
export function worldsPreviewOf(q: string | null, base: WorldsFinal | null, today: string): WorldsFinal | null {
  const at = { key: `preview-${q}`, year: today.slice(0, 4), days: [today] }
  if (q === 'final') return { ...at, opponent: 11, bigNight: true, result: null, celebrate: false, replay: false }
  if (q === 'won') return { ...at, opponent: 11, bigNight: false, result: { champion: HER, runnerUp: 11, champ: 412, runner: 377 }, celebrate: true, replay: true }
  if (q === 'rival') return { ...at, opponent: null, bigNight: false, result: { champion: 11, runnerUp: 23, champ: 298, runner: 265 }, celebrate: false, replay: true }
  return base
}

/** The Worlds preview kept in this browser, put into today's final. */
export function worldsPreview(base: WorldsFinal | null, today: string): WorldsFinal | null {
  try {
    return worldsPreviewOf(localStorage.getItem(WORLDS_PREVIEW_KEY), base, today)
  } catch {
    return base
  }
}

/** The holiday settings from before `?preview=holiday`, given back by `?preview=off`. */
export const PREVIEW_HOLIDAY_BACKUP_KEY = 'hrl-dev-preview:holiday-backup'

/**
 * `?preview=holiday` (holiday mode, 30 November 2026): a holiday that started two days ago and
 * runs another week, so the suitcase, the sunglasses, the gentler words and the holiday card all
 * show today. Her beach badges are kept.
 */
export function previewHoliday(h: Holiday | undefined, today: string): Holiday {
  const at = (n: number) => new Date(Date.parse(`${today}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
  return { ...(h?.w && { w: h.w }), f: at(-2), t: at(7), ...(h?.p && { p: h.p }) }
}

/**
 * `?preview=holiday-over` (More Packing, T-0182): a holiday of eight days that ended on `last`
 * (a day before today on which she finished a book, picked by the loader), so it is over and
 * Packing's holiday suitcase waits with the books she finished on it. Her beach badges are kept;
 * `?preview=off` gives her own holiday back.
 */
export function previewHolidayOver(h: Holiday | undefined, last: string): Holiday {
  return { ...(h?.w && { w: h.w }), f: addDaysIso(last, -7), t: last }
}

/**
 * `?preview=fullsky` and `?preview=fullsky-all` (Night page, 4 Dec 2026), for checking the
 * constellation figures and lines on the dev server: the Night scene's sky with every
 * constellation of this season finished, or every constellation of all four seasons at once,
 * each at its real place on one big sky. Read from the address only (nothing is kept or saved)
 * and only behind `import.meta.env.DEV`.
 */
export type NightSkyPreview = 'season' | 'all'

export function nightSkyPreviewOf(search: string): NightSkyPreview | null {
  const q = new URLSearchParams(search).get('preview')
  return q === 'fullsky' ? 'season' : q === 'fullsky-all' ? 'all' : null
}

/** Every star of these constellations lit on `day`: all lines and every figure drawn. */
export function fullSky(list: readonly Constellation[], day: string): LitConstellation[] {
  return list.map((c) => ({ c, nights: c.stars.map(() => day), doneOn: day, year: Number(day.slice(0, 4)) }))
}

/**
 * `?preview=season-story` (Hanna, 5 December 2026: SEASON STARTS AND ENDS): the season story card
 * shows in Waiting for you on any day, for the season before today's, even when it has been seen.
 * Read from the address only (nothing is kept or saved) and only behind `import.meta.env.DEV`.
 * The look itself switching on a season's first day shows with `?preview=season-spring`,
 * `season-summer`, `season-autumn` and `season-winter` (CELEBRATION_PREVIEWS: the page's clock on
 * that first day, until `?preview=off`).
 */
export const seasonStoryPreviewOf = (search: string): boolean => new URLSearchParams(search).get('preview') === 'season-story'

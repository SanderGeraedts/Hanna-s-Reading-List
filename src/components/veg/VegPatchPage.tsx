import { useEffect, useId, useMemo, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { PageBack } from '../PageBack'
import { useSecondTap } from '../useSecondTap'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { KINDS, MAX_BEDS, RECIPES } from '#/lib/veg/catalogue'
import type { Veg } from '#/lib/veg/store'
import { MAX_SOWN_AT } from '#/lib/veg/store'
import { NO_VEG_BONUS } from '#/lib/tree/choiceTree'
import type { VegBonus } from '#/lib/tree/choiceTree'
import {
  allCooked,
  bedLine,
  bedsOf,
  bedsOpen,
  canCook,
  celebrationDue,
  cook,
  countText,
  needsText,
  pagesReadInAll,
  pantry,
  moonBedOf,
  pick,
  pickMoon,
  raresPossible,
  recipesToNextBed,
  sawCelebration,
  seedBox,
  seedContext,
  sleepPagesInAll,
} from '#/lib/veg/patch'
import type { Bed } from '#/lib/veg/patch'
import { bedSeason } from '#/lib/veg/look'
import { sleepReadIds } from '#/lib/sleepSeries'
import { PlushFelt } from '../PlushFelt'
import { BedArt, DishArt, PantryArt, VegIcon } from './VegArt'

interface Props {
  books: Book[]
  /** her saved Veg patch (the `veg` extras key) */
  veg: Veg | undefined
  /** one change to it, made on it as it is at that moment */
  onChange?: (change: (now: Veg | undefined) => Veg | undefined) => void
  /** her saved extras have been read this visit: picking and cooking may save */
  canSave?: boolean
  today?: string
  /** what her 🌳 Choice tree gives the Veg patch (T-0190): growth, rare seeds, a seed kind, a harvest, a bed */
  bonus?: VegBonus
}

/**
 * The 🥕 Veg patch page (Hanna, 10 December 2026, T-0189): pages read grow surprise vegetables in
 * her beds (3 to start, one more for every 3 recipes cooked, up to 9). A ripe one sparkles until
 * she taps it into the pantry; a surprise seed is sown in its place. The cookbook's recipes use
 * the vegetables up and become felt recipe cards. Saved in the `veg` extras key.
 */
export function VegPatchPage({ books, veg, onChange, canSave = true, today = localDay(), bonus = NO_VEG_BONUS }: Props) {
  const felt = `veg-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  // the Choice tree's faster growing adds its pages to every bed (T-0190)
  const total = useMemo(() => Math.min(MAX_SOWN_AT, pagesReadInAll(books) + bonus.pages), [books, bonus.pages])
  const beds = bedsOf(veg, total, bonus)
  // the moonlit bed grows from her sleep reads' pages only (T-0225)
  const sleepTotal = useMemo(() => sleepPagesInAll(books, sleepReadIds(books)), [books])
  const moonBed = moonBedOf(veg, sleepTotal)
  const have = pantry(veg, bonus)
  const box = seedBox(veg, bonus)
  const toNext = recipesToNextBed(veg, bonus)
  const [said, setSaid] = useState<string | null>(null)
  const active = !!onChange && canSave
  // a double tap on Cook makes the dish once, also when the pantry has enough for two
  const secondTap = useSecondTap()
  // the beds wear the garden's season (T-0223); on the dev server ?season= previews another
  const [season, setSeason] = useState(() => bedSeason(today))
  useEffect(() => setSeason(bedSeason(today, location.search, import.meta.env.DEV && import.meta.env.MODE !== 'test')), [today])

  const pickBed = (index: number) => {
    const bed = beds[index]
    if (!active || bed?.stage !== 'ripe') return
    const ctx = seedContext(books, today)
    onChange!((now) => pick(now, index, total, ctx, bonus))
    setSaid(`You picked ${countText(bed.kind, bed.kind.yield)}! A surprise seed is sown in its place.`)
  }
  const pickMoonBed = () => {
    if (!active || moonBed.stage !== 'ripe') return
    onChange!((now) => pickMoon(now, sleepTotal))
    setSaid(`You picked ${countText(moonBed.kind, moonBed.kind.yield)} under the moon! A night seed is sown in its place.`)
  }
  const cookRecipe = (i: number, e: MouseEvent) => {
    if (secondTap(e) || !active || !canCook(veg, i, bonus)) return
    const opensBed = bedsOpen(cook(veg, i, bonus), bonus) > bedsOpen(veg, bonus)
    onChange!((now) => cook(now, i, bonus))
    setSaid(`${RECIPES[i].emoji} You cooked ${RECIPES[i].name}! Its card is in your cookbook.${opensBed ? ' A new bed is ready for planting.' : ''}`)
  }

  const bedItem = (b: Bed, onPick: () => void) => {
    const ripe = b.stage === 'ripe'
    const pct = Math.round((b.grown / b.needs) * 100)
    const name = b.moon ? 'The moonlit bed' : `Bed ${b.index + 1}`
    return (
      <li key={b.moon ? 'moon' : b.index} className={`veg-bed veg-${b.stage}${b.moon ? ' veg-moon' : ''}`} data-bed={b.moon ? 'moon' : b.index}>
        <button type="button" className="veg-bed-btn" disabled={!ripe || !active} onClick={onPick} aria-label={ripe ? `Pick the ${b.kind.many}` : `${name}: ${bedLine(b)}`}>
          <BedArt kind={b.kind} stage={b.stage} felt={felt} season={season} moon={b.moon} />
          {ripe && (
            <span className="veg-sparkles" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </button>
        {b.moon && <p className="veg-moon-name small-text">🌙 The moonlit bed</p>}
        <p className="small-text veg-bed-line">{bedLine(b)}</p>
        {!ripe && (
          <span className="veg-grow progress-bar" data-tint={b.moon ? 'iris' : undefined} aria-hidden="true">
            <span style={{ width: `${pct}%` } as CSSProperties} />
          </span>
        )}
      </li>
    )
  }

  const pantryRows = KINDS.map((kind, i) => ({ kind, n: have[i] })).filter((r) => r.n > 0)
  const done = allCooked(veg)
  const cookedCount = RECIPES.filter((_, i) => (veg?.c?.[i] ?? 0) > 0).length

  return (
    <div className="dashboard">
      <div className="veg-page">
        <svg className="veg-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <PlushFelt id={felt} />
          </defs>
        </svg>
        <PageBack />
        <header className="challenges-head">
          <h1>🥕 Veg patch</h1>
        </header>
        <p className="muted small-text veg-sum">
          {total === 0 ? 'Read a few pages and something will sprout.' : `Every page you read grows your beds: ${total} pages so far. Tap a sparkling vegetable to pick it.`}
        </p>

        <section className="dash-card veg-card" aria-labelledby="veg-beds-title">
          <h2 id="veg-beds-title">
            Your beds
          </h2>
          <p className="veg-line small-text" data-season={season}>
            {beds.length} {beds.length === 1 ? 'bed' : 'beds'} and the moonlit bed
            {toNext !== null ? ` · cook ${toNext} more ${toNext === 1 ? 'recipe' : 'recipes'} for another bed` : ` · all ${MAX_BEDS} beds open`}
          </p>
          <ul className="veg-beds">
            {beds.map((b) => bedItem(b, () => pickBed(b.index)))}
            {toNext !== null && (
              <li className="veg-bed veg-locked">
                <span className="veg-locked-plot" aria-hidden="true">
                  🔒
                </span>
                <p className="small-text veg-bed-line">
                  Cook {toNext} more {toNext === 1 ? 'recipe' : 'recipes'} to open this bed
                </p>
              </li>
            )}
            {bedItem(moonBed, pickMoonBed)}
          </ul>
          {said && (
            <p className="veg-said small-text" role="status">
              {said}
            </p>
          )}
          {!active && onChange && <p className="muted small-text">Loading your veg patch…</p>}
        </section>

        <section className="dash-card veg-card" aria-labelledby="veg-pantry-title">
          <h2 id="veg-pantry-title">
            Pantry
          </h2>
          {pantryRows.length === 0 ? (
            <p className="veg-line small-text">Empty for now. Pick something ripe and it goes in here.</p>
          ) : (
            <ul className="veg-pantry veg-shelf">
              {pantryRows.map(({ kind, n }) => (
                <li key={kind.id} className={`veg-jar${kind.rare ? ' rare' : ''}`} title={kind.many}>
                  <PantryArt kind={kind} n={n} felt={felt} />
                  <span className="veg-plank" aria-hidden="true" />
                  <span className="small-text veg-jar-count">{countText(kind, n)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="veg-line small-text">
            Seed box: {box.length} of {KINDS.filter((k) => !k.rare && !k.night).length} kinds.{' '}
            {raresPossible(veg) ? 'Rare seeds can turn up now, more often after a long reading day.' : 'Cook your first recipe and rare seeds can turn up too.'}
          </p>
        </section>

        <section className="dash-card veg-card" aria-labelledby="veg-book-title">
          <h2 id="veg-book-title">
            Cookbook
          </h2>
          <p className="veg-line small-text">
            {cookedCount} of {RECIPES.length} recipes cooked. Most recipes add new seeds to your seed box the first time you cook them.
          </p>
          {celebrationDue(veg) && (
            <div className="veg-party" role="status">
              <p>
                <strong>🎉 You cooked every recipe!</strong>
              </p>
              <button type="button" className="btn primary small" disabled={!active} onClick={() => active && onChange!((now) => sawCelebration(now))}>
                Hooray!
              </button>
            </div>
          )}
          {done && <p className="veg-note small-text">Ask Claude for new recipes, and your cookbook grows.</p>}
          <ul className="veg-recipes">
            {RECIPES.map((r, i) => {
              const times = veg?.c?.[i] ?? 0
              const ready = canCook(veg, i, bonus)
              const short = r.needs.filter(([k, n]) => have[k] < n).map(([k, n]) => `${have[k]}/${countText(KINDS[k], n)}`)
              return (
                <li
                  key={r.id}
                  className={`veg-recipe${times > 0 ? ' cooked' : ''}${r.special ? ' special' : ''}${r.night ? ' night' : ''}`}
                  style={{ '--veg-card': r.card } as CSSProperties}
                  data-recipe={r.id}
                >
                  <div className="veg-recipe-head">
                    <span className="veg-dish">
                      <DishArt recipe={r} felt={felt} />
                    </span>
                    <div className="veg-recipe-title">
                      <h3 className="veg-recipe-name">{r.name}</h3>
                      {r.night && <span className="veg-recipe-night small-text">🌙 Bedtime recipe</span>}
                      {times > 0 && <span className="veg-recipe-times small-text">{times === 1 ? 'cooked' : `cooked ${times}×`}</span>}
                    </div>
                  </div>
                  <ul className="veg-needs" aria-label={`Needs ${needsText(r)}`}>
                    {r.needs.map(([k, n]) => {
                      const kind = KINDS[k]
                      const growing = kind.rare || kind.night || box.includes(k)
                      return (
                        <li key={k} className={have[k] >= n ? 'enough' : ''}>
                          <VegIcon kind={kind} felt={felt} size={22} />
                          <span className="small-text">
                            {Math.min(have[k], n)}/{n} {n === 1 ? kind.one : kind.many}
                            {!growing && ' (not in your seed box yet)'}
                            {kind.night && have[k] < n && ' (from the moonlit bed)'}
                            {kind.rare && have[k] < n && (r.night ? ' (rare, from the moonlit bed)' : ' (rare)')}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  {r.unlocks.length > 0 && times === 0 && <p className="muted small-text veg-unlocks">Adds new seeds to your seed box.</p>}
                  {/* a cooked card only offers Cook again when the pantry has enough */}
                  {(times === 0 || ready) && (
                    <div className="veg-do">
                      <button
                        type="button"
                        className={`btn small veg-cook${ready ? ' primary' : ''}`}
                        aria-disabled={!ready || !active || undefined}
                        aria-describedby={ready ? undefined : `${felt}-short-${r.id}`}
                        onClick={(e) => cookRecipe(i, e)}
                      >
                        {times > 0 ? 'Cook again' : 'Cook'}
                      </button>
                      {!ready && (
                        <span className="muted small-text" id={`${felt}-short-${r.id}`}>
                          Not yet: {short.join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}

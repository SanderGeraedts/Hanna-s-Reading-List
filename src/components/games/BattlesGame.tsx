import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import {
  BOSS_PIECES,
  BRANCHES,
  COLOURS,
  FX,
  FoeName,
  foeName,
  GIFT,
  HAIRS,
  MAX_LEVEL,
  OUTFITS,
  SEASON,
  SKINS,
  blocked,
  buyOutfit,
  canReset,
  foeAt,
  heroOf,
  levelCost,
  levelUp,
  newBattles,
  phaseOf,
  playTurn,
  pointsEarned,
  pointsSpent,
  resetTree,
  startFight,
} from '#/lib/battles'
import type { Battles, Move } from '#/lib/battles'
import { Scene } from './BattlesArt'
import { useBattles } from './useBattles'

interface Props {
  books: readonly Book[]
  days: ReadonlySet<string>
  today: string
  accountId: string | null
}

const longDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** ⚔️ Bookish Battles (T-0228): her felt reader-hero, a creature a week, made stronger by her reading. */
export function BattlesGame({ books, days, today, accountId }: Props) {
  const [b, save] = useBattles(accountId)
  if (!b) return <ChooseHero onBegin={(look) => save(newBattles(today, look))} />
  return <Battle b={b} save={save} books={books} days={days} today={today} />
}

function ChooseHero({ onBegin }: { onBegin: (look: [number, number, number]) => void }) {
  const [look, setLook] = useState<[number, number, number]>([1, 1, 0])
  const set = (i: 0 | 1 | 2, v: number) => setLook((l) => Object.assign([...l], { [i]: v }) as [number, number, number])
  return (
    <div className="bb">
      <Scene b={{ h: look, lv: [0, 0, 0, 0], o: 0, n: 0 }} foe={null} mode="empty" label="Your felt reader-hero, waiting in a quiet clearing" />
      <section className="bb-panel">
        <h2>Make your hero</h2>
        <p className="small-text muted">You choose this once. What you buy with your points (a sword, a shield, a cloak…) shows on your hero later.</p>
        <div className="bb-pick" role="group" aria-label="Hair">
          <span className="bb-pick-label">Hair</span>
          {HAIRS.map((h, i) => (
            <button key={h} type="button" className="bb-chip" aria-pressed={look[0] === i} onClick={() => set(0, i)}>
              {h}
            </button>
          ))}
        </div>
        <div className="bb-pick" role="group" aria-label="Skin">
          <span className="bb-pick-label">Skin</span>
          {SKINS.map((c, i) => (
            <button key={c} type="button" className="bb-swatch" style={{ background: c }} aria-pressed={look[1] === i} aria-label={`Skin tone ${i + 1}`} onClick={() => set(1, i)} />
          ))}
        </div>
        <div className="bb-pick" role="group" aria-label="Favourite colour">
          <span className="bb-pick-label">Colour</span>
          {COLOURS.map((c, i) => (
            <button key={c} type="button" className="bb-swatch" style={{ background: c }} aria-pressed={look[2] === i} aria-label={`Colour ${i + 1}`} onClick={() => set(2, i)} />
          ))}
        </div>
        <p className="small-text">Your reading so far gives you a welcome gift of {GIFT} points. From today, every reading day brings 1 more, a finished book 3 and a finished series 10.</p>
        <button type="button" className="btn primary" onClick={() => onBegin(look)}>
          Begin
        </button>
      </section>
    </div>
  )
}

const MOVES: Array<{ move: Move; label: string; what: string }> = [
  { move: 'attack', label: '🔖 Attack', what: 'a swish of your bookmark sword' },
  { move: 'defend', label: '📕 Defend', what: 'halves a hit and blows a trick away' },
  { move: 'twist', label: '🪶 Plot twist', what: 'a spell: the creature gets confused' },
  { move: 'cliff', label: '🪶 Cliffhanger', what: 'a spell: it skips a turn' },
  { move: 'tea', label: '🫖 Tea and biscuits', what: 'heal, once per fight' },
  { move: 'helper', label: '🐶 Call your dog', what: 'a helper, once per fight' },
]

function Battle({ b, save, books, days, today }: { b: Battles; save: (b: Battles) => void; books: readonly Book[]; days: ReadonlySet<string>; today: string }) {
  const [said, setSaid] = useState<{ lines: string[]; outcome?: 'won' | 'lost' } | null>(null)
  const [hit, setHit] = useState<{ who: 'hero' | 'foe'; key: number } | undefined>()
  const [confirmReset, setConfirmReset] = useState(false)
  const earned = useMemo(() => pointsEarned(books, days, b.st), [books, days, b.st])
  const left = earned - pointsSpent(b)
  const phase = phaseOf(b, today)
  const hero = heroOf(b)
  const foe = foeAt(phase === 'waiting' || phase === 'season' ? b.n - 1 : b.n)
  const f = b.f

  const play = (move: Move) => {
    const warned = !!(f && f.e & FX.warn)
    const r = playTurn(b, move, today)
    if (r.b === b) return
    const next = move === 'defend' && warned ? { ...r.b, hi: 1 as const } : r.b
    save(next)
    setSaid({ lines: r.lines, outcome: r.outcome })
    const struck = r.lines.some((l) => /hits for|SLAM|splash|nibble \(/.test(l))
    setHit({ who: struck ? 'hero' : 'foe', key: Date.now() })
  }

  const mode = phase === 'resting' ? 'resting' : phase === 'fight' || phase === 'ready' ? 'fight' : phase === 'waiting' || phase === 'season' ? 'friend' : 'empty'
  const label =
    phase === 'fight' && f
      ? `Your hero (${f.h} of ${hero.hp} health) faces ${foe.name} (${f.c} of ${foe.hp} health)`
      : phase === 'resting'
        ? 'Your hero sleeps under a felt blanket'
        : phase === 'ready'
          ? `${foe.name} is waiting for you`
          : `Your hero with ${foe.name}, now a friend`

  return (
    <div className="bb">
      <Scene b={b} foe={foe} mode={mode} label={label} hit={hit} cross={!!(f && f.e & FX.phase2)} />

      {f && (
        <div className="bb-panel bb-bars">
          <Bar who="You" now={f.h} max={hero.hp} tone="hero" />
          <Bar who={foe.name + (foe.boss ? ' (boss)' : '')} now={f.c} max={foe.hp} tone="foe" />
        </div>
      )}

      <section className="bb-panel" aria-live="polite">
        {phase === 'fight' && f && (
          <>
            <ul className="bb-log">
              {(said && !said.outcome ? said.lines : f.l).map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
            {f.e & FX.warn ? <p className="bb-warn">{b.hi ? 'A trick is coming.' : 'A trick is coming. Tip: Defend now and it blows away.'}</p> : null}
            <Moves b={b} onMove={play} />
          </>
        )}
        {phase !== 'fight' && said?.outcome && (
          <ul className="bb-log">
            {said.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
        {phase === 'ready' && (
          <>
            <h2>
              Creature {b.n + 1} of {SEASON}: {foe.name}
              {foe.boss ? ' (boss)' : ''}
            </h2>
            <p className="small-text muted">
              “{foe.line}” {foe.boss ? 'A boss changes its trick halfway.' : 'It has one trick: watch for its warning.'}
            </p>
            <button type="button" className="btn primary" onClick={() => (setSaid(null), save(startFight(b, today)))}>
              Meet the {foe.boss ? foe.name : foe.name.toLowerCase()}
            </button>
          </>
        )}
        {phase === 'resting' && (
          <>
            <h2>Resting until tomorrow</h2>
            <p className="small-text muted">Your hero is tucked up with a cup of tea. Nothing is lost: {foeName(foe)} waits for you, and your reading today may bring new points.</p>
          </>
        )}
        {phase === 'waiting' && (
          <>
            <h2>{FoeName(foe)} is your friend now</h2>
            <p className="small-text muted">The next creature arrives on {longDay(b.w)}. Until then, read and spend your points.</p>
          </>
        )}
        {phase === 'season' && (
          <>
            <h2>🎉 Season one is complete!</h2>
            <p className="small-text muted">You befriended all {SEASON} creatures, even the Ink Kraken. A new season of creatures will follow.</p>
          </>
        )}
      </section>

      <HeroPanel b={b} left={left} earned={earned} save={save} today={today} confirmReset={confirmReset} setConfirmReset={setConfirmReset} />

      {import.meta.env.DEV && (
        <p className="small-text muted bb-dev">
          Dev only:{' '}
          <button type="button" className="btn small" onClick={() => (setSaid(null), save({ ...b, n: 9, w: today, f: undefined, r: undefined, at: Date.now() }))}>
            meet creature 10
          </button>{' '}
          <button type="button" className="btn small" onClick={() => (setSaid(null), save({ ...b, w: today, r: undefined, at: Date.now() }))}>
            skip the wait
          </button>
        </p>
      )}
    </div>
  )
}

function Bar({ who, now, max, tone }: { who: string; now: number; max: number; tone: 'hero' | 'foe' }) {
  const pct = Math.max(0, Math.min(100, (now / max) * 100))
  return (
    <div className={`bb-bar ${tone}`}>
      <span className="bb-bar-name">{who}</span>
      <span className="bb-bar-track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={now} aria-label={`${who}: ${now} of ${max} health`}>
        <span className="bb-bar-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="bb-bar-num">
        {now} / {max}
      </span>
    </div>
  )
}

function Moves({ b, onMove }: { b: Battles; onMove: (m: Move) => void }) {
  const f = b.f!
  if (f.e & FX.sneezed)
    return (
      <div className="bb-moves">
        <button type="button" className="bb-move" onClick={() => onMove('attack')}>
          <strong>Achoo…</strong>
          <span>you sneeze; your turn passes</span>
        </button>
      </div>
    )
  const hero = heroOf(b)
  const shown = MOVES.filter((m) => (m.move === 'twist' ? hero.twist : m.move === 'cliff' ? hero.cliff : m.move === 'tea' ? hero.tea > 0 : m.move === 'helper' ? hero.helper > 0 : true))
  return (
    <div className="bb-moves">
      {shown.map((m) => {
        const why = blocked(b, m.move)
        const what = m.move === 'attack' ? `${m.what}: ${hero.atk}` : m.move === 'tea' ? `heal ${hero.tea}, once per fight` : m.what
        return (
          <button key={m.move} type="button" className="bb-move" disabled={!!why} onClick={() => onMove(m.move)}>
            <strong>{m.label}</strong>
            <span>{why ? (why === 'recharging' ? 'recharging for a turn' : 'used this fight') : what}</span>
          </button>
        )
      })}
    </div>
  )
}

function HeroPanel({ b, left, earned, save, today, confirmReset, setConfirmReset }: { b: Battles; left: number; earned: number; save: (b: Battles) => void; today: string; confirmReset: boolean; setConfirmReset: (v: boolean) => void }) {
  const hero = heroOf(b)
  const fighting = !!b.f
  return (
    <section className="bb-panel bb-hero">
      <h2>Your hero</h2>
      <p className="bb-points">
        <strong>{left}</strong> {left === 1 ? 'point' : 'points'} to spend
      </p>
      <p className="small-text muted">
        A reading day brings 1 point, a finished book 3, a finished series 10. Health {hero.hp}, attack {hero.atk}, defence {hero.def}.
        {hero.pieces > 0 && ` Boss pieces: ${BOSS_PIECES.slice(0, hero.pieces).join(', ')}.`}
      </p>
      {fighting && <p className="small-text bb-note">Finish the fight first, then spend your points.</p>}
      <div className="bb-tree">
        {BRANCHES.map((br, i) => {
          const lv = b.lv[i]
          const cost = levelCost(lv + 1)
          const max = lv >= MAX_LEVEL
          return (
            <div key={br.id} className={`bb-branch ${br.id}`}>
              <strong>
                <span aria-hidden>{br.icon}</span> {br.name}
              </strong>
              <span className="small-text muted">{br.what}</span>
              <span className="bb-pips" role="img" aria-label={`Level ${lv} of ${MAX_LEVEL}`}>
                {Array.from({ length: MAX_LEVEL }, (_, k) => (
                  <span key={k} className={k < lv ? 'on' : undefined} />
                ))}
              </span>
              <span className="small-text">{unlockText(br.id, lv)}</span>
              <button type="button" className="btn small" disabled={max || fighting || cost > left} onClick={() => save(levelUp(b, i, earned))}>
                {max ? 'Full' : `Level ${lv + 1}: ${cost} points`}
              </button>
            </div>
          )
        })}
      </div>
      <h3>Outfits</h3>
      <div className="bb-outfits">
        {OUTFITS.map((o, i) => {
          const owned = !!(b.o & (1 << i))
          return (
            <button key={o.id} type="button" className="bb-outfit" aria-pressed={owned} disabled={owned || fighting || o.cost > left} onClick={() => save(buyOutfit(b, i, earned))}>
              <strong>{o.name}</strong>
              <span className="small-text">{owned ? 'Wearing it' : `${o.blurb} · ${o.cost} points`}</span>
            </button>
          )
        })}
      </div>
      <div className="bb-reset">
        {confirmReset ? (
          <>
            <span className="small-text">Take every point back and choose again? Free once a week.</span>{' '}
            <button type="button" className="btn small" onClick={() => (save(resetTree(b, today)), setConfirmReset(false))}>
              Yes, reset
            </button>{' '}
            <button type="button" className="btn small" onClick={() => setConfirmReset(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button type="button" className="btn small" disabled={!canReset(b, today)} onClick={() => setConfirmReset(true)}>
            Reset the tree (free once a week)
          </button>
        )}
      </div>
    </section>
  )
}

function unlockText(id: string, lv: number): string {
  if (id === 'mag') return lv >= 3 ? 'Plot twist and Cliffhanger' : lv >= 1 ? 'Plot twist; Cliffhanger at level 3' : 'Level 1: the Plot twist spell'
  if (id === 'heal') return lv >= 2 ? 'Tea and biscuits, and your dog' : lv >= 1 ? 'Tea and biscuits; your dog at level 2' : 'Level 1: tea and biscuits'
  if (id === 'atk') return lv ? `Hits for ${5 + 3 * lv}` : 'A paper bookmark: hits for 5'
  return lv ? `Takes ${2 * lv} less from a hit` : 'Level 1: a hardcover shield'
}

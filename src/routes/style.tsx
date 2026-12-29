import { ClientOnly, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Dialog, DialogFoot } from '#/components/Dialog'
import { StarRating } from '#/components/StarRating'
import { ACCENTS, ACCENT_OF, GAME_ACCENT } from '#/lib/look'
import type { Accent } from '#/lib/look'
import { CreaturesPreview } from '#/components/creatures/CreaturesPreview'

/**
 * The design system on one page (/style, not linked from the app): every
 * colour, text size, gap, corner and building block, so a change can be
 * judged in one place. The values themselves live at the top of styles.css.
 */
export const Route = createFileRoute('/style')({ component: StylePage })

const COLOURS: Array<[string, string]> = [
  ['--page', 'The page behind everything, one plain colour'],
  ['--page-title', 'The page’s own title'],
  ['--header-ink', 'Text straight on the page'],
  ['--header-muted', 'Helper text straight on the page'],
  ['--surface', 'Cards'],
  ['--surface-sunken', 'A well in a card'],
  ['--surface-raised', 'Fields, plain buttons'],
  ['--border', 'Lines'],
  ['--border-strong', 'Outlines of buttons and fields'],
  ['--text', 'Text: dark plum'],
  ['--muted', 'Helper text'],
  ['--title', 'Titles and numbers'],
  ['--accent', 'Links, ticks, focus'],
  ['--accent-soft', 'Wash behind what is chosen'],
  ['--button-fill', 'The main button'],
  ['--gold', 'Only what is special: stars, medals, done'],
  ['--warning', 'Behind, a reminder'],
  ['--danger', 'Remove, wrong'],
  ['--pill-bg', 'Round buttons on the page and over the room'],
  ['--veil', 'Over the page, behind a pop-up'],
]

/** One soft pastel per kind of card (data-tint, D-0149); lilac when in doubt. */
const PASTELS: Array<[string, string]> = [
  ['lilac', 'Reading, books, whatever is chosen'],
  ['pink', 'Goals; the best one in a chart'],
  ['mint', 'Challenges, letters'],
  ['blue', 'The year she compares with'],
  ['peach', 'Waiting for you'],
  ['butter', 'Treats'],
]
/** Who has which accent: "valley, macarons". */
const whoHas = (a: Accent) => [...Object.entries(ACCENT_OF), ...Object.entries(GAME_ACCENT).map(([g, x]) => [`game ${g}`, x] as const)].filter(([, x]) => x === a).map(([v]) => v).join(', ')

const SIZES: Array<[string, string]> = [
  ['--fs-tiny', 'Tiny: only in dense grids'],
  ['--fs-small', 'Small: helper text, chips, small buttons'],
  ['--fs-body', 'Normal: everything else'],
  ['--fs-large', 'Large: book titles in lists'],
  ['--fs-section', 'Section: headings between cards'],
  ['--fs-title', 'Title: card titles'],
  ['--fs-page', 'Page: the page’s own title'],
  ['--fs-number', '42'],
  ['--fs-number-big', '343'],
]
const ROUND = new Set(['--fs-section', '--fs-title', '--fs-page', '--fs-number', '--fs-number-big'])

const SPACES = ['--space-1', '--space-2', '--space-3', '--space-4', '--space-5', '--space-6', '--gap-cards', '--card-pad']
const RADII: Array<[string, string]> = [
  ['--radius-card', 'Cards, menus'],
  ['--radius-small', 'Fields, squares'],
  ['--radius-cover', 'Covers'],
  ['--radius-sheet', 'A sheet, its top only'],
  ['--radius-pill', 'Buttons, chips'],
]
const SHADOWS: Array<[string, string]> = [
  ['--shadow-card', 'Cards'],
  ['--shadow-float', 'What lies over the page'],
]

function StylePage() {
  const [pressed, setPressed] = useState(true)
  const [period, setPeriod] = useState('year')
  const [stars, setStars] = useState<number | undefined>(4.5)
  const [popup, setPopup] = useState(0)
  return (
    <main className="style-page">
      <h1>Design system</h1>
      <p className="muted">Light paper, lilac first (D-0149). Every normal page is built from these.</p>

      <section>
        <h2>Colours</h2>
        <div className="style-swatches">
          {COLOURS.map(([name, use]) => (
            <div key={name} className="style-swatch">
              <span style={{ background: `var(${name})` }} />
              <code>{name}</code>
              <small className="muted">{use}</small>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Pastels</h2>
        <p className="muted">One per kind of card. Each has an ink, a soft wash, and a fill with its edge for bars and chosen things.</p>
        <div className="style-swatches">
          {PASTELS.map(([name, use]) => (
            <div key={name} className="style-swatch">
              <span style={{ background: `var(--pastel-${name})` }} />
              <code>--pastel-{name}</code>
              <span style={{ background: `var(--pastel-${name}-soft)` }} />
              <code>--pastel-{name}-soft</code>
              <span style={{ background: `var(--fill-${name})`, borderColor: `var(--line-${name})` }} />
              <code>--fill-{name}, --line-{name}</code>
              <small className="muted">{use}</small>
            </div>
          ))}
          <div className="style-swatch">
            <span style={{ background: 'var(--fill-lilac)', color: 'var(--fill-ink)', display: 'grid', placeItems: 'center', fontWeight: 600 }}>Aa</span>
            <code>--fill-ink</code>
            <small className="muted">Text on a fill</small>
          </div>
        </div>
      </section>

      <section>
        <h2>Accents</h2>
        <p className="muted">One per world and game (data-accent, D-0152), in the same frame. The app itself is lilac.</p>
        <div className="style-blocks">
          {ACCENTS.map((a) => (
            <section key={a} className="dash-card" data-accent={a}>
              <h2>{a}</h2>
              <p className="muted small-text">{whoHas(a)}</p>
              <div className="chips">
                <button className="btn primary">Main</button>
                <button className="btn" aria-pressed="true">
                  Chosen
                </button>
              </div>
            </section>
          ))}
        </div>
      </section>

      <section>
        <h2>Text sizes</h2>
        {SIZES.map(([name, sample]) => (
          <p key={name} className="style-row">
            <code>{name}</code>
            <span style={{ fontSize: `var(${name})`, fontFamily: ROUND.has(name) ? 'var(--title-font)' : undefined }}>
              {sample}
            </span>
          </p>
        ))}
        <p className="style-row">
          <code>--title-font</code>
          <span style={{ fontFamily: 'var(--title-font)', fontSize: 'var(--fs-large)' }}>Round letters, for titles and numbers</span>
        </p>
        <p className="style-row">
          <code>--sans</code>
          <span>Inter, for everything else</span>
        </p>
      </section>

      <section>
        <h2>Spacing, corners and shadows</h2>
        <div className="style-spaces">
          {SPACES.map((name) => (
            <div key={name} className="style-row">
              <code>{name}</code>
              <span className="style-space" style={{ width: `var(${name})` }} />
            </div>
          ))}
        </div>
        <div className="style-radii">
          {RADII.map(([name, use]) => (
            <div key={name} className="style-radius" style={{ borderRadius: `var(${name})` }}>
              <code>{name}</code>
              <small className="muted">{use}</small>
            </div>
          ))}
          {SHADOWS.map(([name, use]) => (
            <div key={name} className="style-radius" style={{ borderRadius: 'var(--radius-card)', boxShadow: `var(${name})` }}>
              <code>{name}</code>
              <small className="muted">{use}</small>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Buttons</h2>
        <div className="chips">
          <button className="btn primary">Main</button>
          <button className="btn">Secondary</button>
          <button className="btn quiet">Quiet</button>
          <button className="btn" disabled>
            Disabled
          </button>
        </div>
        <div className="chips">
          <button className="btn small primary">Main, small</button>
          <button className="btn small">Secondary, small</button>
          <button className="btn small quiet">Quiet, small</button>
          <button className="link-btn">A link</button>
        </div>
      </section>

      <section>
        <h2>Chips, inputs, switches</h2>
        <div className="chips">
          <span className="chip">
            Fantasy <button aria-label="Remove">×</button>
          </span>
          <button className="format-chip" aria-pressed={pressed} onClick={() => setPressed(!pressed)}>
            Paperback
          </button>
          <button className="format-chip" aria-pressed={false}>
            Audiobook
          </button>
        </div>
        <input className="input" placeholder="An input" />
        <div className="segmented" role="group" aria-label="Period">
          {['month', 'year', 'all'].map((k) => (
            <button key={k} type="button" className={period === k ? 'active' : undefined} onClick={() => setPeriod(k)}>
              {k === 'all' ? 'All time' : k[0].toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" defaultChecked /> <span>A tick box</span>
        </label>
        <StarRating value={stars} onChange={setStars} size="large" />
      </section>

      <section>
        <h2>A block</h2>
        <div className="style-blocks">
          <section className="dash-card">
            <div className="dash-card-head">
              <h2>Books read</h2>
              <span className="muted small-text">This year</span>
            </div>
            <p className="big-number">
              <strong>42</strong> books
            </p>
            <p className="muted small-text">Helper text says what a block means, in the small size.</p>
            <div className="chips">
              <button className="btn small primary">Done</button>
              <button className="btn small">Skip</button>
            </div>
          </section>
          <section className="dash-card">
            <div className="dash-card-head">
              <h2>Warnings</h2>
            </div>
            <p style={{ color: 'var(--warning)' }}>13 of 26 · behind: 6.5 letters a month to go</p>
            <p style={{ color: 'var(--danger)' }}>Something went wrong.</p>
          </section>
        </div>
      </section>

      <section>
        <h2>A pop-up</h2>
        <p className="muted">Every pop-up has this frame (D-0151). The back button closes it too.</p>
        <button className="btn" onClick={() => setPopup(1)}>
          Open one
        </button>
        {popup > 0 && (
          <Dialog title={popup === 1 ? 'A pop-up' : 'A second step'} emoji="📖" size="small" onBack={popup === 2 ? () => setPopup(1) : undefined} backLabel="Back to the first step" onClose={() => setPopup(0)}>
            <p>Title at the left, × at the right. Only this part scrolls.</p>
            <DialogFoot>
              <button className="btn" onClick={() => setPopup(0)}>
                Cancel
              </button>
              <button className="btn primary" onClick={() => setPopup(popup === 1 ? 2 : 0)}>
                {popup === 1 ? 'Next' : 'Done'}
              </button>
            </DialogFoot>
          </Dialog>
        )}
      </section>

      <section className="style-creatures">
        <h2>Creatures</h2>
        <p className="small-text">
          The 20 book creatures (T-0027), turning slowly.
        </p>
        <ClientOnly fallback={<p className="small-text">Building the creatures…</p>}>
          <CreaturesPreview />
        </ClientOnly>
      </section>
    </main>
  )
}

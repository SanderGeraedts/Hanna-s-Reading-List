import { useState } from 'react'

/** The recordings' credits (T-0156 Design C1, D-0128 §5): the same list as `public/sounds/CREDITS.md`. */
export const SOUND_CREDITS = [
  { what: 'Birds by day', author: 'Wilfredor', source: 'https://commons.wikimedia.org/wiki/File:Birds_on_Vieux_Limoilou,_Qu%C3%A9bec_ville.wav' },
  { what: 'Summer evening', author: 'Shyamal', source: 'https://commons.wikimedia.org/wiki/File:Cicada_20200619.wav' },
  { what: 'Autumn rain', author: 'kvgarlic', source: 'https://commons.wikimedia.org/wiki/File:Light_Rain_Distant_Thunder_July_5th_2016.wav' },
] as const

export function SoundCredits() {
  const [open, setOpen] = useState(false)
  return (
    <div className="sound-credits">
      <button type="button" className="link-btn small-text" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="fold-mark" aria-hidden />
        Sound credits
      </button>
      {open && (
        <ul className="small-text muted">
          {SOUND_CREDITS.map((c) => (
            <li key={c.what}>
              {c.what}: {c.author}, CC0 ·{' '}
              <a href={c.source} target="_blank" rel="noreferrer">
                source
              </a>
            </li>
          ))}
          <li>Woodwinds and winter wind: made in the app</li>
        </ul>
      )}
    </div>
  )
}

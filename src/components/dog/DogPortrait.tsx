import { COAT_TRIM, DARTS_BANDANA, outfitOf } from '#/lib/dog/outfits'
import type { Worn } from '#/lib/dog/outfits'

/**
 * Her dog's small drawn portrait (T-0154 Design §4): a white-gold retriever's head and shoulders
 * with the lilac collar, in her colours. Used in her panels, on the bookshop order note and, in
 * part 2, on the postcards. Decorative: the words beside it carry the meaning. With an outfit
 * (3 December 2026) she wears it here too: a coat over her shoulders, a bandana on her collar.
 */
export function DogPortrait({
  colours,
  size = 56,
  heart = false,
  outfit,
}: {
  /** coat, feathering, nose & eyes */
  colours: readonly [string, string, string] | readonly string[]
  size?: number
  /** the Best-friend heart on the collar instead of the tag */
  heart?: boolean
  /** what she wears now (outfits.ts `wornOutfit`) */
  outfit?: Worn
}) {
  const [coat, feather, nose] = colours
  const neck = outfit?.darts ? DARTS_BANDANA.colour : outfit?.bandana
  const sweater = outfit?.coat === 'sweater'
  const coatMain = outfit?.coat ? outfitOf(sweater ? 'x' : 'r')!.colour : undefined
  return (
    <svg className="dog-portrait" width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      {/* shoulders and chest feathering */}
      <path d="M12 64 C12 48 20 42 32 42 C44 42 52 48 52 64 Z" fill={coat} />
      <path d="M24 64 C24 54 28 49 32 49 C36 49 40 54 40 64 Z" fill={feather} />
      {/* her coat over her shoulders: the raincoat with deeper hems and buttons, the sweater with stripes */}
      {coatMain && (
        <g data-outfit={outfit?.coat}>
          <path d="M12 64 C12 50 19 45 32 45 C45 45 52 50 52 64 Z" fill={coatMain} />
          <path d="M18.5 48.5 C24 45.6 40 45.6 45.5 48.5 L46.5 51 C40 48.3 24 48.3 17.5 51 Z" fill={sweater ? COAT_TRIM.xCuff : COAT_TRIM.r} />
          {sweater ? (
            <>
              <path d="M14.2 55 C24 52.5 40 52.5 49.8 55 L50.3 57 C40 54.5 24 54.5 13.7 57 Z" fill={COAT_TRIM.x} />
              <path d="M13 60 C24 58 40 58 51 60 L51.2 62 C40 60 24 60 12.8 62 Z" fill={COAT_TRIM.x} />
            </>
          ) : (
            <>
              <circle cx="32" cy="55" r="1.3" fill={COAT_TRIM.r} />
              <circle cx="32" cy="60" r="1.3" fill={COAT_TRIM.r} />
            </>
          )}
        </g>
      )}
      {/* a broad, rounded retriever head with a soft gold crown, and a medium muzzle (3 December 2026) */}
      <path d="M17.5 23 C17.5 12 24 7.5 32 7.5 C40 7.5 46.5 12 46.5 23 C46.5 31 42 37 32 38.5 C22 37 17.5 31 17.5 23 Z" fill={coat} />
      <path d="M22 14 C25 9.5 28.5 8.2 32 8.2 C35.5 8.2 39 9.5 42 14 C38.5 12.6 35.5 12.2 32 12.2 C28.5 12.2 25.5 12.6 22 14 Z" fill={coat} style={{ filter: 'brightness(0.94) saturate(1.6)' }} />
      <path d="M25 29 C25 25 28 23.5 32 23.5 C36 23.5 39 25 39 29 C39 33.5 36 36 32 36 C28 36 25 33.5 25 29 Z" fill={feather} />
      {/* the soft drop ears, set at eye level and lying against the cheeks, a touch more gold */}
      <path d="M19.5 18 C13 19.5 11 29 13.5 36 C15.5 39.5 19.5 38 21 33 C22 28 22 22 19.5 18 Z" fill={coat} style={{ filter: 'brightness(0.95) saturate(2.4)' }} />
      <path d="M44.5 18 C51 19.5 53 29 50.5 36 C48.5 39.5 44.5 38 43 33 C42 28 42 22 44.5 18 Z" fill={coat} style={{ filter: 'brightness(0.95) saturate(2.4)' }} />
      {/* kind dark almond eyes, their outer corners a little higher, each with a small light */}
      <ellipse cx="26.3" cy="21.5" rx="2.4" ry="1.65" transform="rotate(-12 26.3 21.5)" fill={nose} style={{ filter: 'brightness(0.6)' }} />
      <ellipse cx="37.7" cy="21.5" rx="2.4" ry="1.65" transform="rotate(12 37.7 21.5)" fill={nose} style={{ filter: 'brightness(0.6)' }} />
      <circle cx="26.9" cy="20.9" r="0.6" fill="#fff" opacity="0.85" />
      <circle cx="38.3" cy="20.9" r="0.6" fill="#fff" opacity="0.85" />
      {/* the dark nose leather and her mouth */}
      <path d="M28.6 27.4 C28.6 25.6 35.4 25.6 35.4 27.4 C35.4 29.6 33.2 30.8 32 30.8 C30.8 30.8 28.6 29.6 28.6 27.4 Z" fill={nose} style={{ filter: 'brightness(0.72)' }} />
      <path d="M32 30.8 L32 32.6 M29 33.4 C30.6 34.6 33.4 34.6 35 33.4" stroke={nose} strokeWidth="0.9" fill="none" strokeLinecap="round" style={{ filter: 'brightness(0.6)' }} />
      {/* the lilac collar (or the bandana's colour), with its tag or the gold heart, or the bandana */}
      <path d="M21 41 C27 45 37 45 43 41 L43 44.5 C37 48.5 27 48.5 21 44.5 Z" fill={neck ?? '#c8b1ee'} />
      {neck ? (
        <g data-outfit={outfit?.darts ? 'darts' : 'bandana'}>
          <path d="M23 45 C28 47.6 36 47.6 41 45 L32 57 Z" fill={neck} />
          {outfit?.darts && (
            <>
              <circle cx="32" cy="50" r="2.6" fill={DARTS_BANDANA.ring} />
              <circle cx="32" cy="50" r="1.1" fill={DARTS_BANDANA.bull} />
            </>
          )}
        </g>
      ) : heart ? (
        <path d="M32 54 C27 50 28.5 47 30.5 47 C31.4 47 32 48 32 48 C32 48 32.6 47 33.5 47 C35.5 47 37 50 32 54 Z" fill="#e2b53c" />
      ) : (
        <circle cx="32" cy="49.5" r="2.4" fill="#e9dcc0" stroke="#b8a37a" strokeWidth="0.6" />
      )}
    </svg>
  )
}

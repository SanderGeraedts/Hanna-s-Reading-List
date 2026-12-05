import { COAT_TRIM, DARTS_BANDANA, outfitOf } from '#/lib/dog/outfits'
import type { Worn } from '#/lib/dog/outfits'

/**
 * Her dog's small drawn portrait (T-0154 Design §4), drawn as the felt toy she is in the room
 * (Hanna, 5 December 2026): a big round white-gold head with a soft gold crown, big glossy black
 * eyes with a light, a cream lower face and short muzzle, a small rounded nose and a tiny stitched
 * smile, floppy apricot ears, a fluffy cream chest and the lilac collar, in her colours. Used in
 * her panels, on the bookshop order note and on the postcards. Decorative: the words beside it
 * carry the meaning. With an outfit (3 December 2026) she wears it here too: a coat up to her
 * collar, a bandana on her collar; and the Piet cap and the concert bow tie (5 December 2026).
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
  const neck = outfit?.bowTie ? undefined : outfit?.darts ? DARTS_BANDANA.colour : outfit?.bandana
  const sweater = outfit?.coat === 'sweater'
  const coatMain = outfit?.coat ? outfitOf(sweater ? 'x' : 'r')!.colour : undefined
  const trim = sweater ? COAT_TRIM.xCuff : COAT_TRIM.r
  // the felt's gold and apricot, from her own coat colour (as the 3D dog's)
  const gold = { filter: 'saturate(1.7) brightness(0.96)' }
  const apricot = { filter: 'saturate(2) brightness(0.92)' }
  const dark = { filter: 'brightness(0.5)' }
  return (
    <svg className="dog-portrait" width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      {/* her round felt body and the fluffy cream chest */}
      <ellipse cx="32" cy="62" rx="19" ry="15" fill={coat} />
      <ellipse cx="32" cy="54" rx="9.5" ry="7.5" fill={feather} />
      {/* her coat: over her shoulders and chest up to a turned-up collar under her own collar */}
      {coatMain && (
        <g data-outfit={outfit?.coat}>
          <path d="M12.5 64 C12.5 53 18 47.5 24 46 C28 47.6 36 47.6 40 46 C46 47.5 51.5 53 51.5 64 Z" fill={coatMain} />
          <path d="M22.5 44.6 C27 47.4 37 47.4 41.5 44.6 L42.6 48 C37 51.2 27 51.2 21.4 48 Z" fill={trim} />
          {sweater ? (
            <>
              <path d="M14.4 55.5 C24 53.3 40 53.3 49.6 55.5 L50.1 57.6 C40 55.4 24 55.4 13.9 57.6 Z" fill={COAT_TRIM.x} />
              <path d="M13.1 60.4 C24 58.6 40 58.6 50.9 60.4 L51.1 62.4 C40 60.6 24 60.6 12.9 62.4 Z" fill={COAT_TRIM.x} />
            </>
          ) : (
            <>
              <circle cx="32" cy="55" r="1.4" fill={trim} />
              <circle cx="32" cy="60.5" r="1.4" fill={trim} />
            </>
          )}
        </g>
      )}
      {/* the lilac collar (or the bandana's colour) */}
      <path d="M20.5 42.6 C26 46.2 38 46.2 43.5 42.6 L43.5 45.4 C38 49 26 49 20.5 45.4 Z" fill={neck ?? '#c8b1ee'} />
      {/* soft floppy ears hanging at the sides of her head, a warmer apricot */}
      <ellipse cx="13.6" cy="28.5" rx="5.2" ry="10.2" transform="rotate(14 13.6 28.5)" fill={coat} style={apricot} />
      <ellipse cx="50.4" cy="28.5" rx="5.2" ry="10.2" transform="rotate(-14 50.4 28.5)" fill={coat} style={apricot} />
      {/* the big round felt head, with a soft gold crown */}
      <circle cx="32" cy="25" r="18.5" fill={coat} />
      <path d="M16.2 19.5 C18.5 11 24.5 6.6 32 6.6 C39.5 6.6 45.5 11 47.8 19.5 C43 15.6 38 14.2 32 14.2 C26 14.2 21 15.6 16.2 19.5 Z" fill={coat} style={gold} />
      {/* the felt's soft light on the top of her head */}
      <ellipse cx="25.5" cy="14.5" rx="7.5" ry="4.2" transform="rotate(-20 25.5 14.5)" fill="#fff" opacity="0.3" />
      {/* the cream lower face, nearly as wide as her head, and the short round muzzle */}
      <ellipse cx="32" cy="33" rx="15" ry="8.6" fill={feather} />
      <ellipse cx="32" cy="33.4" rx="6.6" ry="5" fill={feather} stroke={coat} strokeWidth="0.5" style={{ filter: 'brightness(1.02)' }} />
      {/* big glossy black bead eyes, each with a white light toward the nose */}
      <circle cx="23.6" cy="25" r="4.3" fill="#17110f" />
      <circle cx="40.4" cy="25" r="4.3" fill="#17110f" />
      <circle cx="25" cy="23.4" r="1.45" fill="#fff" />
      <circle cx="39" cy="23.4" r="1.45" fill="#fff" />
      <circle cx="22.4" cy="26.6" r="0.6" fill="#fff" opacity="0.7" />
      <circle cx="41.6" cy="26.6" r="0.6" fill="#fff" opacity="0.7" />
      {/* the small rounded nose and the tiny stitched smile */}
      <ellipse cx="32" cy="31" rx="2.7" ry="1.95" fill={nose} style={dark} />
      <path d="M32 32.9 L32 34.4 M29.4 34.2 Q30.7 36.3 32 34.4 Q33.3 36.3 34.6 34.2" stroke={nose} strokeWidth="0.8" fill="none" strokeLinecap="round" strokeLinejoin="round" style={dark} />
      {/* the bow tie on concert days, the bandana, the gold heart or the tag */}
      {outfit?.bowTie ? (
        <g data-day="bowTie" fill="#26212b">
          <path d="M32 47.4 L26.6 44.8 C25.6 44.4 25 45 25 46 L25 49.2 C25 50.2 25.6 50.8 26.6 50.4 Z" />
          <path d="M32 47.4 L37.4 44.8 C38.4 44.4 39 45 39 46 L39 49.2 C39 50.2 38.4 50.8 37.4 50.4 Z" />
          <circle cx="32" cy="47.6" r="1.7" />
        </g>
      ) : neck ? (
        <g data-outfit={outfit?.darts ? 'darts' : 'bandana'}>
          <path d="M22.5 45 C28 47.8 36 47.8 41.5 45 L32 57 Z" fill={neck} />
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
        <circle cx="32" cy="49.6" r="2.4" fill="#efe9f8" stroke="#b8acc9" strokeWidth="0.6" />
      )}
      {/* the purple Piet cap on 5 December, tipped to one side, with its gold band and a white feather */}
      {outfit?.pietCap && (
        <g data-day="pietCap">
          <path d="M40.5 10 C44 5.4 48 2.4 52.6 1.4 C50.6 4.6 46.6 8.4 42.4 11.2 Z" fill="#fffaf0" stroke="#c9bca8" strokeWidth="0.4" />
          <ellipse cx="33" cy="10" rx="13.5" ry="5" transform="rotate(-8 33 10)" fill="#7b5ea7" />
          <path d="M21.4 12.8 C27 14.8 38 13.8 44.4 10.8 L44.8 12.6 C38.6 15.8 27 16.8 21.2 14.6 Z" fill="#f5d76e" />
        </g>
      )}
    </svg>
  )
}

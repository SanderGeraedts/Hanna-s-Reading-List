/**
 * Her dog's small drawn portrait (T-0154 Design §4): a white-gold retriever's head and shoulders
 * with the lilac collar, in her colours. Used in her panels, on the bookshop order note and, in
 * part 2, on the postcards. Decorative: the words beside it carry the meaning.
 */
export function DogPortrait({
  colours,
  size = 56,
  heart = false,
}: {
  /** coat, feathering, nose & eyes */
  colours: readonly [string, string, string] | readonly string[]
  size?: number
  /** the Best-friend heart on the collar instead of the tag */
  heart?: boolean
}) {
  const [coat, feather, nose] = colours
  return (
    <svg className="dog-portrait" width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      {/* shoulders and chest feathering */}
      <path d="M12 64 C12 48 20 42 32 42 C44 42 52 48 52 64 Z" fill={coat} />
      <path d="M24 64 C24 54 28 49 32 49 C36 49 40 54 40 64 Z" fill={feather} />
      {/* the soft drop ears, a touch more gold */}
      <path d="M17 18 C10 22 9 34 13 40 C17 42 20 36 21 28 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
      <path d="M47 18 C54 22 55 34 51 40 C47 42 44 36 43 28 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
      {/* head and a gentle muzzle */}
      <path d="M20 22 C20 12 26 8 32 8 C38 8 44 12 44 22 C44 30 41 36 32 38 C23 36 20 30 20 22 Z" fill={coat} />
      <ellipse cx="32" cy="31" rx="7.5" ry="6" fill={feather} />
      {/* warm dark eyes and the black nose */}
      <ellipse cx="26.5" cy="22" rx="2" ry="2.2" fill={nose} />
      <ellipse cx="37.5" cy="22" rx="2" ry="2.2" fill={nose} />
      <circle cx="27" cy="21.3" r="0.6" fill="#fff" opacity="0.8" />
      <circle cx="38" cy="21.3" r="0.6" fill="#fff" opacity="0.8" />
      <path d="M29 28 C29 26.5 35 26.5 35 28 C35 30 33 31 32 31 C31 31 29 30 29 28 Z" fill={nose} />
      <path d="M32 31 L32 33 M29.5 34 C31 35 33 35 34.5 34" stroke={nose} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      {/* the lilac collar, with its tag or the gold heart */}
      <path d="M21 41 C27 45 37 45 43 41 L43 44.5 C37 48.5 27 48.5 21 44.5 Z" fill="#c8b1ee" />
      {heart ? (
        <path d="M32 54 C27 50 28.5 47 30.5 47 C31.4 47 32 48 32 48 C32 48 32.6 47 33.5 47 C35.5 47 37 50 32 54 Z" fill="#e2b53c" />
      ) : (
        <circle cx="32" cy="49.5" r="2.4" fill="#e9dcc0" stroke="#b8a37a" strokeWidth="0.6" />
      )}
    </svg>
  )
}

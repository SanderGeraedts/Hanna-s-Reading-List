/**
 * The pages' look (D-0149, Hanna 28 December 2026): light paper, always lilac, with the font she
 * picks on ⚙️ Settings, kept on this device with the rest of the room (D-0022). The colours are the
 * tokens in styles.css. Until then a colour theme could be picked too; a theme still standing in a
 * saved room is ignored (cleanRoom).
 */

/**
 * The views that still have the walnut cards of before D-0149, as a whole (OldLook.tsx; the values
 * are styles.css, [data-look='walnut']). T-0292 takes the worlds off this list and T-0296 the games
 * and Darts; it only ever gets shorter (lookGuard.test.ts).
 */
export const OLD_LOOK_VIEWS = [
  // the worlds (T-0292)
  'popup',
  'creatures',
  'garden',
  'valley',
  'village',
  'aquarium',
  'tree',
  'night',
  'nook',
  'passport',
  'sweets',
  'macarons',
  // the games and Darts (T-0296); the bookshop opens over the dashboard and brings its own wrapper
  'games',
  'veg',
  'darts',
  'bracket',
] as const

export const hasOldLook = (view: string | null | undefined): boolean => OLD_LOOK_VIEWS.some((v) => v === view)

export type FontId = 'clean' | 'bookish' | 'round' | 'handwritten'

export interface FontInfo {
  id: FontId
  label: string
  /** the face shown in the picker's own button, so she sees it before choosing */
  sample: string
  /**
   * The Google Fonts stylesheet to load for it (free, no key), or none: Round titles is Nunito 800,
   * one small file of the app itself, over Inter. Only the chosen one is loaded.
   */
  href?: string
}

const GOOGLE = 'https://fonts.googleapis.com/css2?'

/** The fonts, in the order they stand on ⚙️ Settings. */
export const FONTS: readonly FontInfo[] = [
  { id: 'clean', label: 'Round titles', sample: "ui-rounded, 'Nunito Round', system-ui, sans-serif" },
  {
    id: 'bookish',
    label: 'Bookish serif',
    sample: "'Literata', Georgia, serif",
    href: `${GOOGLE}family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400&display=swap`,
  },
  {
    id: 'round',
    label: 'Round & friendly',
    sample: "'Nunito', system-ui, sans-serif",
    href: `${GOOGLE}family=Nunito:wght@400..700&display=swap`,
  },
  {
    // titles and headings only: the body stays in Inter, so longer text stays easy to read
    id: 'handwritten',
    label: 'Handwritten titles',
    sample: "'Patrick Hand', 'Comic Sans MS', cursive",
    href: `${GOOGLE}family=Patrick+Hand&display=swap`,
  },
]

export const DEFAULT_FONT: FontId = 'clean'

export const isFont = (v: unknown): v is FontId => typeof v === 'string' && FONTS.some((f) => f.id === v)

/** A saved font made safe: anything unknown is Round titles. */
export const cleanFont = (v: unknown): FontId => (isFont(v) ? v : DEFAULT_FONT)

/** The stylesheet a font needs, or none. */
export const fontHref = (font: FontId): string | undefined => FONTS.find((f) => f.id === font)?.href

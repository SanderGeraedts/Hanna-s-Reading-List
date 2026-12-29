/**
 * The pages' look (D-0149, Hanna 28 December 2026): light paper, always lilac, with the font she
 * picks on ⚙️ Settings, kept on this device with the rest of the room (D-0022). The colours are the
 * tokens in styles.css. Until then a colour theme could be picked too; a theme still standing in a
 * saved room is ignored (cleanRoom).
 */

/** The soft colours a world or a game can have (styles.css, data-accent); lilac is the app's own. */
export const ACCENTS = ['lilac', 'peach', 'blue', 'mint', 'pink', 'leaf', 'iris', 'teal', 'sand', 'orchid', 'coral'] as const
export type Accent = (typeof ACCENTS)[number]

/**
 * The one accent of every world and game (D-0152): its title, main button and chosen things. At most
 * two pages share one, never two in the same menu, never gold or butter (accents.test.ts). A new
 * world is one line here and no CSS of its own.
 */
export const ACCENT_OF = {
  valley: 'leaf',
  night: 'iris',
  nook: 'peach',
  passport: 'teal',
  village: 'sand',
  aquarium: 'blue',
  creatures: 'peach',
  garden: 'mint',
  tree: 'orchid',
  sweets: 'pink',
  macarons: 'leaf',
  popup: 'teal',
  games: 'lilac',
  veg: 'mint',
  darts: 'coral',
  // an old address of Darts, open on its bracket
  bracket: 'coral',
} as const satisfies Record<string, Accent>

/** The games that open inside 🎲 Games, and the bookshop, which opens over the dashboard. */
export const GAME_ACCENT = { garden: 'pink', pack: 'sand', bookshop: 'blue' } as const satisfies Record<string, Accent>

const at = <T extends object>(table: T, key: string): T[keyof T] | undefined => (Object.hasOwn(table, key) ? table[key as keyof T] : undefined)

/** The accent of the open page, or none on a normal one (which is lilac by itself). */
export const accentOf = (view: string | null | undefined, game?: string | null): Accent | undefined =>
  (view === 'games' && game && at(GAME_ACCENT, game)) || (view ? at(ACCENT_OF, view) : undefined)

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

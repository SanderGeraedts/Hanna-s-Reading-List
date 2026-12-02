import { seasonOf } from './garden/seasons'
import type { Season } from './garden/seasons'

/**
 * The pages' look (Hanna, grilled 29 November 2026; built 2 December): a colour theme and a
 * font, chosen in the 🎨 panel and kept on this device with the rest of the room (D-0022).
 * Nothing goes to the server.
 *
 * A theme is a set of colour tokens on <html data-theme> (styles.css, "Themes" section): the
 * cards, text, accents, buttons and chips. The wallpaper, the 3D room, night mode and the book
 * spines (D-0027) keep their own settings. Classic is today's look and stays the default.
 */

export type ThemeId = 'classic' | 'lilac' | 'wood' | 'library' | 'seasonal'

/** A colour set that really goes on <html data-theme>: Seasonal turns into one of the four seasons. */
export type Palette = Exclude<ThemeId, 'seasonal'> | Season

export interface ThemeInfo {
  id: ThemeId
  label: string
  /** the little swatch in the 🎨 panel: the card colour, then its accents */
  swatch: readonly string[]
}

/** The themes, in the order they stand in the 🎨 panel. */
export const THEMES: readonly ThemeInfo[] = [
  { id: 'classic', label: 'Classic', swatch: ['#261d17', '#d9a85b', '#c8b1ee'] },
  { id: 'lilac', label: 'Pastel lilac', swatch: ['#2e2340', '#c8b1ee', '#f4b6cf', '#a6dfc4', '#a8cbf2'] },
  { id: 'wood', label: 'Cosy wood', swatch: ['#3a2618', '#e3a476', '#f4e6cc'] },
  { id: 'library', label: 'Library green', swatch: ['#16302a', '#dcb75e', '#f1ead6'] },
  { id: 'seasonal', label: 'Seasonal', swatch: ['#a8cbf2', '#f4b6cf', '#f7c09c', '#e3925a'] },
]

export const DEFAULT_THEME: ThemeId = 'classic'

export const isTheme = (v: unknown): v is ThemeId => typeof v === 'string' && THEMES.some((t) => t.id === v)

/** A saved theme made safe: anything unknown is Classic. */
export const cleanTheme = (v: unknown): ThemeId => (isTheme(v) ? v : DEFAULT_THEME)

/**
 * The colours to show on a `yyyy-mm-dd` day: Seasonal follows the season of that day (spring
 * March to May, summer June to August, autumn September to November, winter December to
 * February, as the garden has them); every other theme is itself.
 */
export function paletteFor(theme: ThemeId, day: string): Palette {
  if (theme !== 'seasonal') return theme
  return seasonOf(day) ?? 'classic'
}

/** What Seasonal looks like right now, for the line under the picker. */
export const SEASON_LOOK: Record<Season, string> = {
  winter: 'Winter: frosty blue',
  spring: 'Spring: blossom pink',
  summer: 'Summer: warm peach',
  autumn: 'Autumn: pumpkin and amber',
}

export type FontId = 'clean' | 'bookish' | 'round' | 'handwritten'

export interface FontInfo {
  id: FontId
  label: string
  /** the face shown in the picker's own button, so she sees it before choosing */
  sample: string
  /**
   * The Google Fonts stylesheet to load for it (free, no key), or none: Clean & simple is
   * today's Fraunces and Inter, which the page loads anyway. Only the chosen one is loaded.
   */
  href?: string
}

const GOOGLE = 'https://fonts.googleapis.com/css2?'

/** The fonts, in the order they stand in the 🎨 panel. */
export const FONTS: readonly FontInfo[] = [
  { id: 'clean', label: 'Clean & simple', sample: "'Inter', system-ui, sans-serif" },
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

/** A saved font made safe: anything unknown is Clean & simple. */
export const cleanFont = (v: unknown): FontId => (isFont(v) ? v : DEFAULT_FONT)

/** The stylesheet a font needs, or none. */
export const fontHref = (font: FontId): string | undefined => FONTS.find((f) => f.id === font)?.href

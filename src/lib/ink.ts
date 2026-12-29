/** Colour sums for covers and spines (moved from textures.ts so they load without three.js, T-0271). */

export function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function shade(hex: string, amount: number) {
  const [r, g, b] = parseHex(hex)
  const f = (v: number) =>
    Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))
      .toString(16)
      .padStart(2, '0')
  return `#${f(r)}${f(g)}${f(b)}`
}

export const DARK_INK = '#1d1a16'
export const LIGHT_INK = '#f6efe1'

export function relativeLuminance(hex: string) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG contrast ratio of two colours (1–21). */
export function contrastRatio(a: string, b: string) {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * Dark or light text, whichever reads on `bg`: white on dark and dark on light
 * by brightness (#180), switching to the other ink only where the first would
 * read below 3:1 and the other reads better (T-0019, chosen spine colours).
 */
export function inkFor(bg: string) {
  const [r, g, b] = parseHex(bg)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  const ink = lum > 0.6 ? DARK_INK : LIGHT_INK
  const other = ink === DARK_INK ? LIGHT_INK : DARK_INK
  const mine = contrastRatio(ink, bg)
  return mine < 3 && contrastRatio(other, bg) > mine ? other : ink
}

/** The ink for small words on a book's own colour: the one, dark or light, that stands out most. */
export function inkOn(color: string): string {
  if (!/^#?[0-9a-f]{6}$/i.test(color.trim())) return '#fff'
  // where white and #08050d read equally well
  return relativeLuminance(color.trim()) > 0.183 ? '#08050d' : '#fff'
}

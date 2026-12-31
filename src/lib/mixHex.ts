const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Between two colours, `#rrggbb`. */
export function mixHex(a: string, b: string, t: number): string {
  const [p, q] = [a, b].map((h) => parseInt(h.slice(1), 16))
  const ch = (s: number) => Math.round(lerp((p >> s) & 255, (q >> s) & 255, t))
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}

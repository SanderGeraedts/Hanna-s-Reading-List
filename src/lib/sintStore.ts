/**
 * Her Sinterklaas weeks, synced across her devices (Hanna, 5 December 2026): one `sint` key in the
 * extras entry (D-0107), so the server at Sander's home never changes. Well under 100 bytes.
 *
 * - `y`: the year the record is about (a new year starts fresh; last year's pepernoten go into `t`);
 * - `e`: the evenings she put her shoe out, one bit per day counted from the intocht (bit 0 is the
 *   intocht itself, up to 5 December);
 * - `p`: the pepernoten she collected from the shelf, one digit per day from the intocht, each digit
 *   0–7 three bits for that day's (at most three) pepernoten; trailing zeros left out;
 * - `t`: the pepernoten of earlier years, so the tally keeps growing;
 * - `b`: 1 once she unwrapped this year's surprise book on 5 December.
 *
 * Bits are only ever added, so two devices never undo each other. No imports, so `extras.ts` can
 * use it without a cycle; the dates live in `sinterklaasShoe.ts`.
 */
export interface SintRecord {
  y: number
  e?: number
  p?: string
  t?: number
  b?: 1
}

/** Days counted from the intocht: the intocht is 12 to 18 November, 6 December is at most day 24. */
export const SINT_DAYS = 25
/** At most this many pepernoten hide on the shelf a day. */
export const PEPERNOTEN_A_DAY = 3

const isYear = (y: unknown): y is number => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 3000
const MAX_E = 2 ** SINT_DAYS - 1

/** One record made safe, or undefined when there is nothing to keep. */
export function cleanSint(raw: unknown): SintRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { y, e, p, t, b } = raw as Record<string, unknown>
  if (!isYear(y)) return undefined
  const out: SintRecord = { y }
  if (Number.isInteger(e) && (e as number) > 0 && (e as number) <= MAX_E) out.e = e as number
  if (typeof p === 'string' && /^[0-7]{1,25}$/.test(p)) {
    const trimmed = p.replace(/0+$/, '')
    if (trimmed) out.p = trimmed
  }
  if (Number.isInteger(t) && (t as number) > 0 && (t as number) <= 100_000) out.t = t as number
  if (b === 1) out.b = 1
  return out
}

const digits = (p: string | undefined) => Array.from({ length: SINT_DAYS }, (_, i) => Number(p?.[i] ?? 0))
const writeDigits = (d: number[]) => d.join('').replace(/0+$/, '') || undefined
const bits = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1)

/** How many pepernoten this record's year holds. */
export const pepernotenIn = (rec: SintRecord | undefined) => digits(rec?.p).reduce((n, d) => n + bits(d), 0)

/** The record for `year`: itself, or a fresh one with the earlier year's pepernoten carried into `t`. */
export function sintFor(rec: SintRecord | undefined, year: number): SintRecord {
  if (!rec) return { y: year }
  if (rec.y === year) return rec
  if (rec.y > year) return { y: year }
  const t = (rec.t ?? 0) + pepernotenIn(rec)
  return { y: year, ...(t > 0 && { t }) }
}

/** Her shoe was out on day `offset` (from the intocht) of `year`. */
export const shoeOutOn = (rec: SintRecord | undefined, year: number, offset: number) => !!rec && rec.y === year && offset >= 0 && offset < SINT_DAYS && ((rec.e ?? 0) >>> offset) % 2 === 1

/** The record with her shoe out on day `offset` of `year`. */
export function withShoeOut(rec: SintRecord | undefined, year: number, offset: number): SintRecord {
  const r = sintFor(rec, year)
  if (offset < 0 || offset >= SINT_DAYS) return r
  return { ...r, e: (r.e ?? 0) + (shoeOutOn(r, year, offset) ? 0 : 2 ** offset) }
}

/** The offsets of the evenings her shoe was out in `year`, in order. */
export function shoeOffsets(rec: SintRecord | undefined, year: number): number[] {
  if (!rec || rec.y !== year) return []
  return Array.from({ length: SINT_DAYS }, (_, i) => i).filter((i) => shoeOutOn(rec, year, i))
}

/** She collected pepernoot `i` (0–2) of day `offset` in `year`. */
export const pepernootCollected = (rec: SintRecord | undefined, year: number, offset: number, i: number) =>
  !!rec && rec.y === year && offset >= 0 && offset < SINT_DAYS && ((digits(rec.p)[offset] >> i) & 1) === 1

/** The record with pepernoot `i` of day `offset` collected. */
export function withPepernoot(rec: SintRecord | undefined, year: number, offset: number, i: number): SintRecord {
  const r = sintFor(rec, year)
  if (offset < 0 || offset >= SINT_DAYS || i < 0 || i >= PEPERNOTEN_A_DAY) return r
  const d = digits(r.p)
  d[offset] |= 1 << i
  const p = writeDigits(d)
  return { ...r, ...(p && { p }) }
}

/** The record with this year's surprise book unwrapped. */
export const withBookUnwrapped = (rec: SintRecord | undefined, year: number): SintRecord => ({ ...sintFor(rec, year), b: 1 })

/** Two devices' records as one: the newer year wins (the older one's pepernoten carried in), bits ORed. */
export function mergeSint(a: SintRecord | undefined, b: SintRecord | undefined): SintRecord | undefined {
  const ca = cleanSint(a)
  const cb = cleanSint(b)
  if (!ca || !cb) return ca ?? cb
  const year = Math.max(ca.y, cb.y)
  const x = sintFor(ca, year)
  const y = sintFor(cb, year)
  const da = digits(x.p)
  const db = digits(y.p)
  const p = writeDigits(da.map((v, i) => v | db[i]))
  const e = ((x.e ?? 0) | (y.e ?? 0)) >>> 0
  const t = Math.max(x.t ?? 0, y.t ?? 0)
  return cleanSint({ y: year, ...(e && { e }), ...(p && { p }), ...(t && { t }), ...((x.b || y.b) && { b: 1 }) })
}

/** What to save back after loading: the merge, when it holds something the server's copy lacks. */
export function sintToSaveBack(server: SintRecord | undefined, here: SintRecord | undefined): SintRecord | undefined {
  const merged = mergeSint(here, server)
  const before = cleanSint(server)
  return JSON.stringify(merged ?? {}) === JSON.stringify(before ?? {}) ? undefined : merged
}

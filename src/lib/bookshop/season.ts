/**
 * What the bookshop is dressed for on a day (T-0123, D-0091): Sinterklaas from the intocht to
 * 5 December, Christmas all December, autumn and Halloween in October, and her birthday when
 * this device knows it (D-0039: the birthday is kept on the device only). More than one can be
 * true at once (Sinterklaas and Christmas share the first days of December). Worked out from the
 * date alone: nothing is saved, nothing is fetched.
 */

import { intocht } from '../celebrations'

export type ShopDecoration = 'sinterklaas' | 'christmas' | 'autumn' | 'birthday'

/** `day` is yyyy-mm-dd; `birthday` is MM-DD (as `useBirthday` keeps it), or nothing. */
export function shopDecorations(day: string, birthday?: string | null): ShopDecoration[] {
  const md = day.slice(5, 10)
  const out: ShopDecoration[] = []
  if (birthday && /^\d{2}-\d{2}$/.test(birthday) && md === birthday) out.push('birthday')
  // from the intocht (the Saturday from 12 to 18 November), like the room (Hanna, 4 December 2026)
  if (day >= intocht(Number(day.slice(0, 4))) && md <= '12-05' && md >= '11-01') out.push('sinterklaas')
  // Christmas lasts until Three Kings (Hanna, 4 December 2026)
  if ((md >= '12-01' && md <= '12-31') || (md >= '01-01' && md <= '01-06')) out.push('christmas')
  if (md >= '10-01' && md <= '10-31') out.push('autumn')
  return out
}

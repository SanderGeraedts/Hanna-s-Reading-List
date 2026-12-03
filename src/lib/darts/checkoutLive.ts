import type { CheckoutRecord } from './checkoutStore'

/**
 * The checkout puzzle's record as it is now, in this page (Hanna, 3 December 2026): the shelf
 * page puts the synced copy from her extras here (`showCheckout`) and passes the one way to save
 * a change (`setCheckoutSink`). The puzzle, its stats, the dashboard line, the Calendar and the
 * wrap-up read it. Without a sink (signed out, or in a test) changes stay in this page only.
 */

/** Fired on the window when the record changes, so every view of it follows. */
export const CHECKOUT_EVENT = 'hrl-checkout-changed'

type Change = (rec: CheckoutRecord | undefined) => CheckoutRecord | undefined

let current: CheckoutRecord | undefined
let sink: ((change: Change) => void) | null = null

const announce = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHECKOUT_EVENT))
}

export const checkoutNow = (): CheckoutRecord | undefined => current

/** The synced copy, as loaded or saved. */
export function showCheckout(rec: CheckoutRecord | undefined): void {
  if (JSON.stringify(rec ?? {}) === JSON.stringify(current ?? {})) return
  current = rec
  announce()
}

/** One change: shown here at once, and laid on the saved copy as it is at that moment. */
export function changeCheckout(change: Change): void {
  current = change(current)
  announce()
  sink?.(change)
}

export function setCheckoutSink(fn: ((change: Change) => void) | null): void {
  sink = fn
}

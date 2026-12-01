import { orderKey } from '#/lib/bookshop/words'
import type { Order } from '#/lib/bookshop/orders'

/**
 * What this device remembers about customer orders (T-0136 Design §1): which order notes the pet
 * has brought, and which filled orders it has cheered for, each once per device. Notes about the
 * device, never about her shop: lose them and the pet brings the note once more, nothing else.
 */

const BROUGHT = 'hannas-reading-list:orders-brought'
const CHEERED = 'hannas-reading-list:orders-cheered'
const MOST = 50

function read(key: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function add(key: string, value: string) {
  try {
    const list = read(key).filter((k) => k !== value)
    localStorage.setItem(key, JSON.stringify([...list, value].slice(-MOST)))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

export const noteBrought = (order: Order) => read(BROUGHT).includes(orderKey(order))
export const markNoteBrought = (order: Order) => add(BROUGHT, orderKey(order))
export const fillCheered = (order: Order) => read(CHEERED).includes(orderKey(order))
export const markFillCheered = (order: Order) => add(CHEERED, orderKey(order))

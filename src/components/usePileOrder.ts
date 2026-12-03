import { useCallback, useSyncExternalStore } from 'react'
import { PILE_ORDER_KEY, readPileOrder, writePileOrder } from '#/lib/pileOrder'
import type { PileOrder } from '#/lib/pileOrder'

/**
 * The pile order (Hanna, 3 December 2026) shared by the To read bookcase and the dashboard's pile
 * block: kept on this device, and a change on one shows on the other at once.
 */
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === PILE_ORDER_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function usePileOrder(): [PileOrder | null, (order: PileOrder | null) => void] {
  const order = useSyncExternalStore(subscribe, readPileOrder, () => null)
  const set = useCallback((next: PileOrder | null) => {
    writePileOrder(next)
    for (const l of listeners) l()
  }, [])
  return [order, set]
}

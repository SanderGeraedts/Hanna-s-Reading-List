import { useEffect, useRef } from 'react'

/**
 * Opening the shop from elsewhere (T-0121): More › Bookshop on the phone's page bar. The bar
 * goes to the dashboard and asks here; the block opens the shop as soon as it is on screen.
 */
let wanted = false
const OPEN_EVENT = 'hrl:open-bookshop'
export function requestBookshop() {
  wanted = true
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(OPEN_EVENT))
  // nobody took it (the block is hidden): forget it, so the shop never pops open by itself later
  window.setTimeout(() => {
    wanted = false
  }, 3000)
}

/** Opens the shop when More › Bookshop (or a line elsewhere) asks: `show` is called once per ask. */
export function useBookshopRequest(show: () => void) {
  const showRef = useRef(show)
  showRef.current = show
  useEffect(() => {
    const take = () => {
      if (!wanted) return
      wanted = false
      showRef.current()
    }
    take()
    window.addEventListener(OPEN_EVENT, take)
    return () => window.removeEventListener(OPEN_EVENT, take)
  }, [])
}

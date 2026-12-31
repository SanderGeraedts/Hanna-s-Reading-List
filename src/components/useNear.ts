import { useEffect, useState } from 'react'

/**
 * Whether a thing has come near sight, and from then on always: what it needs is only fetched then. It is watched from
 * the moment it is on the page, however late that is, and no longer once it is gone or seen. `rootOf` finds the box it
 * scrolls in (null: the window); keep that function outside the component.
 */
export function useNear(margin: string, rootOf?: (el: Element) => Element | null) {
  const [el, at] = useState<HTMLElement | null>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!el || near) return
    // a browser that can't tell: at once
    if (typeof IntersectionObserver === 'undefined') return setNear(true)
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setNear(true), { root: rootOf?.(el) ?? null, rootMargin: margin })
    watch.observe(el)
    return () => watch.disconnect()
  }, [el, near, margin, rootOf])
  return { at, near }
}

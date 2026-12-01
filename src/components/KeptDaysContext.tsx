import { createContext, useContext } from 'react'

/**
 * Her kept days (T-0143, D-0110): reading days of books she removed, as `yyyy-mm-dd`. The shelf
 * page provides them; every view that asks "did she read on this day?" passes them to
 * `readingDays` (or a reader that takes them). Without a provider there are none.
 */
const NONE: ReadonlySet<string> = new Set()

export const KeptDaysContext = createContext<ReadonlySet<string>>(NONE)

export const useKeptDays = () => useContext(KeptDaysContext)

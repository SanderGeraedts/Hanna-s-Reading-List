import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'

/**
 * Inside the Darts page (T-0245 review): the page is the scroller (`.dashboard`, absolute, inset 0),
 * so a bracket page shown in its 🔮 Bracket tab must not wrap itself in another one, or it covers
 * Tonight and the tab row. On its own a page still gets its `.dashboard`.
 */
export const InDartsPage = createContext(false)

export function DashboardFrame({ children }: { children: ReactNode }) {
  return useContext(InDartsPage) ? <div className="darts-embedded">{children}</div> : <div className="dashboard">{children}</div>
}

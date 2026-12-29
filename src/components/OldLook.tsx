import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { hasOldLook } from '#/lib/look'

/**
 * True inside what still has the walnut cards of before D-0149: the worlds, the games, Darts and the
 * full-screen stories (look.ts, OLD_LOOK_VIEWS). Everything else is light paper, by itself.
 */
const OldLookContext = createContext(false)

const WALNUT = { 'data-look': 'walnut' } as const

/** The attribute for a pop-up that leaves its view (a portal): the walnut of the view comes along. */
export const useLookAttr = () => (useContext(OldLookContext) ? WALNUT : {})

/** Everything in it has the walnut cards. The wrapper takes no part in the layout. */
export function OldLook({ children }: { children: ReactNode }) {
  return (
    <OldLookContext.Provider value={true}>
      <div className="old-look" {...WALNUT}>
        {children}
      </div>
    </OldLookContext.Provider>
  )
}

/** The open view, on walnut or on paper as a whole. */
export const ViewLook = ({ view, children }: { view: string | null; children: ReactNode }) => (hasOldLook(view) ? <OldLook>{children}</OldLook> : children)

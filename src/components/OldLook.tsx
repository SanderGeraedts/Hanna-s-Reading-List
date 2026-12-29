import type { ReactNode } from 'react'
import { hasOldLook } from '#/lib/look'

/**
 * What still has the walnut cards of before D-0149: the worlds, the games, Darts and the
 * full-screen stories (look.ts, OLD_LOOK_VIEWS). Everything else is light paper, by itself; so is a
 * pop-up opened from here, unless it is this world's own (`walnut` on its Dialog, D-0151).
 * The wrapper takes no part in the layout.
 */
export function OldLook({ children }: { children: ReactNode }) {
  return (
    <div className="old-look" data-look="walnut">
      {children}
    </div>
  )
}

/** The open view, on walnut or on paper as a whole. */
export const ViewLook = ({ view, children }: { view: string | null; children: ReactNode }) => (hasOldLook(view) ? <OldLook>{children}</OldLook> : children)

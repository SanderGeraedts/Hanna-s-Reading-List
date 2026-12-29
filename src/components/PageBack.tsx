import { createContext, useContext } from 'react'

/** Where the open page came from: "Valley" for its parts, "All games" for the Veg patch. */
interface Back {
  label: string
  onBack: () => void
}

/** Given around the pages in routes/index.tsx; null on a page that has nowhere of its own to go back to. */
export const PageBackContext = createContext<Back | null>(null)

/**
 * "← Valley": the first thing inside a page's own column, above its title. It stood beside the page
 * before, where the page lay over it and nobody could ever press it (T-0292).
 */
export function PageBack() {
  const back = useContext(PageBackContext)
  return (
    back && (
      <button type="button" className="btn page-back" onClick={back.onBack}>
        ← {back.label}
      </button>
    )
  )
}

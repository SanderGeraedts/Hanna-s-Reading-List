import { cleanup, render, screen } from '@testing-library/react'
import { StrictMode, useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * The replay pop-up opens with the focus on Pause (T-0250 Design 2), also under React's
 * StrictMode, which runs every effect twice on the dev server: the pop-up's simulated cleanup
 * sends the focus back to the pill, and the second run must focus Pause again. The page is
 * rendered first and the pop-up opened after, as in the app, so the pill's ref is in place.
 * The Canvas is replaced by a div (happy-dom has no WebGL).
 */

vi.mock('@react-three/fiber', () => ({
  Canvas: () => <div data-testid="replay-canvas" />,
  useFrame: () => {},
  useThree: () => ({ invalidate: () => {}, camera: {}, size: { width: 1, height: 1 } }),
}))

const { ShelfReplayDialog } = await import('./ShelfReplay')
const { replayDemo } = await import('#/lib/replayDemo')

afterEach(cleanup)

const { books, today } = replayDemo('mid')

function Page({ open }: { open: boolean }) {
  const pill = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button type="button" ref={pill}>
        Watch your shelf grow
      </button>
      {open && <ShelfReplayDialog props={{ books, year: 2027, to: today, arrangement: null, wood: 'walnut' }} onClose={() => {}} returnFocus={() => pill.current} />}
    </>
  )
}

function openFrom(wrap: (page: React.ReactNode) => React.ReactNode) {
  const view = render(wrap(<Page open={false} />))
  const pill = screen.getByRole('button', { name: 'Watch your shelf grow' })
  pill.focus()
  view.rerender(wrap(<Page open />))
  return view
}

describe('the replay pop-up', () => {
  it('opens with the focus on Pause', () => {
    openFrom((p) => p)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pause' }))
  })

  it('opens with the focus on Pause inside StrictMode (effects run twice)', () => {
    openFrom((p) => <StrictMode>{p}</StrictMode>)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pause' }))
  })

  it('sends the focus back to the pill when it closes', () => {
    const view = openFrom((p) => <StrictMode>{p}</StrictMode>)
    view.rerender(
      <StrictMode>
        <Page open={false} />
      </StrictMode>,
    )
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Watch your shelf grow' }))
  })
})

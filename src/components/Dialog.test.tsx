import { StrictMode, useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { popupsIn, restoresScroll, tidyPopupHistory } from '#/lib/popups'
import { Dialog, DialogFoot, FullScreen, HiddenPart, SidePanel, useAsk } from './Dialog'

/** the history and the focus settle a few ticks later */
const settle = (ms = 40) => act(() => new Promise<void>((r) => setTimeout(r, ms)))
const here = () => popupsIn(window.history.state)
const back = async () => {
  window.history.back()
  await settle()
}

beforeEach(async () => {
  window.history.pushState({ __TSR_key: `page${Math.random()}`, __TSR_index: 5 }, '', '/?view=stats')
  document.body.innerHTML = ''
})
afterEach(async () => {
  cleanup()
  await settle()
})

function Page({ onClose = () => {}, two = false }: { onClose?: () => void; two?: boolean }) {
  const [open, setOpen] = useState(0)
  return (
    <main>
      <h1>Stats</h1>
      <button onClick={() => setOpen(1)}>Open it</button>
      {open > 0 && (
        <Dialog title="Book list" emoji="📄" onClose={() => (onClose(), setOpen(0))}>
          <input aria-label="Name" />
          <button onClick={() => setOpen(2)}>Another</button>
          <DialogFoot>
            <button>Download</button>
          </DialogFoot>
        </Dialog>
      )}
      {two && open > 1 && (
        <Dialog title="On top" onClose={() => setOpen(1)}>
          words
        </Dialog>
      )}
    </main>
  )
}
const openIt = async (ui = <Page />) => {
  const r = render(ui)
  const opener = screen.getByText('Open it')
  opener.focus()
  fireEvent.click(opener)
  await settle()
  return { ...r, opener }
}

describe('the frame of a pop-up (T-0291)', () => {
  it('is named by its title, stands in the body, and has its buttons in the foot', async () => {
    const { container } = await openIt()
    const d = screen.getByRole('dialog', { name: 'Book list' })
    expect(container.contains(d)).toBe(false)
    expect(d.hasAttribute('data-look')).toBe(false)
    expect(d.querySelector('.dialog-foot')!.textContent).toBe('Download')
    expect(d.querySelector('.dialog-body')!.textContent).not.toContain('Download')
    expect(d.lastElementChild!.className).toBe('dialog-foot')
  })

  it('the focus starts on the title, or on the field that asks for it, and goes back to what opened it', async () => {
    const { opener } = await openIt()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Book list' }))
    fireEvent.click(screen.getByLabelText('Close'))
    await settle()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
    render(
      <Dialog title="Add" onClose={() => {}}>
        <input aria-label="Search" data-autofocus />
      </Dialog>,
    )
    expect(document.activeElement).toBe(screen.getByLabelText('Search'))
  })

  it('what opened it is gone: to returnFocus, else to the title of the page', async () => {
    const Gone = ({ to }: { to?: boolean }) => {
      const [s, set] = useState<'card' | 'open' | 'done'>('card')
      return (
        <>
          <h1>Stats</h1>
          <p id="other" tabIndex={-1} />
          {s === 'card' && <button onClick={() => set('open')}>Open it</button>}
          {s === 'open' && (
            <Dialog title="x" onClose={() => set('done')} returnFocus={to ? () => document.getElementById('other') : undefined}>
              y
            </Dialog>
          )}
        </>
      )
    }
    await openIt(<Gone />)
    fireEvent.click(screen.getByLabelText('Close'))
    await settle()
    expect(document.activeElement?.tagName).toBe('H1')
    cleanup()
    await openIt(<Gone to />)
    fireEvent.click(screen.getByLabelText('Close'))
    await settle()
    expect(document.activeElement?.id).toBe('other')
  })

  it('Escape closes it, unless a field inside used it', async () => {
    const onClose = vi.fn()
    render(
      <Dialog title="x" onClose={onClose}>
        <input aria-label="A" onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()} />
        <input aria-label="B" />
      </Dialog>,
    )
    fireEvent.keyDown(screen.getByLabelText('A'), { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByLabelText('B'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('a field that saves when she leaves it saves before an Escape or Back closes it', async () => {
    const saved: string[] = []
    render(
      <Dialog title="x" onClose={() => saved.push('closed')}>
        <input aria-label="A" onBlur={(e) => saved.push(e.target.value)} />
      </Dialog>,
    )
    const field = screen.getByLabelText('A')
    field.focus()
    fireEvent.change(field, { target: { value: 'typed' } })
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(saved).toEqual(['typed', 'closed'])
  })

  it('a press beside it closes it; dragging out of a field, or in, does not', async () => {
    const onClose = vi.fn()
    render(
      <Dialog title="x" onClose={onClose}>
        <input aria-label="A" />
      </Dialog>,
    )
    const d = screen.getByRole('dialog')
    // the second tap of the one that opened it lands beside it too
    fireEvent.pointerDown(d)
    fireEvent.click(d)
    expect(onClose).not.toHaveBeenCalled()
    await settle(520)
    fireEvent.pointerDown(screen.getByLabelText('A'))
    fireEvent.click(d)
    fireEvent.pointerDown(d)
    fireEvent.click(screen.getByLabelText('A'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.pointerDown(d)
    fireEvent.click(d)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('the second tap of a double tap on + Add lands on the × and does not close it; the keyboard always does', async () => {
    const onClose = vi.fn()
    render(<Dialog title="x" onClose={onClose}>y</Dialog>)
    const x = screen.getByLabelText('Close')
    fireEvent.click(x, { detail: 2 })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(x, { detail: 0 })
    expect(onClose).toHaveBeenCalledTimes(1)
    await settle(520)
    fireEvent.click(x, { detail: 1 })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('a slow second tap at the place of + Add does not close it either; one elsewhere, or the next one, does (T-0310)', async () => {
    const onClose = vi.fn()
    const open = async () => {
      const r = render(<Page onClose={onClose} />)
      fireEvent.click(screen.getByText('Open it'), { detail: 1, clientX: 300, clientY: 40 })
      await settle(700)
      return r
    }
    const close = (clientX: number) => fireEvent.click(screen.getByLabelText('Close'), { detail: 1, clientX, clientY: 44 })
    await open()
    close(305)
    expect(onClose).not.toHaveBeenCalled()
    await settle(520)
    close(305)
    expect(onClose).toHaveBeenCalledTimes(1)
    cleanup()
    await open()
    close(200)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('the browser asking to close it (cancel) closes it; "no file chosen" inside does not', () => {
    const onClose = vi.fn()
    render(
      <Dialog title="x" onClose={onClose}>
        <input aria-label="File" type="file" />
      </Dialog>,
    )
    fireEvent(screen.getByLabelText('File'), new Event('cancel', { bubbles: true, cancelable: true }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closed by the browser without asking counts too, but not our own close while React mounts twice', async () => {
    const onClose = vi.fn()
    render(
      <StrictMode>
        <Dialog title="x" onClose={onClose}>
          y
        </Dialog>
      </StrictMode>,
    )
    const d = screen.getByRole<HTMLDialogElement>('dialog')
    // the `close` of the first mount, a moment later: it is open again by then
    fireEvent(d, new Event('close'))
    await settle()
    expect(onClose).not.toHaveBeenCalled()
    expect(here()).toBe(1)
    d.removeAttribute('open')
    fireEvent(d, new Event('close'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('a tap inside is not a tap on the part of the page that opened it', () => {
    const card = vi.fn()
    render(
      <div onClick={card} onKeyDown={card}>
        <Dialog title="x" onClose={() => {}}>
          <button>In</button>
        </Dialog>
      </div>,
    )
    fireEvent.click(screen.getByText('In'))
    fireEvent.keyDown(screen.getByText('In'), { key: 'a' })
    expect(card).not.toHaveBeenCalled()
  })

  it('the buttons of a hidden part leave the foot', () => {
    const ui = (hidden: boolean) => (
      <Dialog title="x" onClose={() => {}}>
        <HiddenPart hidden={hidden}>
          <DialogFoot>
            <button>Add book</button>
          </DialogFoot>
        </HiddenPart>
      </Dialog>
    )
    const { rerender } = render(ui(false))
    expect(screen.queryByText('Add book')).not.toBeNull()
    rerender(ui(true))
    expect(screen.queryByText('Add book')).toBeNull()
  })
})

describe('the back button', () => {
  it('closes the pop-up on the same page; closing it by hand takes its entry away again', async () => {
    const onClose = vi.fn()
    await openIt(<Page onClose={onClose} />)
    expect(here()).toBe(1)
    expect(window.location.search).toBe('?view=stats')
    await back()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(window.location.search).toBe('?view=stats')
    expect(here()).toBe(0)
    const page = window.history.state
    fireEvent.click(screen.getByText('Open it'))
    await settle()
    expect(window.history.state).toMatchObject({ popup: 1, __TSR_index: 6 })
    fireEvent.click(screen.getByLabelText('Close'))
    await settle()
    expect(window.history.state).toEqual(page)
  })

  it('two on top of each other close one at a time', async () => {
    await openIt(<Page two />)
    fireEvent.click(screen.getByText('Another'))
    await settle()
    expect(here()).toBe(2)
    await back()
    expect(screen.queryByRole('dialog', { name: 'On top' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Book list' })).toBeTruthy()
    expect(here()).toBe(1)
    await back()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(here()).toBe(0)
  })

  it('an answer that closes it and opens a page: the page stays, and Back from there goes to the page before', async () => {
    const Go = () => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>Open it</button>
          {open && (
            <Dialog title="x" onClose={() => setOpen(false)}>
              <button
                onClick={() => {
                  setOpen(false)
                  queueMicrotask(() => window.history.pushState({ __TSR_key: 'next', __TSR_index: 7 }, '', '/?view=series'))
                }}
              >
                Go
              </button>
            </Dialog>
          )}
        </>
      )
    }
    await openIt(<Go />)
    const before = window.history.length
    fireEvent.click(screen.getByText('Go'))
    await settle()
    expect(window.location.search).toBe('?view=series')
    expect(window.history.length).toBe(before + 1)
    await back()
    expect(window.location.search).toBe('?view=stats')
    expect(here()).toBe(0)
  })

  it('one in the place of another in one go keeps the same entry', async () => {
    const Swap = () => {
      const [n, setN] = useState(0)
      return (
        <>
          <button onClick={() => setN(1)}>Open it</button>
          {n > 0 && (
            <Dialog key={n} title={`Step ${n}`} onClose={() => setN(0)}>
              <button onClick={() => setN(2)}>Next</button>
            </Dialog>
          )}
        </>
      )
    }
    await openIt(<Swap />)
    const entry = window.history.state
    fireEvent.click(screen.getByText('Next'))
    await settle()
    expect(window.history.state).toBe(entry)
    await back()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(here()).toBe(0)
  })

  it('one opened again while the entry of the last one is on its way out stays open', async () => {
    await openIt()
    fireEvent.click(screen.getByLabelText('Close'))
    await act(() => new Promise<void>((r) => setTimeout(r, 1)))
    fireEvent.click(screen.getByText('Open it'))
    await settle()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(here()).toBe(1)
  })

  it('after a reload the entry left by a pop-up goes, and the router leaves the scroll alone where a pop-up was', async () => {
    const page = window.history.state as { __TSR_key: string }
    window.history.pushState({ ...page, __TSR_key: 'left', popup: 1 }, '')
    expect(restoresScroll(window.history.state)).toBe(false)
    tidyPopupHistory()
    await settle()
    expect(window.history.state).toEqual(page)
    expect(restoresScroll(page)).toBe(false)
    // another page, and back to this one later: then its scroll is restored
    expect(restoresScroll({ __TSR_key: 'else' })).toBe(true)
    expect(restoresScroll(page)).toBe(true)
  })
})

describe('a side panel', () => {
  it('leaves the page usable: not modal; Escape and Back close it, but not while a pop-up lies over it', async () => {
    const closed: string[] = []
    const Both = () => {
      const [ask, node] = useAsk()
      return (
        <SidePanel title="Your room" onClose={() => closed.push('room')}>
          <button onClick={() => ask({ title: 'Remove it?', yes: 'Remove', onYes: () => closed.push('yes') })}>Remove…</button>
          {node}
        </SidePanel>
      )
    }
    render(<Both />)
    const panel = screen.getByRole('dialog', { name: 'Your room' })
    expect(panel.tagName).toBe('SECTION')
    expect(panel.hasAttribute('aria-modal')).toBe(false)
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Your room' }))
    await settle()
    fireEvent.click(screen.getByText('Remove…'))
    await settle()
    expect(here()).toBe(2)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(closed).toEqual([])
    fireEvent.click(screen.getByText('Keep it'))
    await settle()
    expect(closed).toEqual([])
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(closed).toEqual(['room'])
  })

  it('does not pull the focus back from the page when she had left it', async () => {
    const ui = (open: boolean) => (
      <>
        <button>Page</button>
        {open && (
          <SidePanel title="Room" onClose={() => {}}>
            x
          </SidePanel>
        )}
      </>
    )
    const { rerender } = render(ui(true))
    screen.getByText('Page').focus()
    rerender(ui(false))
    await settle()
    expect(document.activeElement).toBe(screen.getByText('Page'))
  })
})

describe('the keyboard of a phone', () => {
  /** a made-up visualViewport in a window of 800 high */
  const phone = () => {
    const view = Object.assign(new EventTarget(), { width: 390, height: 800, offsetTop: 0, offsetLeft: 0, scale: 1 })
    vi.stubGlobal('visualViewport', view)
    vi.stubGlobal('innerHeight', 800)
    return {
      to: (v: { height?: number; offsetTop?: number; scale?: number }, type = 'resize') => {
        Object.assign(view, v)
        view.dispatchEvent(new Event(type))
      },
    }
  }
  const room = (el: HTMLElement) => (el.hasAttribute('data-keys') ? [el.style.getPropertyValue('--keys'), el.style.getPropertyValue('--keys-room')] : null)
  afterEach(() => vi.unstubAllGlobals())

  it('a pop-up stands above it and brings the field into view; without it all is as it was', () => {
    const view = phone()
    render(<Page />)
    fireEvent.click(screen.getByText('Open it'))
    const d = screen.getByRole('dialog')
    expect(room(d)).toBeNull()
    const field = screen.getByLabelText('Name')
    field.focus()
    const seen = vi.spyOn(field, 'scrollIntoView').mockImplementation(() => {})
    view.to({ height: 460 })
    expect(room(d)).toEqual(['340px', 'calc(460px - 1rem)'])
    expect(seen).toHaveBeenCalledWith({ block: 'nearest' })
    // the page pushed up under it: less is hidden
    view.to({ offsetTop: 100 }, 'scroll')
    expect(room(d)).toEqual(['240px', 'calc(460px - 1rem)'])
    view.to({ height: 800, offsetTop: 0 })
    expect(room(d)).toBeNull()
    expect(d.getAttribute('style') ?? '').not.toContain('--keys')
  })

  it('the browser bar and zooming in are no keyboard', () => {
    const view = phone()
    render(<Page />)
    fireEvent.click(screen.getByText('Open it'))
    view.to({ height: 721 })
    expect(room(screen.getByRole('dialog'))).toBeNull()
    view.to({ height: 720 })
    expect(room(screen.getByRole('dialog'))).toEqual(['80px', 'calc(720px - 1rem)'])
    view.to({ height: 400, scale: 2 })
    expect(room(screen.getByRole('dialog'))).toBeNull()
  })

  it('a panel beside the page too, and it stops looking when it is closed', () => {
    const view = phone()
    const shown = render(<SidePanel title="Meet your dog" onClose={() => {}}><input aria-label="Her name" /></SidePanel>)
    const el = screen.getByRole('dialog')
    view.to({ height: 500 })
    expect(room(el)?.[0]).toBe('300px')
    shown.unmount()
    view.to({ height: 400 })
    expect(room(el)?.[0]).toBe('300px')
  })
})

describe('are you sure?', () => {
  it('removes only on its own button: not on Enter, Keep it, × or Escape', async () => {
    const yes = vi.fn()
    const Ask = () => {
      const [ask, node] = useAsk()
      return (
        <>
          <button onClick={() => ask({ title: 'Remove “Emma” from the shelf?', yes: 'Remove', onYes: yes })}>Open it</button>
          {node}
        </>
      )
    }
    await openIt(<Ask />)
    // the focus is on the question, so Enter does nothing
    expect(document.activeElement).toBe(screen.getByRole('heading'))
    expect(screen.getByRole('dialog').querySelector('.primary')).toBeNull()
    fireEvent.click(screen.getByText('Keep it'))
    fireEvent.click(screen.getByText('Open it'))
    fireEvent.click(screen.getByLabelText('Close'))
    fireEvent.click(screen.getByText('Open it'))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(yes).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Open it'))
    await settle(520)
    fireEvent.click(screen.getByText('Remove'))
    expect(yes).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a double tap says no yes: its button takes no press the first half second, however often she taps', async () => {
    const yes = vi.fn()
    const Ask = () => {
      const [ask, node] = useAsk()
      return (
        <>
          <button onClick={() => ask({ title: 'Remove it?', yes: 'Remove', onYes: yes })}>Open it</button>
          {node}
        </>
      )
    }
    await openIt(<Ask />)
    // right away, and three slow taps on: each is too soon after the one before
    for (const wait of [0, 300, 300, 300]) {
      await settle(wait)
      fireEvent.click(screen.getByText('Remove'))
      expect(yes).not.toHaveBeenCalled()
      expect(screen.getByRole('dialog')).toBeTruthy()
    }
    await settle(520)
    fireEvent.click(screen.getByText('Remove'))
    expect(yes).toHaveBeenCalledTimes(1)
  })
})

describe('a story over the whole screen', () => {
  it('the same behaviour, its own keys', () => {
    const onClose = vi.fn()
    const onKey = vi.fn()
    render(
      <FullScreen label="Your year" onClose={onClose} onKeyDown={onKey}>
        <button data-autofocus>Pause</button>
      </FullScreen>,
    )
    const d = screen.getByRole('dialog', { name: 'Your year' })
    expect(document.activeElement).toBe(screen.getByText('Pause'))
    fireEvent.keyDown(d, { key: 'ArrowRight' })
    expect(onKey).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(d, { key: 'Escape' })
    expect(onKey).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

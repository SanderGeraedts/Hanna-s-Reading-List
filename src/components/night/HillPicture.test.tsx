import { act, cleanup, render } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Season } from '#/lib/garden/seasons'

/** The hill's picture (T-0304): a plain hill until it has loaded, and when it doesn't come. */

let asked: { src: string; onload?: () => void; onerror?: () => void }[] = []
beforeEach(() => {
  vi.resetModules()
  asked = []
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      onload?: () => void
      onerror?: () => void
      constructor() {
        asked.push(this)
      }
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function setup() {
  const { HillPicture, MoreSign } = await import('./HillPicture')
  const { nightHill } = await import('#/lib/night/flockSpots')
  const pics = await import('#/lib/night/scenePictures')
  const hill = nightHill({ w: 360, h: 560, squares: 3 })
  const at = (season: Season, share = false) => (
    <StrictMode>
      <svg>
        <HillPicture hill={hill} season={season} share={share} />
      </svg>
    </StrictMode>
  )
  return { at, pics, MoreSign }
}
const picture = (c: Element) => c.querySelector('.night-hill-picture')
const plain = (c: Element) => [c.querySelector('.night-hill-plain')?.getAttribute('fill'), !!c.querySelector('.night-plain-places')]

describe('the hill of the Night scene', () => {
  it('is plain in the season’s colour until the picture is there, and the season switch does the same', async () => {
    const { at, pics } = await setup()
    const { container, rerender } = render(at('winter'))
    expect(picture(container)).toBeNull()
    expect(plain(container)).toEqual([pics.groundColour('winter'), true])
    // one file, asked for once
    expect(asked.map((i) => i.src)).toEqual([pics.hillSrc('phone', 'winter')])
    act(() => asked[0].onload!())
    expect(picture(container)?.getAttribute('href')).toBe(pics.hillSrc('phone', 'winter'))
    expect(plain(container)).toEqual([pics.groundColour('winter'), false])
    rerender(at('autumn'))
    // never the winter's hill under "Autumn"
    expect(picture(container)).toBeNull()
    expect(plain(container)).toEqual([pics.groundColour('autumn'), true])
    act(() => asked[1].onload!())
    expect(picture(container)?.getAttribute('href')).toBe(pics.hillSrc('phone', 'autumn'))
    // back: at once
    rerender(at('winter'))
    expect(picture(container)?.getAttribute('href')).toBe(pics.hillSrc('phone', 'winter'))
    expect(asked).toHaveLength(2)
  })

  it('stays plain when the picture can’t load, without a broken picture, and tries again the next time', async () => {
    const { at } = await setup()
    const first = render(at('summer'))
    act(() => asked[0].onerror!())
    expect(first.container.querySelector('image')).toBeNull()
    expect(plain(first.container)[1]).toBe(true)
    first.unmount()
    const again = render(at('summer'))
    expect(asked).toHaveLength(2)
    act(() => asked[1].onload!())
    expect(picture(again.container)).toBeTruthy()
  })

  it('asks for nothing in the hidden share copy', async () => {
    const { at, pics } = await setup()
    const { container } = render(at('spring', true))
    expect(asked).toEqual([])
    expect(picture(container)?.getAttribute('href')).toBeNull()
    expect(picture(container)?.getAttribute('data-src')).toBe(pics.hillSrc('phone', 'spring'))
    expect(plain(container)[1]).toBe(true)
  })

  it('has a board as wide as its number, which is real text', async () => {
    const { MoreSign } = await setup()
    const wide = (more: number) => {
      const { container, unmount } = render(
        <svg>
          <MoreSign more={more} x={0} y={0} phone={false} share />
        </svg>,
      )
      expect(container.querySelector('text')?.textContent).toBe(`+${more}`)
      const w = Number(container.querySelector('rect')!.getAttribute('width'))
      unmount()
      return w
    }
    expect(wide(7)).toBe(wide(12))
    expect(wide(1234)).toBeGreaterThan(8.5 * 0.6 * 5)
  })

  it('is large enough to read in the tall share picture (T-0315), and as it was on a phone', async () => {
    const { MoreSign } = await import('./HillPicture')
    const size = (phone: boolean, share: boolean) => Number(render(<svg><MoreSign more={16} x={0} y={0} phone={phone} share={share} /></svg>).container.querySelector('text')!.getAttribute('font-size'))
    // the picture is 540 wide and shown about 390 px wide
    expect((size(true, true) * 390) / 540).toBeGreaterThan(9)
    expect([size(true, false), size(false, false), size(false, true)]).toEqual([7, 8.5, 8.5])
  })
})

import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { nightSheep } from '../sheep/sheepStillPaths'
import { SheepPicture } from './HillSheep'

let asked: { src: string; onload?: () => void; onerror?: () => void }[] = []
beforeEach(() => {
  asked = []
  vi.stubGlobal(
    'Image',
    class {
      src = ''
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

const [stand, sleep] = [nightSheep('white', 'stand'), nightSheep('white', 'sleep')]
const shown = (c: Element) => [...c.querySelectorAll('image')].map((i) => i.getAttribute('href'))

it('a sheep whose picture does not come (offline) is not drawn, instead of as a broken picture (T-0313)', () => {
  const { container } = render(
    <svg>
      <SheepPicture kind="white" w={40} pose="stand" flip={false} live={false} sleeps lie={0} />
    </svg>,
  )
  expect(shown(container)).toEqual([])
  const one = (src: string) => asked.find((i) => i.src === src)!
  act(() => one(sleep).onerror!())
  expect(shown(container)).toEqual([])
  act(() => one(stand).onload!())
  expect(shown(container)).toEqual([stand])
})

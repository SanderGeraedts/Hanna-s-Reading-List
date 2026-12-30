import { afterEach, expect, it, vi } from 'vitest'
import type { Ask } from './painter'
import { makePainter } from './painter'

/** What a worker sends back reaches the page as it is (T-0311). */

afterEach(() => vi.unstubAllGlobals())

it('asks the worker for a macaron and hands its bare spots on, without an ImageBitmap', async () => {
  const spots = { width: 2, height: 2, data: new Uint8ClampedArray(16) }
  const asked: Ask[] = []
  vi.stubGlobal('OffscreenCanvas', class {})
  vi.stubGlobal('createImageBitmap', () => expect.fail('no ImageBitmap for a macaron'))
  vi.stubGlobal(
    'Worker',
    class {
      onmessage?: (e: unknown) => void
      postMessage(a: Ask) {
        asked.push(a)
        this.onmessage?.({ data: { id: a.id, painted: spots } })
      }
      terminate() {}
    },
  )
  const job = { model: 'stand' as const, px: 2, colours: {} as never, face: {} as never }
  expect(await makePainter().macaron(job)).toBe(spots)
  expect(asked).toEqual([{ id: 1, job: { do: 'macaron', ...job } }])
})

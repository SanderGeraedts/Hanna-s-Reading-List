import { afterEach, describe, expect, it, vi } from 'vitest'
import { webglAvailable } from './pageHooks'

afterEach(() => vi.restoreAllMocks())

describe('whether this browser can draw 3D (T-0314)', () => {
  it('asks again after a no, remembers a yes, and gives its one test canvas back', () => {
    const loseContext = vi.fn()
    const ask = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(webglAvailable()).toBe(false)
    ask.mockClear()
    ask.mockReturnValue({ getExtension: () => ({ loseContext }) } as unknown as RenderingContext)
    for (let i = 0; i < 45; i++) expect(webglAvailable()).toBe(true)
    expect(ask).toHaveBeenCalledTimes(1)
    expect(loseContext).toHaveBeenCalledTimes(1)
  })
})

import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useRoom } from './useRoom'

/** The font on the page; its picker is on ⚙️ Settings (SettingsPage.test.tsx). */

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.font
  document.head.querySelectorAll('link[data-look-font]').forEach((l) => l.remove())
})

describe('on the page', () => {
  it('starts with the round titles and loads no extra font', () => {
    renderHook(() => useRoom())
    expect(document.documentElement.dataset.font).toBe('clean')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(document.head.querySelector('link[data-look-font]')).toBeNull()
  })

  it('keeps every font on this device', () => {
    const { result } = renderHook(() => useRoom())
    for (const font of ['bookish', 'round', 'handwritten', 'clean'] as const) {
      act(() => result.current[1]({ ...result.current[0], font }))
      expect(document.documentElement.dataset.font).toBe(font)
      expect(JSON.parse(localStorage.getItem('hannas-reading-list:room') ?? '{}').font).toBe(font)
    }
  })

  it('loads only the chosen font, once', () => {
    const { result } = renderHook(() => useRoom())
    act(() => result.current[1]({ ...result.current[0], font: 'round' }))
    act(() => result.current[1]({ ...result.current[0], font: 'clean' }))
    act(() => result.current[1]({ ...result.current[0], font: 'round' }))
    const links = [...document.head.querySelectorAll<HTMLLinkElement>('link[data-look-font]')]
    expect(links.map((l) => l.dataset.lookFont)).toEqual(['round'])
    expect(links[0].href).toContain('family=Nunito')
    expect(document.documentElement.dataset.font).toBe('round')
  })
})

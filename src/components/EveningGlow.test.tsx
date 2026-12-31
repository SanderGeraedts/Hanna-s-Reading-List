import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EveningGlow } from './EveningGlow'
import { LOOKS } from '#/lib/roomMoment'
import { BULB_DAY, BULB_NIGHT } from './Decorations'

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`)
  if (at < 0) throw new Error(`${selector} is not styled`)
  return css.slice(at, css.indexOf('}', at))
}

describe('the evening glow over the room (T-0140)', () => {
  it('lies over the room only in the evening', () => {
    expect(render(<EveningGlow look={LOOKS.noon} />).container.innerHTML).toBe('')
    const { container } = render(<EveningGlow look={LOOKS.evening} />)
    expect(container.querySelectorAll('.evening-dusk, .evening-tint')).toHaveLength(2)
    for (const el of container.children) expect(el.getAttribute('aria-hidden')).toBe('true')
  })

  it('lets every tap through and only blends with the drawing, warm and soft', () => {
    for (const selector of ['.evening-dusk', '.evening-tint']) {
      const r = rule(selector)
      expect(r).toContain('pointer-events: none')
      expect(r).toContain('position: absolute')
    }
    expect(rule('.evening-tint')).toContain('mix-blend-mode: soft-light')
    expect(rule('.evening-dusk')).toContain('mix-blend-mode: multiply')
  })

  it('turns the fairy lights a deeper amber in the evening', () => {
    expect(BULB_NIGHT[0]).toBe(1)
    expect(BULB_NIGHT[1]).toBeLessThan(BULB_DAY[1])
    expect(BULB_NIGHT[2]).toBeLessThan(BULB_DAY[2])
  })
})

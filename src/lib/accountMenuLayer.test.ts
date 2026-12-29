import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replaceAll('\r\n', '\n')
/** the z-index of a rule that has one */
const layer = (selector: string) => {
  const layers = css
    .split('\n' + selector + ' {')
    .slice(1)
    .map((rest) => /z-index:\s*(\d+)/.exec(rest.slice(0, rest.indexOf('}')))?.[1])
    .filter(Boolean)
  expect(layers, selector).toHaveLength(1)
  return Number(layers[0])
}

describe('the account menu on the phone’s shelf (T-0274)', () => {
  it('lies over the shelf bar and its filters, so ⚙️ Settings can be tapped', () => {
    expect(layer('.account-menu')).toBeGreaterThan(layer('.shelf-bar > .shelf-filters'))
  })
  it('stays inside the header’s own layer, under pop-ups and level with the bottom bar', () => {
    expect(layer('.topbar')).toBe(2)
  })
})

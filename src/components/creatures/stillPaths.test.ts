import { describe, expect, it } from 'vitest'
import { STILLS_VERSION, creatureStill, stillFile, stillNames } from './stillPaths'

describe('creature picture addresses (5 Dec 2026)', () => {
  it('carry the pictures version, so a phone that kept the old pictures fetches the new ones', () => {
    expect(creatureStill('red-fox', 'grown')).toBe(`/creatures/red-fox-grown.webp?v=${STILLS_VERSION}`)
    expect(creatureStill('red-fox', 'baby', true)).toContain('?v=')
  })

  it('keep the plain file names for the files themselves', () => {
    expect(stillFile('red-fox', 'grown', true)).toBe('red-fox-grown-shiny.webp')
    expect(stillNames().every((n) => !n.includes('?'))).toBe(true)
  })
})

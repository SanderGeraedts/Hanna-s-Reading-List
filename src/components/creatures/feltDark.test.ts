import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { speciesById } from '#/lib/creatures/species'
import { FELT_DARK, sharedCreatureMaterials } from './model'

/** The linear luminance the felt shader reads from a baked vertex colour. */
function luminance(hex: string): number {
  const c = new THREE.Color(hex)
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
}

describe('dark felt stays dark (Hanna, 5 December 2026)', () => {
  it('fades the felt sheen with the colour in the felt shader', () => {
    const felt = sharedCreatureMaterials().felt
    const shader = { fragmentShader: 'void main() {\n#include <lights_physical_fragment>\n}', vertexShader: '', uniforms: {} }
    felt.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer)
    expect(shader.fragmentShader).toContain('#include <lights_physical_fragment>')
    expect(shader.fragmentShader).toMatch(/material\.sheenColor = mix\(/)
    expect(shader.fragmentShader).toContain(`smoothstep( ${FELT_DARK.from.toFixed(3)}, ${FELT_DARK.to.toFixed(3)}`)
  })

  it('counts the panda and penguin blacks as dark, and the fox socks and lighter felt as not', () => {
    for (const id of ['giant-panda', 'african-penguin'] as const) expect(luminance(speciesById(id).palette.accent), id).toBeLessThan(FELT_DARK.to)
    expect(luminance(speciesById('adelie-penguin').palette.body)).toBeLessThan(FELT_DARK.to)
    expect(luminance(speciesById('red-fox').palette.accent)).toBeGreaterThanOrEqual(FELT_DARK.to)
    expect(luminance(speciesById('red-squirrel').shinyPalette.body)).toBeGreaterThanOrEqual(FELT_DARK.to)
    expect(luminance(speciesById('koala').palette.accent)).toBeGreaterThanOrEqual(FELT_DARK.to)
  })
})

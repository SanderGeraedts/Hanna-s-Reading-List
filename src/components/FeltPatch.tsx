import type { ReactNode } from 'react'
import { FELT, patchPath } from '#/lib/feltPatch'
import type { FeltColour, PatchShape } from '#/lib/feltPatch'

/**
 * Sewn-on felt patches (T-0230, Hanna 17 Dec 2026): the albums' stickers and the month stamps,
 * cut from muted felt with a dashed stitch a little inside the edge and a soft shadow under them.
 * The felt is the Valley's technique (ValleyArt's FeltFilter: a wobbly cut, fine fibres, a soft rim
 * and a shadow), in one shared filter: render `FeltDefs` once on the page, never per patch.
 */

export const FELT_FILTER = 'felt-patch'
export const YARN_FILTER = 'felt-yarn'

/** The page's one block of felt filters: `felt-patch` for patches, `felt-yarn` for a ring's yarn. */
export function FeltDefs() {
  return (
    <svg className="felt-defs" width="0" height="0" aria-hidden focusable="false">
      <defs>
        <filter id={FELT_FILTER} x="-15%" y="-15%" width="135%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves={2} seed={7} result="wob" />
          <feDisplacementMap in="SourceGraphic" in2="wob" scale={1.6} xChannelSelector="R" yChannelSelector="G" result="cut" />
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves={1} seed={3} result="fibre" />
          <feDisplacementMap in="cut" in2="fibre" scale={0.7} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
          <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
          <feGaussianBlur in="alpha" stdDeviation={1.2} result="soft" />
          <feComposite in="alpha" in2="soft" operator="arithmetic" k2={0.35} k3={-0.35} result="rim" />
          <feGaussianBlur in="alpha" stdDeviation={1.1} result="spread" />
          <feOffset in="spread" dx={0.4} dy={1.3} result="drop" />
          <feColorMatrix in="drop" type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0.5 0" result="shadow" />
          <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.18  0.34 0 0 0 -0.12" result="darkF" />
          <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.93  0 -0.34 0 0 0.14" result="lightF" />
          <feComposite in="darkF" in2="fuzz" operator="in" result="darkIn" />
          <feComposite in="lightF" in2="fuzz" operator="in" result="lightIn" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="fuzz" />
            <feMergeNode in="rim" />
            <feMergeNode in="darkIn" />
            <feMergeNode in="lightIn" />
          </feMerge>
        </filter>
        {/* yarn: a fuzzy edge and twisted fibres along a thick stroke, with a small shadow */}
        <filter id={YARN_FILTER} x="-15%" y="-15%" width="130%" height="135%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves={1} seed={5} result="fibre" />
          <feDisplacementMap in="SourceGraphic" in2="fibre" scale={0.9} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
          <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
          <feGaussianBlur in="alpha" stdDeviation={0.6} result="spread" />
          <feOffset in="spread" dx={0.2} dy={0.7} result="drop" />
          <feColorMatrix in="drop" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.07  0 0 0 0 0.05  0 0 0 0.55 0" result="shadow" />
          <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.18  0.4 0 0 0 -0.14" result="darkF" />
          <feComposite in="darkF" in2="fuzz" operator="in" result="darkIn" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="fuzz" />
            <feMergeNode in="darkIn" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  )
}

/**
 * One felt patch with its picture on top. `sewn` false is the empty place a patch will go:
 * only its stitch outline, faint. The patch is a picture; its label belongs to its parent.
 */
export function FeltPatch({
  shape,
  colour,
  children,
  sewn = true,
  className = '',
}: {
  shape: PatchShape
  colour: FeltColour
  children?: ReactNode
  sewn?: boolean
  className?: string
}) {
  return (
    <span className={`felt-patch ${sewn ? 'sewn' : 'to-sew'} ${className}`} aria-hidden>
      <svg viewBox="0 0 40 40" focusable="false">
        {sewn && (
          <g filter={`url(#${FELT_FILTER})`}>
            <path d={patchPath(shape)} fill={FELT[colour]} />
          </g>
        )}
        <path className="felt-stitch" d={patchPath(shape, sewn ? 0.78 : 0.92)} />
      </svg>
      {children != null && <span className="felt-patch-pic">{children}</span>}
    </span>
  )
}

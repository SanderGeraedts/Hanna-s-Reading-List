/**
 * A felt filter for small stuffed felt toys (the Veg patch's vegetables, T-0223; the aquarium's
 * fish, T-0224), the Valley's felt technique (T-0231: a wobbly hand-cut edge, fine fibres, a soft
 * shadow under the piece) at toy size, plus a soft light from the top left on a blurred copy of
 * the shape, so every piece looks lightly stuffed: rounder in the middle, shaded towards its edge.
 * Drawn in a box of about 40–100 units. One filter per page, in the page's one defs block.
 */
export function PlushFelt({ id, shadow = 0.32 }: { id: string; shadow?: number }) {
  return (
    <filter id={id} x="-15%" y="-15%" width="135%" height="140%" colorInterpolationFilters="sRGB">
      {/* the hand-cut edge and the fibres along it */}
      <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves={2} seed={5} result="wob" />
      <feDisplacementMap in="SourceGraphic" in2="wob" scale={1.3} xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves={1} seed={2} result="fibre" />
      <feDisplacementMap in="cut" in2="fibre" scale={0.8} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
      <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
      {/* stuffing: light on a soft copy of the shape, from the top left */}
      <feGaussianBlur in="alpha" stdDeviation={1.7} result="bump" />
      <feDiffuseLighting in="bump" surfaceScale={3.2} diffuseConstant={1} lightingColor="#ffffff" result="light">
        <feDistantLight azimuth={225} elevation={52} />
      </feDiffuseLighting>
      <feComposite in="fuzz" in2="light" operator="arithmetic" k1={1.05} k2={0.2} result="litAll" />
      <feComposite in="litAll" in2="fuzz" operator="in" result="lit" />
      {/* the soft shadow it casts */}
      <feGaussianBlur in="alpha" stdDeviation={1.1} result="spread" />
      <feOffset in="spread" dx={0.5} dy={1.3} result="drop" />
      <feColorMatrix in="drop" type="matrix" values={`0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 ${shadow} 0`} result="shade" />
      {/* fibres: faint dark and light specks in the felt */}
      <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.2  0.32 0 0 0 -0.13" result="darkF" />
      <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.94  0 -0.32 0 0 0.14" result="lightF" />
      <feComposite in="darkF" in2="fuzz" operator="in" result="darkIn" />
      <feComposite in="lightF" in2="fuzz" operator="in" result="lightIn" />
      <feMerge>
        <feMergeNode in="shade" />
        <feMergeNode in="lit" />
        <feMergeNode in="darkIn" />
        <feMergeNode in="lightIn" />
      </feMerge>
    </filter>
  )
}

/** The thread colours: cream on dark or bright felt, warm brown on pale felt. */
export const THREAD = '#fbf5ea'
export const THREAD_DARK = '#7d6450'

/** A running stitch a little inside a felt edge. */
export const stitch = (colour = THREAD, w = 0.8, dash = '1.6 1.3', opacity = 0.9) => ({
  fill: 'none',
  stroke: colour,
  strokeWidth: w,
  strokeDasharray: dash,
  strokeLinecap: 'round' as const,
  opacity,
})

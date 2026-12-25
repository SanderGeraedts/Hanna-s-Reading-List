/**
 * The bookshop's felt filter (T-0230 round 2, Hanna 24 Dec 2026), for its felt toys only: the
 * napping cat, the visiting dog and the customers. The Night page's `NightFelt` (a wobbly hand-cut
 * edge, fine fibres, a soft light from the top left, a soft shadow) scaled down about four times,
 * for pieces of 4–8 units in the shop's 150 × 80 drawing. One per drawing, in its own defs.
 */
export function ShopFelt({ id }: { id: string }) {
  return (
    <filter id={id} x="-25%" y="-25%" width="150%" height="155%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves={2} seed={5} result="wob" />
      <feDisplacementMap in="SourceGraphic" in2="wob" scale={0.16} xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feTurbulence type="fractalNoise" baseFrequency="10" numOctaves={1} seed={2} result="fibre" />
      <feDisplacementMap in="cut" in2="fibre" scale={0.08} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
      <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
      <feGaussianBlur in="alpha" stdDeviation={0.22} result="bump" />
      <feDiffuseLighting in="bump" surfaceScale={1.4} diffuseConstant={1} lightingColor="#ffffff" result="light">
        <feDistantLight azimuth={225} elevation={55} />
      </feDiffuseLighting>
      <feComposite in="fuzz" in2="light" operator="arithmetic" k1={1.05} k2={0.2} result="litAll" />
      <feComposite in="litAll" in2="fuzz" operator="in" result="lit" />
      <feGaussianBlur in="alpha" stdDeviation={0.15} result="spread" />
      <feOffset in="spread" dx={0.06} dy={0.18} result="drop" />
      <feColorMatrix in="drop" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0.3 0" result="shade" />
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

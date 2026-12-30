/**
 * The small felt filter of the Passport's pages (made for the Night page, T-0229, which has 3D toys since T-0304): `PlushFelt`'s steps (a wobbly
 * hand-cut edge, fine fibres, a soft light from the top left, a soft shadow) scaled down for
 * pieces of 15–25 units, so a sheep's wool bumps, legs and head read as felt without blurring
 * away. One per scene, in the scene's own defs (the share copy carries its own).
 */
export function NightFelt({ id }: { id: string }) {
  return (
    <filter id={id} x="-20%" y="-20%" width="140%" height="145%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves={2} seed={5} result="wob" />
      <feDisplacementMap in="SourceGraphic" in2="wob" scale={0.6} xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feTurbulence type="fractalNoise" baseFrequency="3" numOctaves={1} seed={2} result="fibre" />
      <feDisplacementMap in="cut" in2="fibre" scale={0.3} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
      <feColorMatrix in="fuzz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="alpha" />
      <feGaussianBlur in="alpha" stdDeviation={0.7} result="bump" />
      <feDiffuseLighting in="bump" surfaceScale={1.6} diffuseConstant={1} lightingColor="#ffffff" result="light">
        <feDistantLight azimuth={225} elevation={52} />
      </feDiffuseLighting>
      <feComposite in="fuzz" in2="light" operator="arithmetic" k1={1.05} k2={0.2} result="litAll" />
      <feComposite in="litAll" in2="fuzz" operator="in" result="lit" />
      <feGaussianBlur in="alpha" stdDeviation={0.5} result="spread" />
      <feOffset in="spread" dx={0.2} dy={0.6} result="drop" />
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

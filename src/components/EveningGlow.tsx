import type { Rgba, RoomLook } from '#/lib/roomMoment'

/** a round layer from one colour in the middle to another at the edges; `share`: how much of it */
const round = ([middle, edge]: [Rgba, Rgba], share = 1) => {
  const css = ([r, g, b, a]: Rgba) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.round(a * share * 1000) / 1000})`
  return `radial-gradient(ellipse 85% 70% at 50% 60%, ${css(middle)}, ${css(edge)})`
}

/**
 * The evening's warm glow over the 3D room (Day & night, T-0140): two layers over the
 * drawing, a touch of dusk (multiply) and a cream glow (soft-light), styled in
 * styles.css; their colours come with the hour (roomMoment, D-0168), so dusk falls and the quiet
 * night comes slowly. They add no light and no draw call (D-0045 §3, §6), recolour no spine,
 * wood or wallpaper (D-0027, D-0022), and taps go through them. Nothing by day.
 */
export function EveningGlow({ look, phone = false }: { look: Pick<RoomLook, 'glow' | 'dusk'>; phone?: boolean }) {
  return (
    <>
      {/* a phone's small picture gets a little less of the dark edge */}
      {look.dusk[1][3] > 0 && <div className="evening-dusk" aria-hidden style={{ background: round(look.dusk, phone ? 0.7 : 1) }} />}
      {look.glow[1][3] > 0 && <div className="evening-tint" aria-hidden style={{ background: round(look.glow) }} />}
    </>
  )
}

/**
 * The evening's warm glow over the 3D room (Day & night, T-0140): two layers over the
 * drawing, a touch of dusk (multiply) and an amber glow (soft-light), styled in
 * styles.css. They add no light and no draw call (D-0045 §3, §6), recolour no spine,
 * wood or wallpaper (D-0027, D-0022), and taps go through them. Nothing by day.
 */
export function EveningGlow({ night }: { night: boolean }) {
  if (!night) return null
  return (
    <>
      <div className="evening-dusk" aria-hidden />
      <div className="evening-tint" aria-hidden />
    </>
  )
}

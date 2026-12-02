import { useHoliday } from './StreakContext'

/** The suitcase's size: width, height (with the handle), depth. */
export const SUITCASE = { w: 0.2, h: 0.15, d: 0.07, handle: 0.027 }

/**
 * Where the suitcase stands (UX review, 30 November 2026): on the floor in front of the case,
 * a little right of the middle, between the dog's basket with its bowl and toys (left) and the
 * Christmas tree and the season's piece (right foot), with room on every side. Close to the
 * case's front, because a nearer spot on the floor sits lower on the screen and was cut off at
 * 1280×800. Never in her dog's corner left of the case, where the basket stands since the armchair
 * went (30 Nov); the computer's camera keeps the floor in front of the case in view (roomFraming).
 */
export function suitcaseSpot(caseWidth: number, front: number): { x: number; z: number; turn: number } {
  const side = caseWidth / 2
  // midway between the toys' right end (about 0.76 from the case's left side) and the season's
  // piece's left end (about 0.3 from its right side), never past either
  // the tall computer case (D-0134) is narrow: no room for it lying lengthways between them, so it
  // stands further forward, right of the toys and in front of the season's piece (still in the view's floor reach)
  if (side - 0.45 < -side + 0.9) return { x: -side + 0.905, z: front + 0.488, turn: 0 }
  const x = Math.min(side - 0.45, Math.max(-side + 0.9, 0.23))
  return { x, z: front + 0.05, turn: 0 }
}

/**
 * Holiday mode (30 November 2026): a small pastel suitcase on the floor in front of the case
 * while a holiday is on. A handful of boxes, no textures, nothing to tap: it only says "holiday".
 */
export function HolidaySuitcase({ caseWidth, front }: { caseWidth: number; front: number }) {
  const { on } = useHoliday()
  if (!on) return null
  const { w, h, d } = SUITCASE
  const spot = suitcaseSpot(caseWidth, front)
  return (
    <group name="holiday-suitcase" position={[spot.x, 0, spot.z]} rotation={[0, spot.turn, 0]}>
      {/* the case, on its side wheels */}
      <mesh position={[0, h / 2 + 0.008, 0]} castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#f4a9a0" roughness={0.6} />
      </mesh>
      {/* two straps */}
      {[-w / 4, w / 4].map((x) => (
        <mesh key={x} position={[x, h / 2 + 0.008, 0]}>
          <boxGeometry args={[0.014, h + 0.002, d + 0.002]} />
          <meshStandardMaterial color="#8a6440" roughness={0.7} />
        </mesh>
      ))}
      {/* the handle on top */}
      <mesh position={[0, h + 0.022, 0]}>
        <boxGeometry args={[0.07, 0.01, 0.012]} />
        <meshStandardMaterial color="#5a4a3a" roughness={0.6} />
      </mesh>
      {[-0.03, 0.03].map((x) => (
        <mesh key={x} position={[x, h + 0.013, 0]}>
          <boxGeometry args={[0.008, 0.018, 0.01]} />
          <meshStandardMaterial color="#5a4a3a" roughness={0.6} />
        </mesh>
      ))}
      {/* a sun sticker */}
      <mesh position={[-w / 2 + 0.035, h * 0.7, d / 2 + 0.002]}>
        <circleGeometry args={[0.018, 16]} />
        <meshStandardMaterial color="#f6d56b" roughness={0.5} />
      </mesh>
      {/* little wheels */}
      {[-w / 2 + 0.02, w / 2 - 0.02].map((x) => (
        <mesh key={x} position={[x, 0.008, 0]}>
          <boxGeometry args={[0.016, 0.016, d * 0.7]} />
          <meshStandardMaterial color="#3d3530" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

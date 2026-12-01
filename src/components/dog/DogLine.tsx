import { dogLine } from '#/lib/dog/walks'
import { useDog } from './DogContext'

/**
 * The one dog line inside Reading today (T-0155 Design §5, D-0123 §7): "🐾 <name>: 312 of 800 km ·
 * next: Burgos", "🐾 Pick your first walk", "🐾 <name>: where next?" or "🐾 Meet your dog". The
 * whole line opens her panel (or Meet your dog). It waits for the shelf, so no "Pick" flashes for
 * a route already picked, and it wraps only between whole bits. Nothing else new on the dashboard.
 */
export function DogLine() {
  const dog = useDog()
  if (!dog?.ready) return null
  const line = dogLine({ met: dog.met, name: dog.name, dog: dog.dog, view: dog.walk.view })
  return (
    <button type="button" className="darts-line dog-line small-text wraps" onClick={(e) => dog.openPanel(e.currentTarget)} aria-label={line.label}>
      {line.bits.map((b, i) => (
        <span key={i} className="dog-line-bit" aria-hidden>
          {b}
        </span>
      ))}
    </button>
  )
}

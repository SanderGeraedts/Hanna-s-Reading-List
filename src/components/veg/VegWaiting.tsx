import { allCooked } from '#/lib/veg/patch'
import type { Veg } from '#/lib/veg/store'

/**
 * Every recipe in the 🥕 Veg patch's cookbook cooked (Hanna, T-0189): a small line in Waiting for
 * you that stays until the cookbook grows. It compares her cooked recipes with the catalogue, so
 * adding recipes in a later change clears it by itself.
 */
export function vegAllCookedLine(veg: Veg | undefined, onOpen: (() => void) | undefined) {
  if (!allCooked(veg)) return undefined
  return (
    <ul className="waiting-list">
      <li>
        <span className="badge-icon" aria-hidden>
          🥕
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>You cooked every recipe in your Veg patch cookbook.</strong>
          </p>
          <p className="muted small-text">
            Ask Claude for new recipes.{' '}
            {onOpen && (
              <button type="button" className="link-btn" onClick={onOpen}>
                Open the Veg patch
              </button>
            )}
          </p>
        </div>
      </li>
    </ul>
  )
}

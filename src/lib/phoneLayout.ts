/**
 * Where the phone layout starts (T-0270): below 600 px wide. From 600 px the app keeps the
 * computer layout (menu at the top, no tab bar at the bottom), squeezed. styles.css uses the
 * same numbers: `@media (max-width: 599px)` for the phone, `(min-width: 600px)` for the computer.
 */
export const PHONE_MAX_WIDTH = 599
/** a phone-sized window */
export const PHONE_QUERY = `(max-width: ${PHONE_MAX_WIDTH}px)`
/** a phone-sized window, or any screen you touch with a finger (lighter 3D, bigger targets) */
export const PHONE_OR_TOUCH_QUERY = `${PHONE_QUERY}, (pointer: coarse)`

/**
 * Where the phone layout starts (T-0270): below 600 px wide, or a touch screen that is short
 * (a phone held sideways, 500 px high or less). From 600 px a computer window keeps the computer
 * layout (menu at the top, no tab bar at the bottom), squeezed. styles.css uses the same
 * numbers: `@media (max-width: 599px), (pointer: coarse) and (max-height: 500px)` for the phone,
 * and `(min-width: 600px)` with `(pointer: fine)`, `(pointer: none)` or `(min-height: 501px)`
 * for the computer.
 */
export const PHONE_MAX_WIDTH = 599
/** a short touch screen still gets the phone layout, whatever its width */
export const SHORT_TOUCH_MAX_HEIGHT = 500
const SHORT_TOUCH = `(pointer: coarse) and (max-height: ${SHORT_TOUCH_MAX_HEIGHT}px)`
/** a phone, upright or held sideways */
export const PHONE_QUERY = `(max-width: ${PHONE_MAX_WIDTH}px), ${SHORT_TOUCH}`
/** a phone-sized window, or any screen you touch with a finger (lighter 3D, bigger targets) */
export const PHONE_OR_TOUCH_QUERY = `(max-width: ${PHONE_MAX_WIDTH}px), (pointer: coarse)`
/** PHONE_QUERY for a known size; `touch` is whether the pointer is a finger */
export const isPhoneLayout = (width: number, height: number, touch: boolean) =>
  width <= PHONE_MAX_WIDTH || (touch && height <= SHORT_TOUCH_MAX_HEIGHT)

/** The sizes the 🌙 Night scene is drawn at, in its own units. Every size has hill pictures of its own (T-0304). */

export interface SceneSize {
  w: number
  h: number
}

/** about two thirds of a phone's height (the scene is drawn full width) */
export const PHONE_SCENE: SceneSize = { w: 360, h: 560 }
export const WIDE_SCENE: SceneSize = { w: 800, h: 430 }

/** The share picture's two shapes, drawn at twice this; its line of words stands at the foot. */
export const SHARE_HILL = {
  square: { w: 540, h: 540, skyPart: 0.54, foot: 52 },
  tall: { w: 540, h: 960, skyPart: 0.74, foot: 52 },
} as const

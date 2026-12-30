/** This browser's storage, or none: a browser that refuses it already throws when you only name it. */
export function deviceStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

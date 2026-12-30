/** This browser's storage, or none: a browser that refuses it already throws when you only name it. */
export function deviceStorage(kind: 'local' | 'session' = 'local'): Storage | undefined {
  try {
    return kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage
  } catch {
    return undefined
  }
}

import type { TabId } from './BookPanel'

let wantedTab: TabId | null = null
export function openNextBookOn(tab: TabId | 'details' | 'looks') {
  wantedTab = tab === 'details' || tab === 'looks' ? 'more' : tab
}
/** the wanted tab without taking it (BookPanel's first render) */
export const peekWantedTab = (): TabId | null => wantedTab
export function takeWantedTab(): TabId | null {
  const t = wantedTab
  wantedTab = null
  return t
}

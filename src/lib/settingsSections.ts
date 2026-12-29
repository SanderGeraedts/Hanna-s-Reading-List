/**
 * The cards of the ⚙️ Settings page (T-0274), in order: `?view=settings&section=darts` opens the page
 * at that card. Its own small file, so the route can check the address without loading the page.
 */
export const SETTINGS_SECTIONS = [
  { id: 'app', label: 'App' },
  { id: 'colours', label: 'Colours' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'darts', label: 'Darts' },
  { id: 'room', label: 'Room' },
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]['id']

export const isSettingsSection = (x: unknown): x is SettingsSection => SETTINGS_SECTIONS.some((s) => s.id === x)

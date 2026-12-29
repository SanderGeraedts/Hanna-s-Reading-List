import { IS_DARK_NOW } from './daylight'

/**
 * The page's look before the app has started (T-0290): night mode, the wallpaper and candlelight go
 * on <html> before the first paint, so opening the app in bed never shows a paler page first. Night
 * mode and the wallpaper come from what this browser kept; whether the sun is down is worked out
 * here, so the first opening of an evening is right too. `useRoom` keeps it up to date from there.
 */

export const ROOM_KEY = 'hannas-reading-list:room'

/** The colour round the page (the phone's status bar): the header's own, `--header-fade` in styles.css. */
export function barColour(night: boolean, midnight: boolean, candle: boolean): string {
  return night ? '#2a2230' : midnight ? (candle ? '#2a2d50' : '#1e2858') : candle ? '#e3d6df' : '#f6f8ff'
}

/** Puts the bar's colour in <meta name="theme-color">, made here so the server's page needs none. */
export function setBarColour(colour: string): void {
  let meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.content = colour
}

/** The script in <head>: small, on its own, and silent when storage is blocked. */
export const firstLookScript = (): string =>
  `(function(){try{var r={},d=document.documentElement.dataset;try{r=JSON.parse(localStorage.getItem('${ROOM_KEY}'))||{}}catch(e){}` +
  `var n=r.night==='on'||(r.night!=='off'&&!!window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches),` +
  `m=r.wallpaper==='midnight',c=n||${IS_DARK_NOW};` +
  `d.night=n?'on':'off';d.wallpaper=m?'midnight':'lavender';d.candle=c?'on':'off';` +
  `var t=document.createElement('meta');t.name='theme-color';` +
  `t.content=n?'${barColour(true, false, true)}':m?(c?'${barColour(false, true, true)}':'${barColour(false, true, false)}'):c?'${barColour(false, false, true)}':'${barColour(false, false, false)}';` +
  `document.head.appendChild(t)}catch(e){}})()`

/**
 * The walks' routes (D-0123 §1, T-0155): the app's own list, each with a letter (saved in the
 * dog key's `r` and `f`, D-0120), a name, its real towns in order with the kilometres from the
 * start, and its badge. Town lists and distances are public geography; nothing is fetched.
 * The books' countries route is built from `b` (ISO codes, fixed when she picks it).
 */

export interface Town {
  name: string
  /** kilometres from the start */
  km: number
  lat: number
  lon: number
}

export interface Route {
  letter: string
  name: string
  line: string
  badge: { id: string; icon: string; name: string }
  /** the pastel of her scarf and the postcards (D-0112) */
  pastel: 'blue' | 'butter' | 'mint' | 'pink'
  towns: Town[]
}

const t = (name: string, km: number, lat: number, lon: number): Town => ({ name, km, lat, lon })

export const DUTCH_COAST: Route = {
  letter: 'c',
  name: 'Dutch coast',
  line: 'Cadzand to Den Helder and the Wadden, along the sea',
  badge: { id: 'walk-coast', icon: '🌊', name: 'Coast walker' },
  pastel: 'blue',
  towns: [
    t('Cadzand', 0, 51.37, 3.38),
    t('Vlissingen', 25, 51.44, 3.57),
    t('Domburg', 45, 51.56, 3.5),
    t('Renesse', 75, 51.73, 3.77),
    t('Ouddorp', 92, 51.81, 3.93),
    t('Hoek van Holland', 130, 51.98, 4.13),
    t('Scheveningen', 150, 52.11, 4.28),
    t('Noordwijk', 172, 52.24, 4.43),
    t('Zandvoort', 192, 52.37, 4.53),
    t('IJmuiden', 205, 52.46, 4.61),
    t('Egmond aan Zee', 225, 52.62, 4.63),
    t('Petten', 245, 52.77, 4.66),
    t('Den Helder', 270, 52.96, 4.76),
    t('Den Oever', 300, 52.93, 5.04),
    t('Harlingen', 345, 53.17, 5.42),
    t('Holwerd', 385, 53.37, 5.9),
    t('Lauwersoog', 415, 53.4, 6.21),
    t('Pieterburen', 440, 53.4, 6.45),
    t('Delfzijl', 478, 53.33, 6.92),
    t('Nieuw Statenzijl', 500, 53.23, 7.21),
  ],
}

export const CAMINO: Route = {
  letter: 's',
  name: 'Camino de Santiago',
  line: 'Saint-Jean to Santiago, over the mountains',
  badge: { id: 'walk-camino', icon: '🐚', name: 'Pilgrim of Santiago' },
  pastel: 'butter',
  towns: [
    t('Saint-Jean-Pied-de-Port', 0, 43.16, -1.24),
    t('Roncesvalles', 25, 43.01, -1.32),
    t('Pamplona', 68, 42.81, -1.64),
    t('Puente la Reina', 92, 42.67, -1.81),
    t('Estella', 114, 42.67, -2.03),
    t('Logroño', 160, 42.47, -2.45),
    t('Nájera', 189, 42.42, -2.73),
    t('Santo Domingo de la Calzada', 210, 42.44, -2.95),
    t('Burgos', 278, 42.34, -3.7),
    t('Frómista', 342, 42.27, -4.41),
    t('Sahagún', 400, 42.37, -5.03),
    t('León', 455, 42.6, -5.57),
    t('Astorga', 505, 42.46, -6.06),
    t('Ponferrada', 565, 42.55, -6.6),
    t('O Cebreiro', 620, 42.71, -7.04),
    t('Sarria', 665, 42.78, -7.41),
    t('Portomarín', 688, 42.81, -7.62),
    t('Melide', 735, 42.91, -8.01),
    t('Arzúa', 750, 42.93, -8.16),
    t('Santiago de Compostela', 800, 42.88, -8.54),
  ],
}

export const HIGHLAND: Route = {
  letter: 'h',
  name: 'West Highland Way',
  line: 'Milngavie to Fort William, lochs and hills',
  badge: { id: 'walk-highland', icon: '🏔️', name: 'Highlander' },
  pastel: 'mint',
  towns: [
    t('Milngavie', 0, 55.94, -4.32),
    t('Drymen', 19, 56.07, -4.45),
    t('Balmaha', 30, 56.08, -4.54),
    t('Rowardennan', 41, 56.15, -4.64),
    t('Inversnaid', 52, 56.24, -4.69),
    t('Inverarnan', 63, 56.33, -4.72),
    t('Crianlarich', 73, 56.39, -4.62),
    t('Tyndrum', 83, 56.44, -4.71),
    t('Bridge of Orchy', 94, 56.52, -4.77),
    t('Kingshouse', 113, 56.65, -4.84),
    t('Kinlochleven', 126, 56.71, -4.96),
    t('Fort William', 150, 56.82, -5.11),
  ],
}

export const BOOKS_LETTER = 'b'
export const BOOKS_BADGE = { id: 'walk-world', icon: '🌍', name: 'World walker' }
export const KM_PER_COUNTRY = 120
export const MAX_COUNTRY_STOPS = 16

/** The fixed routes, in the picker's order (the books' countries card comes last). */
export const FIXED_ROUTES: readonly Route[] = [DUTCH_COAST, CAMINO, HIGHLAND]

/**
 * Countries her books can be set in, by the world map's names (world-atlas), with their ISO
 * alpha-2 code, a short name and a point near the middle (public geography). A country that is
 * not here simply isn't a stop.
 */
export const COUNTRIES: Record<string, { code: string; short: string; lat: number; lon: number }> = {
  Netherlands: { code: 'NL', short: 'the Netherlands', lat: 52.2, lon: 5.3 },
  Belgium: { code: 'BE', short: 'Belgium', lat: 50.6, lon: 4.6 },
  Luxembourg: { code: 'LU', short: 'Luxembourg', lat: 49.8, lon: 6.1 },
  Germany: { code: 'DE', short: 'Germany', lat: 51.1, lon: 10.4 },
  France: { code: 'FR', short: 'France', lat: 46.6, lon: 2.4 },
  'United Kingdom': { code: 'GB', short: 'the United Kingdom', lat: 53.0, lon: -1.8 },
  Ireland: { code: 'IE', short: 'Ireland', lat: 53.3, lon: -8.0 },
  Denmark: { code: 'DK', short: 'Denmark', lat: 56.0, lon: 9.5 },
  Norway: { code: 'NO', short: 'Norway', lat: 61.0, lon: 9.0 },
  Sweden: { code: 'SE', short: 'Sweden', lat: 60.5, lon: 15.5 },
  Finland: { code: 'FI', short: 'Finland', lat: 62.5, lon: 26.0 },
  Iceland: { code: 'IS', short: 'Iceland', lat: 64.9, lon: -18.6 },
  Estonia: { code: 'EE', short: 'Estonia', lat: 58.7, lon: 25.5 },
  Latvia: { code: 'LV', short: 'Latvia', lat: 56.9, lon: 24.6 },
  Lithuania: { code: 'LT', short: 'Lithuania', lat: 55.2, lon: 23.9 },
  Poland: { code: 'PL', short: 'Poland', lat: 52.1, lon: 19.4 },
  Czechia: { code: 'CZ', short: 'Czechia', lat: 49.8, lon: 15.5 },
  Slovakia: { code: 'SK', short: 'Slovakia', lat: 48.7, lon: 19.7 },
  Austria: { code: 'AT', short: 'Austria', lat: 47.6, lon: 14.1 },
  Switzerland: { code: 'CH', short: 'Switzerland', lat: 46.8, lon: 8.2 },
  Hungary: { code: 'HU', short: 'Hungary', lat: 47.2, lon: 19.5 },
  Slovenia: { code: 'SI', short: 'Slovenia', lat: 46.1, lon: 14.8 },
  Croatia: { code: 'HR', short: 'Croatia', lat: 45.1, lon: 15.2 },
  Serbia: { code: 'RS', short: 'Serbia', lat: 44.0, lon: 20.9 },
  Romania: { code: 'RO', short: 'Romania', lat: 45.9, lon: 24.9 },
  Bulgaria: { code: 'BG', short: 'Bulgaria', lat: 42.7, lon: 25.5 },
  Greece: { code: 'GR', short: 'Greece', lat: 39.1, lon: 21.8 },
  Italy: { code: 'IT', short: 'Italy', lat: 42.8, lon: 12.6 },
  Spain: { code: 'ES', short: 'Spain', lat: 40.2, lon: -3.7 },
  Portugal: { code: 'PT', short: 'Portugal', lat: 39.6, lon: -8.0 },
  Ukraine: { code: 'UA', short: 'Ukraine', lat: 49.0, lon: 31.4 },
  Belarus: { code: 'BY', short: 'Belarus', lat: 53.7, lon: 28.0 },
  Russia: { code: 'RU', short: 'Russia', lat: 55.8, lon: 37.6 },
  Turkey: { code: 'TR', short: 'Turkey', lat: 39.0, lon: 35.2 },
  Cyprus: { code: 'CY', short: 'Cyprus', lat: 35.1, lon: 33.4 },
  Israel: { code: 'IL', short: 'Israel', lat: 31.0, lon: 34.9 },
  Egypt: { code: 'EG', short: 'Egypt', lat: 26.8, lon: 30.8 },
  Morocco: { code: 'MA', short: 'Morocco', lat: 31.8, lon: -7.1 },
  Tunisia: { code: 'TN', short: 'Tunisia', lat: 34.0, lon: 9.5 },
  Kenya: { code: 'KE', short: 'Kenya', lat: 0.0, lon: 37.9 },
  Nigeria: { code: 'NG', short: 'Nigeria', lat: 9.1, lon: 8.7 },
  'South Africa': { code: 'ZA', short: 'South Africa', lat: -30.6, lon: 22.9 },
  Iran: { code: 'IR', short: 'Iran', lat: 32.4, lon: 53.7 },
  India: { code: 'IN', short: 'India', lat: 21.0, lon: 78.0 },
  China: { code: 'CN', short: 'China', lat: 35.9, lon: 104.2 },
  Japan: { code: 'JP', short: 'Japan', lat: 36.2, lon: 138.3 },
  'South Korea': { code: 'KR', short: 'South Korea', lat: 36.5, lon: 127.8 },
  Thailand: { code: 'TH', short: 'Thailand', lat: 15.9, lon: 100.9 },
  Vietnam: { code: 'VN', short: 'Vietnam', lat: 14.1, lon: 108.3 },
  Indonesia: { code: 'ID', short: 'Indonesia', lat: -2.5, lon: 118.0 },
  Philippines: { code: 'PH', short: 'the Philippines', lat: 12.9, lon: 121.8 },
  Australia: { code: 'AU', short: 'Australia', lat: -25.3, lon: 133.8 },
  'New Zealand': { code: 'NZ', short: 'New Zealand', lat: -41.0, lon: 174.0 },
  Canada: { code: 'CA', short: 'Canada', lat: 56.1, lon: -106.3 },
  'United States of America': { code: 'US', short: 'the United States', lat: 39.8, lon: -98.6 },
  Mexico: { code: 'MX', short: 'Mexico', lat: 23.6, lon: -102.6 },
  Cuba: { code: 'CU', short: 'Cuba', lat: 21.5, lon: -77.8 },
  Jamaica: { code: 'JM', short: 'Jamaica', lat: 18.1, lon: -77.3 },
  Colombia: { code: 'CO', short: 'Colombia', lat: 4.6, lon: -74.3 },
  Peru: { code: 'PE', short: 'Peru', lat: -9.2, lon: -75.0 },
  Brazil: { code: 'BR', short: 'Brazil', lat: -14.2, lon: -51.9 },
  Argentina: { code: 'AR', short: 'Argentina', lat: -38.4, lon: -63.6 },
  Chile: { code: 'CL', short: 'Chile', lat: -35.7, lon: -71.5 },
  Greenland: { code: 'GL', short: 'Greenland', lat: 72.0, lon: -40.0 },
}

const BY_CODE = new Map(Object.values(COUNTRIES).map((c) => [c.code, c]))

/** Great-circle distance in km. */
export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r
  const dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * The books' countries route's stops, worked out when she picks it (D-0123 §1): home first, then
 * the countries her books are set in (the most-read ones when there are more than 15), in a
 * walking order that always goes to the nearest country not yet visited. ISO codes run together
 * for `b`; undefined when no country besides the Netherlands is known.
 */
export function bookStops(countries: Iterable<string>): string | undefined {
  const home = COUNTRIES.Netherlands
  const seen = new Set<string>()
  const left: Array<{ code: string; lat: number; lon: number }> = []
  for (const name of countries) {
    const c = COUNTRIES[name]
    if (!c || c.code === home.code || seen.has(c.code)) continue
    seen.add(c.code)
    left.push(c)
  }
  if (!left.length) return undefined
  left.splice(MAX_COUNTRY_STOPS - 1)
  const order = [home.code]
  let at: { lat: number; lon: number } = home
  while (left.length) {
    let best = 0
    for (let i = 1; i < left.length; i++) {
      const d = kmBetween(at, left[i]) - kmBetween(at, left[best])
      if (d < 0 || (d === 0 && left[i].code < left[best].code)) best = i
    }
    const [next] = left.splice(best, 1)
    order.push(next.code)
    at = next
  }
  return order.join('')
}

/** The books' countries route as a Route, from `b` (fixed stops), or undefined without stops. */
export function booksRoute(b: string | undefined): Route | undefined {
  const codes = (b ?? '').match(/[A-Z]{2}/g) ?? []
  const stops = codes.map((code) => BY_CODE.get(code)).filter((c): c is NonNullable<typeof c> => !!c)
  if (stops.length < 2) return undefined
  const name = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return {
    letter: BOOKS_LETTER,
    name: "Past your books' countries",
    line: `From home through the ${stops.length - 1} countries your books are set in`,
    badge: BOOKS_BADGE,
    pastel: 'pink',
    towns: stops.map((c, i) => t(name(c.short), i * KM_PER_COUNTRY, c.lat, c.lon)),
  }
}

/** A route by its letter (the books' route needs her fixed stops `b`). */
export function routeOf(letter: string | undefined, b?: string): Route | undefined {
  if (!letter) return undefined
  if (letter === BOOKS_LETTER) return booksRoute(b)
  return FIXED_ROUTES.find((r) => r.letter === letter)
}

/** A route's name by its letter, also for the books' route without its stops. */
export const routeName = (letter: string) => (letter === BOOKS_LETTER ? "Past your books' countries" : (FIXED_ROUTES.find((r) => r.letter === letter)?.name ?? ''))

/** Every route's badge, by letter (D-0123 §6). */
export const ROUTE_BADGES: ReadonlyArray<readonly [string, { id: string; icon: string; name: string }]> = [
  ...FIXED_ROUTES.map((r) => [r.letter, r.badge] as const),
  [BOOKS_LETTER, BOOKS_BADGE],
]

/** Her scarf's pastel per route, worn in the room on the day of a finish (Design §4). */
export const SCARF: Record<string, string> = { c: '#a8cbf2', s: '#f2dc8e', h: '#a6dfc4', b: '#f4b6cf' }

/** A route's total: its last town's kilometres. */
export const routeLength = (r: Route) => r.towns.at(-1)?.km ?? 0

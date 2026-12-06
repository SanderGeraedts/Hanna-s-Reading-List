/**
 * The countries a darts player can have a flag for (Hanna, 6 Dec 2026): she picks one per name in
 * the draw and the bracket remembers it (`Predict.flags`). The four home nations are their own, as in
 * darts. Codes are short and lower case; the drawings are in `components/darts/predict/Flag.tsx`.
 */
export const COUNTRIES = [
  ['eng', 'England'],
  ['sco', 'Scotland'],
  ['wal', 'Wales'],
  ['nir', 'Northern Ireland'],
  ['ie', 'Ireland'],
  ['nl', 'Netherlands'],
  ['be', 'Belgium'],
  ['de', 'Germany'],
  ['at', 'Austria'],
  ['ch', 'Switzerland'],
  ['fr', 'France'],
  ['es', 'Spain'],
  ['pt', 'Portugal'],
  ['it', 'Italy'],
  ['pl', 'Poland'],
  ['cz', 'Czechia'],
  ['hu', 'Hungary'],
  ['hr', 'Croatia'],
  ['lv', 'Latvia'],
  ['lt', 'Lithuania'],
  ['ee', 'Estonia'],
  ['se', 'Sweden'],
  ['dk', 'Denmark'],
  ['no', 'Norway'],
  ['fi', 'Finland'],
  ['au', 'Australia'],
  ['nz', 'New Zealand'],
  ['ca', 'Canada'],
  ['us', 'USA'],
  ['za', 'South Africa'],
  ['jp', 'Japan'],
  ['ph', 'Philippines'],
  ['hk', 'Hong Kong'],
  ['cn', 'China'],
  ['in', 'India'],
  ['tr', 'Turkey'],
  // the rest of the 2026/27 World Championship field (Hanna, 6 Dec 2026)
  ['mo', 'Macau'],
  ['ke', 'Kenya'],
  ['ar', 'Argentina'],
] as const

export type CountryCode = (typeof COUNTRIES)[number][0]
export const isCountry = (x: unknown): x is CountryCode => typeof x === 'string' && COUNTRIES.some(([c]) => c === x)
export const countryName = (c: string) => COUNTRIES.find(([x]) => x === c)?.[1] ?? ''

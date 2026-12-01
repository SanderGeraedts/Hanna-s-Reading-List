import { describe, expect, it } from 'vitest'
import { calendarUrl, parseCalendarLink, splitCalendarLink } from './calendarLink'

/** Made-up parts only: never a real calendar (G-0026, D-0118). */
const ID = 'c_fake0123456789abcdef'
const TOKEN = 'faketoken0123456789abcdef0000'
const good = `https://calendar.google.com/calendar/ical/${ID}%40group.calendar.google.com/private-${TOKEN}/basic.ics`

describe('darts calendar link (D-0118 §1)', () => {
  it('accepts only the Google secret iCal form and keeps only <id>/<token>', () => {
    expect(parseCalendarLink(good)).toBe(`${ID}/${TOKEN}`)
    expect(parseCalendarLink(`  ${good}\n`)).toBe(`${ID}/${TOKEN}`)
    expect(parseCalendarLink(good.replace('%40', '@'))).toBe(`${ID}/${TOKEN}`)
  })

  it('refuses everything else', () => {
    for (const bad of [
      '',
      'hello',
      good.replace('https:', 'http:'),
      good.replace('calendar.google.com/calendar', 'evil.example.com/calendar'),
      good.replace('calendar.google.com', 'calendar.google.com.evil.example'),
      good.replace('/basic.ics', '/basic.ics?x=1'),
      good.replace('private-', 'public-'),
      // the public address (no token) and the embed link
      `https://calendar.google.com/calendar/ical/${ID}%40group.calendar.google.com/public/basic.ics`,
      `https://calendar.google.com/calendar/embed?src=${ID}%40group.calendar.google.com`,
      good.replace(TOKEN, 'abc/../def'),
      good.replace(TOKEN, 'tok%2Fen00000'),
    ])
      expect(parseCalendarLink(bad)).toBeNull()
  })

  it('rebuilds the address on calendar.google.com only, from checked parts', () => {
    expect(calendarUrl(`${ID}/${TOKEN}`)?.href).toBe(good)
    expect(calendarUrl(`${ID}/${TOKEN}`)?.hostname).toBe('calendar.google.com')
    expect(calendarUrl('evil.example.com/x')).toBeNull()
    expect(calendarUrl(`${ID}@evil.example.com/${TOKEN}`)).toBeNull()
    expect(calendarUrl(`${ID}/${TOKEN}/extra`)).toBeNull()
    expect(calendarUrl(42)).toBeNull()
    expect(splitCalendarLink(`${ID}/${TOKEN}`)).toEqual({ id: ID, token: TOKEN })
  })
})

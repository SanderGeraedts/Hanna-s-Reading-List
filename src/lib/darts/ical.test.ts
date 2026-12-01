import { describe, expect, it } from 'vitest'
import { parseIcal } from './ical'

/** The darts calendar's iCal reader (D-0118 §2). Made-up events only. */

const ics = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events.flatMap((e) => ['BEGIN:VEVENT', e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')
const days = (text: string, from = '2026-01-01', to = '2027-12-31') => parseIcal(text, from, to).map((e) => e.day)

describe('iCal reader', () => {
  it('reads all-day events, one day or several (DTEND is the day after)', () => {
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nDTEND;VALUE=DATE:20261204\r\nSUMMARY:Darts'))).toEqual(['2026-12-03'])
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nDTEND;VALUE=DATE:20261206\r\nSUMMARY:Weekend'))).toEqual(['2026-12-03', '2026-12-04', '2026-12-05'])
  })

  it('reads timed events on the day they start where she lives', () => {
    expect(days(ics('DTSTART;TZID=Europe/Amsterdam:20261203T200000\r\nDTEND;TZID=Europe/Amsterdam:20261203T230000\r\nSUMMARY:Darts'))).toEqual(['2026-12-03'])
    // 23:30 UTC on 3 December is already 4 December in Amsterdam
    expect(days(ics('DTSTART:20261203T233000Z\r\nSUMMARY:Late darts'))).toEqual(['2026-12-04'])
  })

  it('reads a weekly RRULE with BYDAY, INTERVAL, COUNT and UNTIL', () => {
    // every Thursday, 4 times
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nSUMMARY:Darts'))).toEqual(['2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24'])
    // Tuesdays and Thursdays every other week until 20 December
    expect(days(ics('DTSTART;TZID=Europe/Amsterdam:20261201T200000\r\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;UNTIL=20261220T000000Z\r\nSUMMARY:Darts'))).toEqual([
      '2026-12-01',
      '2026-12-03',
      '2026-12-15',
      '2026-12-17',
    ])
    // daily, every 3rd day, 3 times; an EXDATE leaves one out
    expect(days(ics('DTSTART;VALUE=DATE:20261201\r\nRRULE:FREQ=DAILY;INTERVAL=3;COUNT=3\r\nEXDATE;VALUE=DATE:20261204\r\nSUMMARY:x'))).toEqual(['2026-12-01', '2026-12-07'])
  })

  it('reads anything else as its first date only, and keeps to the range', () => {
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nRRULE:FREQ=MONTHLY;COUNT=5\r\nSUMMARY:x'))).toEqual(['2026-12-03'])
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:x'), '2026-12-01', '2026-12-20')).toEqual(['2026-12-03', '2026-12-10', '2026-12-17'])
  })

  it('reads the Worlds across New Year, with folded names', () => {
    const events = parseIcal(
      ics('DTSTART;VALUE=DATE:20261211\r\nDTEND;VALUE=DATE:20261212\r\nSUMMARY:World Champ\r\n ionship day 1', 'DTSTART;VALUE=DATE:20270103\r\nSUMMARY:Worlds final'),
      '2026-01-01',
      '2027-12-31',
    )
    expect(events).toEqual([
      { day: '2026-12-11', name: 'World Championship day 1' },
      { day: '2027-01-03', name: 'Worlds final' },
    ])
  })

  it('skips cancelled events and anything that is not a calendar', () => {
    expect(days(ics('DTSTART;VALUE=DATE:20261203\r\nSTATUS:CANCELLED\r\nSUMMARY:x'))).toEqual([])
    expect(days('<html>not a calendar</html>')).toEqual([])
  })
})

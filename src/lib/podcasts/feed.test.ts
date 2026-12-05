import { describe, expect, it } from 'vitest'
import { decodeText, episodeKey, minutesOf, parseFeed } from './feed'

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
  <title><![CDATA[Books &amp; Tea]]></title>
  <itunes:image href="https://img.example.com/cover.jpg"/>
  <item>
    <title>Episode 2: The sequel</title>
    <guid isPermaLink="false">abc-2</guid>
    <pubDate>Tue, 02 Dec 2025 06:00:00 GMT</pubDate>
    <itunes:duration>01:02:30</itunes:duration>
  </item>
  <item>
    <title>Episode 1 &#8211; Hello</title>
    <guid>abc-1</guid>
    <pubDate>Mon, 01 Dec 2025 06:00:00 GMT</pubDate>
    <itunes:duration>1800</itunes:duration>
  </item>
  <item>
    <title>No date, left out</title>
    <guid>abc-0</guid>
  </item>
  <item>
    <title>Episode 2: The sequel (repeat)</title>
    <guid>abc-2</guid>
    <pubDate>Tue, 02 Dec 2025 06:00:00 GMT</pubDate>
  </item>
</channel>
</rss>`

describe('reading a podcast feed', () => {
  it('reads its name, picture and episodes, oldest first, each once', () => {
    const f = parseFeed(FEED)!
    expect(f.name).toBe('Books & Tea')
    expect(f.art).toBe('https://img.example.com/cover.jpg')
    expect(f.episodes.map((e) => e.t)).toEqual(['Episode 1 – Hello', 'Episode 2: The sequel'])
    expect(f.episodes[0]).toMatchObject({ k: episodeKey('abc-1'), m: 30 })
    expect(f.episodes[1].m).toBe(63)
  })

  it('is no feed at all: null', () => {
    expect(parseFeed('<html><body>Not found</body></html>')).toBeNull()
  })

  it('keys are short and stable', () => {
    expect(episodeKey('abc-1')).toBe(episodeKey('abc-1'))
    expect(episodeKey('abc-1')).not.toBe(episodeKey('abc-2'))
    expect(episodeKey('x'.repeat(500)).length).toBeLessThanOrEqual(7)
  })

  it('text and durations', () => {
    expect(decodeText('<p>Hi &amp; <b>bye</b></p>')).toBe('Hi & bye')
    expect(minutesOf('45:00')).toBe(45)
    expect(minutesOf('nonsense')).toBeUndefined()
  })
})

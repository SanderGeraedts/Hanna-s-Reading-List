import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { SHARE_SCENE, SHARE_SIZE, nightShareSpec, renderNightImage, shareLayer, sharePieces, withPieces } from './nightShare'

const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

const sleepy = (title: string, days: string[]): Book => ({
  id: title,
  title,
  authors: ['A Secret Author'],
  color: '#335',
  status: 'reading',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
})

describe('📤 Share sky (Night page, 4 Dec 2026)', () => {
  it('says the season, its finished constellations and the sheep, from numbers only', () => {
    // 5 winter nights: Canis Minor (2 stars) finished, Auriga filling
    const books = [sleepy('Bedtime Fox and the Very Private Title', nights('2026-12-01', 5))]
    const spec = nightShareSpec(books, { year: 2027, season: 'winter' }, '2026-12-05')
    expect(spec).toEqual({ title: 'Winter sky 2026–27', line: 'Winter sky 2026–27 · 1 constellation · 5 sheep' })
  })

  it('never puts a book title, an author or anyone’s name in the words', () => {
    const books = [sleepy('Hanna Goes To Sleep', nights('2026-09-01', 40))]
    const spec = nightShareSpec(books, { year: 2026, season: 'autumn' }, '2026-12-05')
    const words = `${spec.title} ${spec.line}`
    for (const secret of ['Hanna', 'Goes To Sleep', 'Secret Author', 'Biscuit']) expect(words).not.toContain(secret)
    expect(spec.line).toMatch(/^Autumn sky 2026 · \d+ constellations? · 40 sheep$/)
  })

  it('is square or tall, with the scene drawn at half size in the same shape', () => {
    expect(SHARE_SIZE.square).toEqual({ w: 1080, h: 1080 })
    expect(SHARE_SIZE.tall).toEqual({ w: 1080, h: 1920 })
    for (const s of ['square', 'tall'] as const) expect(SHARE_SCENE[s].w / SHARE_SCENE[s].h).toBeCloseTo(SHARE_SIZE[s].w / SHARE_SIZE[s].h)
  })
})

describe('the sheep in the share picture (T-0276)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  /** Pictures that load when the test says so, and a canvas that writes down what is painted on it. */
  function paper() {
    const asked: Array<{ src: string; onload?: () => void; onerror?: () => void }> = []
    vi.stubGlobal(
      'Image',
      class {
        onload?: () => void
        onerror?: () => void
        at = ''
        set src(to: string) {
          this.at = to
          asked.push(this)
        }
        get src() {
          return this.at
        }
      },
    )
    const done: string[] = []
    const ctx = {
      fillRect: () => done.push('fill'),
      drawImage: (img: { src: string }) => done.push(img.src.startsWith('data:') ? 'scene' : img.src),
      createLinearGradient: () => ({ addColorStop() {} }),
      fillText: (line: string) => done.push(line),
      save() {},
      restore() {},
      translate() {},
      scale() {},
      transform() {},
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(new Blob(['x'])))
    return { asked, done }
  }
  const spec = { title: 'Winter sky 2026–27', line: 'the line' }
  const at = { x: 10, y: 20, size: 50 }
  const flock = [
    { src: '/a.webp', ...at, flip: false },
    { src: '/b.webp', ...at, flip: true },
    { src: '/a.webp', ...at, flip: false },
  ]
  const svg = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  it.each(['square', 'tall'] as const)('waits for every picture, then paints as many sheep as the %s scene has, over the drawing and under the line', async (shape) => {
    const { asked, done } = paper()
    let blob: Blob | null = null
    const drawing = renderNightImage(svg(), shape, spec, flock).then((b) => (blob = b))
    // each file once
    expect(asked).toHaveLength(3)
    for (const img of asked.slice(0, 2)) img.onload?.()
    await new Promise((r) => setTimeout(r, 5))
    expect(done).toEqual([])
    expect(blob).toBeNull()
    asked[2].onload?.()
    await drawing
    expect(done).toEqual(['fill', 'scene', '/a.webp', '/b.webp', '/a.webp', 'fill', 'the line'])
  })

  /** A scene with something under the quilt, the quilt, and her dog and a sheep's shadow over it. */
  const scene = () => {
    const el = svg()
    el.innerHTML = '<defs><filter id="f"></filter></defs><rect class="hill"/><g class="night-quilt-on-grass"><path class="shadow"/><g class="night-quilt-plain"><path/></g></g><path class="tufts"/><g class="dog"/>'
    return el
  }

  it('paints her crocheted quilt between the hill and her dog (T-0302)', async () => {
    const { asked, done } = paper()
    const quilt = { image: { src: 'yarn' } as never, at: -0.1, w: 4.2, h: 3.2, matrix: [1, 0, 0, 1, 0, 0] as const }
    const drawing = renderNightImage(scene(), 'square', spec, [flock[0]], quilt)
    for (const img of asked) img.onload?.()
    await drawing
    expect(done).toEqual(['fill', 'scene', 'yarn', 'scene', '/a.webp', 'fill', 'the line'])
  })

  it('splits the scene there: the hill and the shadow below, the tufts and her dog above, and no plain quilt under the yarn', () => {
    const el = scene()
    const names = (part: SVGSVGElement) => [...part.querySelectorAll('[class]')].map((x) => x.getAttribute('class'))
    expect(names(shareLayer(el, 'under'))).toEqual(['hill', 'night-quilt-on-grass', 'shadow'])
    expect(names(shareLayer(el, 'over'))).toEqual(['tufts', 'dog'])
    // both can still use the scene's filters, and the scene itself keeps everything
    for (const part of ['under', 'over'] as const) expect(shareLayer(el, part).querySelector('#f')).toBeTruthy()
    expect(el.querySelector('.night-quilt-plain')).toBeTruthy()
  })

  it('gives no picture at all when one sheep fails to load, so the button says "Try again"', async () => {
    const { asked, done } = paper()
    const drawing = renderNightImage(svg(), 'square', spec, flock)
    asked[0].onload?.()
    asked[1].onload?.()
    asked[2].onerror?.()
    await expect(drawing).rejects.toThrow('Could not draw the sheep')
    expect(done).toEqual([])
  })
})

describe('the toys in the share picture (T-0304)', () => {
  afterEach(() => vi.unstubAllGlobals())
  const scene = () => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    el.innerHTML = '<g><g class="night-plain-places"></g><image class="night-hill-picture" data-src="/night/hill.webp"></image></g><g><circle class="night-star-plain"/><image class="s" data-src="/night/star.webp"></image></g><g><circle class="night-star-plain"/><image class="s" data-src="/night/star.webp"></image></g><image class="dog" href="data:dog"></image>'
    return el
  }

  it('fetches each file once and puts it in as data; the plain fence and stage make way for the hill', async () => {
    const fetched = vi.fn(async (_src: string) => new Response(new Blob(['x'], { type: 'image/webp' })))
    vi.stubGlobal('fetch', fetched)
    const svg = scene()
    const pieces = await sharePieces(svg)
    expect(fetched.mock.calls.map((c) => c[0]).sort()).toEqual(['/night/hill.webp', '/night/star.webp'])
    const done = withPieces(svg, pieces)
    const hrefs = [...done.querySelectorAll('image')].map((i) => i.getAttribute('href'))
    expect(hrefs).toHaveLength(4)
    for (const h of hrefs) expect(h).toMatch(/^data:/)
    expect(done.querySelector('[data-src], .night-plain-places, .night-star-plain')).toBeNull()
    // the page's own copy keeps everything for the next time
    expect(svg.querySelectorAll('[data-src]')).toHaveLength(3)
    expect(svg.querySelectorAll('.night-star-plain')).toHaveLength(2)
    expect(svg.querySelector('.night-plain-places')).toBeTruthy()
  })

  it('without a signal keeps the plain hill with its fence and stage, and leaves no hole', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('offline')
    })
    const done = withPieces(scene(), await sharePieces(scene()))
    expect([...done.querySelectorAll('image')].map((i) => i.getAttribute('class'))).toEqual(['dog'])
    expect(done.querySelector('.night-plain-places')).toBeTruthy()
    expect(done.querySelectorAll('.night-star-plain')).toHaveLength(2)
  })

  it('takes a web page that comes instead of a picture for no picture', async () => {
    vi.stubGlobal('fetch', async () => new Response(new Blob(['<html>'], { type: 'text/html' })))
    expect((await sharePieces(scene())).size).toBe(0)
  })
})

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { declarations } from './lookGuard'

/**
 * Every pop-up of the app is drawn by src/components/Dialog.tsx (D-0151, T-0291): one frame, one
 * way to close it, and the back button. This test finds a pop-up that opens itself instead.
 */

const HOME = 'components/Dialog.tsx'
/** Has a frame of its own until its page gets its own task. Only gets shorter. */
const OWN_FRAME: Record<string, string> = {
  'components/darts/Board.tsx': 'the count of a dart, a card inside the board itself: T-0296',
  'components/night/NightPage.tsx': 'the cards in the night sky: T-0292',
  'components/garden/Greenhouse.tsx': 'the greenhouse, a place inside the garden: T-0292',
  'components/sweetshop/yearShop.tsx': 'the label beside a jar: T-0292',
}

/** What opens a pop-up without the frame, found in one component's source. */
function ownPopups(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, '')
  const found: Array<[RegExp, string]> = [
    [/<dialog\b/, '<dialog'],
    [/\.showModal\b/, 'showModal'],
    [/\saria-modal(?:=|\s|>)/, 'aria-modal'],
    [/\srole=(?:\{\s*)?["'](?:alert)?dialog["']/, 'role="dialog"'],
    [/(?<![\w$.])(?:(?:window|globalThis)\.)?(?:confirm|alert|prompt)\(/, "the browser's own question"],
  ]
  return found.filter(([re]) => re.test(code)).map(([, name]) => name)
}

const src = join(process.cwd(), 'src')
const read = (f: string) => readFileSync(join(src, f), 'utf8').replace(/\r\n/g, '\n')
const files = (readdirSync(src, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.tsx') && !f.includes('.test.'))
const sources = new Map(files.map((f) => [f, read(f)]))
const css = declarations(read('styles.css'))

/** Classes given to a frame: `className="…"` on Dialog, SidePanel and FullScreen. */
const given = (frame: string) => [...sources.values()].flatMap((s) => [...s.matchAll(new RegExp(`<${frame}\\b[^>]*?\\sclassName="([^"]+)"`, 'g'))].flatMap((m) => m[1].split(' ')))

describe('one frame for every pop-up (D-0151)', () => {
  it('nothing opens a pop-up of its own', () => {
    const own = files.filter((f) => f !== HOME && !(f in OWN_FRAME)).flatMap((f) => ownPopups(sources.get(f)!).map((what) => `${f}: ${what} -> use Dialog, or useAsk for a question (T-0291)`))
    expect(own).toEqual([])
  })

  it('the exceptions only get fewer, and still are one', () => {
    expect(Object.keys(OWN_FRAME).length).toBeLessThanOrEqual(4)
    for (const f of Object.keys(OWN_FRAME)) expect(ownPopups(sources.get(f) ?? ''), `${f} can leave OWN_FRAME`).not.toEqual([])
  })

  it('finds each way, and leaves a look at an open pop-up alone', () => {
    const bad = ['<dialog open>', 'ref.current.showModal()', '<div aria-modal="true">', '<section role="dialog">', "<div role={'alertdialog'}>", "if (window.confirm('Sure?')) go()", "confirm('Sure?')", "alert('No')", "prompt('Name')"]
    for (const b of bad) expect(ownPopups(b), b).toHaveLength(1)
    const good = [`document.querySelector('[role="dialog"], dialog[open]')`, '// <dialog>', 'onConfirm(x)', 'state.prompt(1)', 'const [ask, question] = useAsk()']
    for (const g of good) expect(ownPopups(g), g).toEqual([])
  })

  it('the frames of before are gone from the styles', () => {
    const gone = /\.(?:quick-(?:backdrop|sheet|head)|tcards-(?:backdrop|dialog)|dialog-header|xmas-backdrop|pick-tabs)(?![\w-])/
    expect([...new Set(css.filter((d) => gone.test(d.selector)).map((d) => `${d.selector} -> use Dialog (T-0291)`))]).toEqual([])
    const veils = [...new Set(css.filter((d) => d.selector.includes('::backdrop')).map((d) => d.selector))]
    expect(veils, 'one veil behind every pop-up').toEqual(['dialog::backdrop'])
  })

  it('a class on a Dialog never changes the frame itself', () => {
    const names = new Set(given('Dialog'))
    expect(names.size).toBeGreaterThan(3)
    const frame = /^(?:(?:min-|max-)?(?:width|height)|padding(?:-\w+)*|border(?:-\w+)*-radius|box-shadow)$/
    const own = css.filter((d) => frame.test(d.prop) && d.selector.split(',').some((s) => [...names].some((n) => new RegExp(`\\.${n}(?![\\w-])[^\\s>+~]*$`).test(s.trim()))))
    expect(own.map((d) => `styles.css:${d.line} ${d.selector} { ${d.prop} } -> the frame decides (T-0291)`)).toEqual([])
  })
})

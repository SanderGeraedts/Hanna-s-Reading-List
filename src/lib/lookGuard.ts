/**
 * Reads styles.css for loose values: sizes, corners, shadows and colours that are written out where
 * a token of the shared set (:root, D-0149) belongs. Used by lookGuard.test.ts only.
 */

export type Kind = 'letters' | 'corners' | 'shadow' | 'colour' | 'old'
export interface Loose {
  line: number
  section: string
  selector: string
  kind: Kind
  prop: string
  value: string
}
export interface Decl {
  line: number
  section: string
  selector: string
  prop: string
  value: string
}

/** Every declaration of the sheet, with the section heading (between `/* ----` and `----`) it stands under. */
export function declarations(source: string): Decl[] {
  const css = source.replace(/\r\n/g, '\n')
  const headings: Array<[number, string]> = []
  css.split('\n').forEach((l, i) => {
    const m = l.match(/^\/\* (?:-{4}|={4}) (.+)/)
    if (m) headings.push([i + 1, m[1].replace(/\s*[-=]{2,}.*$/, '').replace(/\s*\*\/$/, '').trim()])
  })
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  const out: Decl[] = []
  const stack: string[] = []
  let line = 1
  let from = 0
  let fromLine = 1
  let next = 0
  let section = ''
  const declare = (end: number) => {
    const text = plain.slice(from, end)
    const at = text.indexOf(':')
    if (at < 0) return
    const before = text.slice(0, at)
    const l = fromLine + before.split('\n').length - 1
    while (next < headings.length && headings[next][0] <= l) section = headings[next++][1]
    out.push({ line: l, section, selector: stack.filter((s) => !/^@(?:media|container|supports)/.test(s)).join(' '), prop: before.trim(), value: text.slice(at + 1).replace(/\s+/g, ' ').trim() })
  }
  let quote = ''
  let round = 0
  for (let i = 0; i < plain.length; i++) {
    const ch = plain[i]
    if (ch === '\n') line++
    if (quote) {
      if (ch === quote) quote = ''
      continue
    }
    if (ch === "'" || ch === '"') quote = ch
    else if (ch === '(') round++
    else if (ch === ')') round--
    else if (round > 0) continue
    else if (ch === '{') stack.push(plain.slice(from, i).replace(/\s+/g, ' ').trim())
    else if (ch === ';') declare(i)
    else if (ch === '}') {
      declare(i)
      stack.pop()
    }
    if (ch === '{' || ch === ';' || ch === '}') {
      from = i + 1
      fromLine = line
    }
  }
  return out
}

const NAMES =
  'white|black|red|green|blue|yellow|orange|purple|pink|brown|gr[ae]y|gold|goldenrod|silver|beige|cream|ivory|tan|teal|navy|maroon|olive|lime|aqua|cyan|magenta|violet|indigo|coral|salmon|crimson|khaki|plum|lavender|linen|wheat|whitesmoke|gainsboro|snow'
const COLOUR = new RegExp(`#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(|(?<![\\w-])(?:${NAMES})(?![\\w-])`, 'i')
const corner = /^(?:var\(--radius[\w-]*\)|var\(--r\)|50%|0|0px|inherit)$/
const edge = /^(?:inset )?0 0 0 [123]px (?:var\(--[\w-]+\)|currentColor|transparent)$|^(?:inset )?0 0 0 [123]px var\(--[\w-]+\) inset$/

/** What is loose about one declaration, or null when it uses the shared set. */
export function looseKind(prop: string, value: string): Kind | null {
  // `rgba(var(--header-fade), 0.5)` is a token too
  const v = value.replace(/\s*!important$/, '').replace(/rgba?\((var\(--[\w-]+\))[^)]*\)/g, '$1')
  if (prop.startsWith('--')) {
    if (/^--knit/.test(prop)) return 'old'
    return COLOUR.test(v) ? 'colour' : null
  }
  if (/var\(--(?:knit|wallpaper)/.test(v) || (/^(?:border|outline|text-decoration)/.test(prop) && /\bdashed\b/.test(v))) return 'old'
  if (prop === 'font-size' && !/^(?:var\(--fs-[\w-]+\)|inherit|1em|0)$/.test(v)) return 'letters'
  if (prop === 'font-family' && !/^(?:var\(--(?:title-font|sans)\)|inherit)$/.test(v)) return 'letters'
  if (prop === 'font' && v !== 'inherit') return 'letters'
  if (/^border(?:-\w+)*-radius$/.test(prop) && !v.split(/[ /]+/).every((x) => corner.test(x))) return 'corners'
  if (prop === 'box-shadow' && !v.split(/,(?![^(]*\))/).every((s) => /^(?:none|inherit|var\(--shadow-[\w-]+\))$/.test(s.trim()) || edge.test(s.trim()))) return 'shadow'
  if (!/^(?:content|font-family|animation|animation-name|transition|grid-area|grid-template-areas|will-change)$/.test(prop) && COLOUR.test(v.replace(/url\([^)]*\)/g, ''))) return 'colour'
  return null
}

/** The loose values of the sheet, without the blocks that hold the tokens themselves. */
export function looseIn(decls: Decl[]): Loose[] {
  // data-dusk: the header between the day's tokens and the candle's, held to both in look.test.ts
  const tokenBlock = /^(?::root|\[data-look='film'\]|html(?:\[data-(?:candle|night|wallpaper)='\w+'\]|:not\(\[data-wallpaper='midnight'\]\))+|html\[data-(?:font|season)='\w+'\]|html\[data-dusk\].*|@font-face)$/
  return decls.flatMap((d) => {
    if (tokenBlock.test(d.selector)) return []
    const kind = looseKind(d.prop, d.value)
    return kind ? [{ ...d, kind }] : []
  })
}

const INLINE: Record<string, string> = { fontSize: 'font-size', fontFamily: 'font-family', borderRadius: 'border-radius', boxShadow: 'box-shadow', color: 'color', background: 'background', backgroundColor: 'background', borderColor: 'border-color', border: 'border' }

/** The loose values a component writes out in style={{…}}. A book's own colour, with what stands in for it, is no loose value. */
export function inlineLoose(source: string): string[] {
  return [...source.matchAll(/style=\{\{([\s\S]*?)\}\s*(?:as [\w.]+\s*)?\}/g)].flatMap(([, body]) =>
    [...body.matchAll(/(?<![\w-])(\w+):\s*(?:'([^']*)'|(\d[\d.]*))\s*(?=,|$|\s)/g)].flatMap(([, prop, text, number]) => {
      const css = INLINE[prop]
      return css && looseKind(css, text ?? `${number}px`) ? [`${prop}: ${text ?? number}`] : []
    }),
  )
}

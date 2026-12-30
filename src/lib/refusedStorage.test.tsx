import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deviceStorage } from './deviceStorage'

/**
 * A browser that refuses storage throws when a page only names `localStorage`. One such place outside
 * a try took the whole app down to "This page didn't open" (T-0306).
 */

// no server, and the page's own frame and the 3D room left out: happy-dom can draw neither
vi.mock('#/routes/__root', async () => {
  const { createRootRoute } = await import('@tanstack/react-router')
  return { Route: createRootRoute() }
})
vi.mock('#/lib/session', async (original) => ({ ...(await original<object>()), useSession: () => ({ state: { kind: 'local' } }) }))
vi.mock('#/components/SafeBookshelf', () => ({ SafeBookshelf: () => <p>The bookcase</p>, ShelfError: () => null }))

const { getRouter } = await import('#/router')

const real = { local: globalThis.localStorage, session: globalThis.sessionStorage }
const set = (name: string, get: () => Storage) => Object.defineProperty(globalThis, name, { configurable: true, get })
const refuse = () => {
  throw new DOMException('The operation is insecure.', 'SecurityError')
}
const allow = () => {
  set('localStorage', () => real.local)
  set('sessionStorage', () => real.session)
}

beforeEach(() => {
  set('localStorage', refuse)
  set('sessionStorage', refuse)
})
afterEach(() => {
  cleanup()
  allow()
})

describe('with storage refused from the moment the page loads', () => {
  it('there is no storage to use, and asking for it throws nothing', () => {
    expect(deviceStorage()).toBeUndefined()
    expect(deviceStorage('session')).toBeUndefined()
    allow()
    expect(deviceStorage()).toBe(real.local)
    expect(deviceStorage('session')).toBe(real.session)
  })

  it.each([
    ['the shelf', '/'],
    ['the dashboard', '/?view=dashboard'],
    ['the garden in Worlds', '/?view=garden'],
    ['the valley in Worlds', '/?view=valley'],
  ])('%s opens', async (_name, address) => {
    const router = getRouter()
    router.update({ ...router.options, history: createMemoryHistory({ initialEntries: [address] }) })
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('heading', { level: 1, name: /Reading List/ }, { timeout: 10_000 })).toBeTruthy()
    // the parts that wait for the first paint have had their turn
    await new Promise((r) => setTimeout(r, 300))
    expect(screen.queryByText('This page didn’t open')).toBeNull()
  }, 20_000)
})

/** Every place in a file that names the browser's storage while nothing would catch it. */
function unguarded(file: string, text: string): string[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: string[] = []
  const look = (node: ts.Node, caught: boolean) => {
    if (ts.isIdentifier(node) && /^(?:local|session)Storage$/.test(node.text) && !caught)
      found.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`)
    if (ts.isTryStatement(node)) {
      look(node.tryBlock, caught || !!node.catchClause)
      if (node.catchClause) look(node.catchClause, caught)
      if (node.finallyBlock) look(node.finallyBlock, caught)
    } else ts.forEachChild(node, (child) => look(child, caught))
  }
  look(source, false)
  return found
}

describe('storage in the code', () => {
  it('is only named inside a try; use deviceStorage() anywhere else', () => {
    expect(unguarded('a.ts', 'const s = (st = globalThis.localStorage) => { try { localStorage.x } catch { sessionStorage.y } }')).toEqual(['a.ts:1', 'a.ts:1'])
    const src = join(process.cwd(), 'src')
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.|test-setup/.test(f))
    expect(files.length).toBeGreaterThan(300)
    const named = files.map((f) => [f, readFileSync(join(src, f), 'utf8')] as const).filter(([, text]) => /(?:local|session)Storage/.test(text))
    expect(named.flatMap(([f, text]) => unguarded(f, text))).toEqual([])
  })
})

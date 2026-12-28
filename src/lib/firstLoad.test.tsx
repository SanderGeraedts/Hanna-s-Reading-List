import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { ShelfWhileLoading } from '#/components/PageWhileLoading'

/**
 * Load only what the opened page needs (T-0271): the page around the shelf and the dashboard
 * come without three.js and without the panels and dialogs she opens later. These read the
 * source, because a plain import here would pull in what the build splits off.
 */
const src = (path: string) => readFileSync(join(process.cwd(), 'src', path), 'utf8')
const staticImports = (code: string) =>
  [...code.matchAll(/^import\s+(?!type\s)[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1])

describe('the first load (T-0271)', () => {
  const page = staticImports(src('routes/index.tsx'))

  it('loads the 3D shelf, the book panel and the dialogs only when they are shown', () => {
    for (const heavy of [
      '#/components/SafeBookshelf',
      '#/components/BookPanel',
      '#/components/AddBookDialog',
      '#/components/RoomPanel',
      '#/components/YearStory',
      '#/components/ShelfReplay',
      '#/components/NewBlocks',
      '#/components/SintCorner',
      '#/components/SeriesPage',
      '#/components/AuthorsPage',
      '#/components/dog/DogSheet',
      '#/components/darts/predict/BracketPage',
      '#/components/darts/predict/TourPcPage',
      '#/components/settings/SettingsPage',
    ]) {
      expect(page, heavy).not.toContain(heavy)
      expect(src('routes/index.tsx'), heavy).toContain("import('" + heavy + "')")
    }
  })

  it('shows "Building the shelf…" only while the shelf is the page on screen', () => {
    expect(render(<ShelfWhileLoading covered={false} />).container.textContent).toBe('Building the shelf…')
    const covered = render(<ShelfWhileLoading covered />).container
    expect(covered.textContent).toBe('')
    // it still holds the canvas's place, so what comes after it doesn't jump when the shelf arrives
    expect(covered.querySelector<HTMLElement>('.shelf-hold')?.style.height).toBe('100%')
    // the lazy shelf's fallback under another page is this, told whether a page covers it
    expect(src('routes/index.tsx')).toContain('<Suspense fallback={<ShelfWhileLoading covered={offShelf} />}>')
  })

  it('reaches the 3D scene only through the lazy shelf', () => {
    expect(page).not.toContain('#/components/BookshelfScene')
    expect(page).not.toContain('#/components/BookMesh')
    expect(page).not.toContain('#/components/textures')
  })

  it('keeps the small helpers the page needs free of three.js', () => {
    for (const file of [
      'lib/sceneMath.ts',
      'lib/ink.ts',
      'lib/localGoal.ts',
      'components/inspectPlacement.ts',
      'components/bookPanelTab.ts',
      'components/useRoom.ts',
      'components/creatures/pageHooks.ts',
      'components/bookshop/bookshopRequest.ts',
    ]) {
      const imports = staticImports(src(file))
      expect(imports.filter((i) => i === 'three' || i.startsWith('@react-three/')), file).toEqual([])
    }
  })
})

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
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
      // every page that shows a sheep's picture (T-0276); the model itself is only for the renderer
      'components/sheep/sheepStillPaths.ts',
      'components/garden/SheepCard.tsx',
      'components/bookshop/bookshopRequest.ts',
    ]) {
      const imports = staticImports(src(file))
      expect(imports.filter((i) => i === 'three' || i.startsWith('@react-three/')), file).toEqual([])
    }
  })

  /** Every file the given ones reach without a dynamic import, and which of them load three.js. */
  const reach = (...next: string[]) => {
    const from = new Map<string, string>()
    const heavy: string[] = []
    while (next.length) {
      const file = next.pop()!
      for (const to of staticImports(src(file))) {
        if (to === 'three' || to.startsWith('@react-three/')) heavy.push(`${file} (from ${from.get(file) ?? 'the page'})`)
        const path = to.startsWith('#/') ? to.slice(2) : to.startsWith('.') ? join(dirname(file), to).replace(/\\/g, '/') : null
        const found = path && ['', '.ts', '.tsx', '/index.ts'].map((end) => path + end).find((p) => /\.tsx?$/.test(p) && existsSync(join(process.cwd(), 'src', p)))
        if (!found || from.has(found)) continue
        from.set(found, file)
        next.push(found)
      }
    }
    return { files: from.size, heavy }
  }

  it('paints the garden without three.js: nothing the garden page or its album reaches loads it (T-0288, D-0154)', () => {
    const { files, heavy } = reach('components/GardenPage.tsx', 'components/garden/GardenAlbum.tsx')
    expect(files).toBeGreaterThan(60)
    expect(heavy).toEqual([])
  })

  it('paints the Sweet shop without three.js: its toys are pictures (T-0279, D-0169)', () => {
    const { files, heavy } = reach('components/sweetshop/SweetShopPage.tsx')
    expect(files).toBeGreaterThan(8)
    expect(heavy).toEqual([])
  })

  it('paints the aquarium, the village and the bookshop without three.js: only their moving toys load it, later (T-0277, D-0170)', () => {
    const { files, heavy } = reach('components/AquariumPage.tsx', 'components/VillagePage.tsx', 'components/VillageCard.tsx', 'components/bookshop/BookshopShop.tsx', 'components/games/BookPostArt.tsx')
    expect(files).toBeGreaterThan(40)
    expect(heavy).toEqual([])
    expect(staticImports(src('components/toys/toyStage.ts'))).toContain('three')
  })

  it('works out what her worlds answer without three.js and without its pictures (T-0295, D-0175)', () => {
    // the page itself loads the hook for the gold dot; the scenes come with their world
    expect(page).toContain('#/components/useWorldAnswer')
    expect(page).not.toContain('#/components/AnswerScene')
    const { heavy } = reach('components/useWorldAnswer.ts', 'components/AnswerScene.tsx')
    expect(heavy).toEqual([])
    const known = new Set<string>()
    const walk = (file: string) => {
      for (const to of staticImports(src(file))) {
        const path = to.startsWith('#/') ? to.slice(2) : to.startsWith('.') ? join(dirname(file), to).replace(/\\/g, '/') : null
        const found = path && ['.ts', '.tsx'].map((end) => path + end).find((p) => existsSync(join(process.cwd(), 'src', p)))
        if (found && !known.has(found)) {
          known.add(found)
          walk(found)
        }
      }
    }
    walk('components/useWorldAnswer.ts')
    expect([...known].filter((f) => /toys\/|VillagerArt|AnswerScene|lib\/worldAnswers\.ts|lib\/shops/.test(f))).toEqual([])
  })

  it('shows the Night page and its share picture without three.js: only the moving sheep load it, later (T-0276, D-0153)', () => {
    const { files, heavy } = reach('components/night/NightPage.tsx')
    expect(files).toBeGreaterThan(40)
    expect(heavy).toEqual([])
    expect(staticImports(src('components/night/SheepStage.tsx'))).toContain('three')
  })
})

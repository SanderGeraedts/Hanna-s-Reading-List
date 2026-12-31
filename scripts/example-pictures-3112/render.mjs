// Opens the toys' studio in a browser: `const { make, close } = await studio()`, then make('villager', 'owl', 0) → a picture's bytes.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export async function studio() {
  const server = await createServer({
    root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-examples', resolve: { tsconfigPaths: true },
    optimizeDeps: { entries: ['scripts/example-pictures-3112/index.html'], include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime', 'react/jsx-runtime', 'three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/utils/BufferGeometryUtils.js'] },
    server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
  })
  await server.listen()
  const args = [`--use-angle=${process.env.ANGLE ?? 'd3d11'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  const browser = await chromium.launch({ headless: true, args }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args }))
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/example-pictures-3112/index.html`)
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120_000 })
  return {
    url: (fn, ...a) => page.evaluate(([f, x]) => window.jobs[f](...x), [fn, a]),
    async make(fn, ...a) { const u = await this.url(fn, ...a); return Buffer.from(u.slice(u.indexOf(',') + 1), 'base64') },
    async close() { await browser.close(); await server.close() },
  }
}

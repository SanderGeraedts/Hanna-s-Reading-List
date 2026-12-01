// Reads drawn pixels from screenshots: for each box, the spine (median luminance)
// and the ink (95th percentile), and their contrast; and a bookcase box behind.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const files = process.argv.slice(2)
// boxes in image pixels (2x): [name, x0, y0, x1, y1]
const BOXES = [
  ['deep red top', 84, 780, 108, 1000],
  ['brown top', 122, 780, 148, 1000],
  ['green top', 160, 780, 194, 1000],
  ['navy top', 206, 780, 246, 1000],
  ['deep red low', 236, 1240, 270, 1500],
  ['brown low', 284, 1240, 322, 1500],
  ['green low', 336, 1240, 376, 1500],
  ['navy low', 192, 1240, 222, 1500],
  ['case behind low', 420, 1150, 640, 1250],
  ['case behind top', 440, 660, 640, 740],
]
const browser = await chromium.launch()
const page = await browser.newPage()
for (const f of files) {
  const b64 = readFileSync(f).toString('base64')
  const res = await page.evaluate(
    async ({ b64, BOXES }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + b64
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
      // the 3D room as a whole (rows 470-1570 of the 2x shot): mean luminance and red/blue (T-0140)
      const all = ctx.getImageData(0, 470, img.width, 1100).data
      let sr = 0, sb = 0, sl = 0
      for (let i = 0; i < all.length; i += 4) {
        sr += lin(all[i])
        sb += lin(all[i + 2])
        sl += L(all[i], all[i + 1], all[i + 2])
      }
      const n = all.length / 4
      const room = { name: 'room', luminance: +(sl / n).toFixed(4), redBlue: +(sr / sb).toFixed(2) }
      return [room, ...BOXES.map(([name, x0, y0, x1, y1]) => {
        const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data
        const ls = []
        for (let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2]))
        ls.sort((a, b) => a - b)
        const q = (p) => ls[Math.floor(p * (ls.length - 1))]
        const spine = q(0.5)
        const ink = q(0.97)
        return { name, spine: +spine.toFixed(4), ink: +ink.toFixed(4), contrast: +((ink + 0.05) / (spine + 0.05)).toFixed(2) }
      })]
    },
    { b64, BOXES },
  )
  console.log('\n' + f)
  const [room, ...spines] = res
  console.log('room'.padEnd(18), 'luminance', room.luminance, 'red/blue', room.redBlue)
  for (const r of spines) console.log(r.name.padEnd(18), 'spine', r.spine, 'ink', r.ink, 'ratio', r.contrast)
}
await browser.close()

/**
 * A PDF made of page pictures: each page is a JPEG (drawn on a canvas by the reading journal),
 * placed over a whole A4 page. Written by hand like bookListPdf.ts, no package.
 */

export const A4 = { w: 595, h: 842 }

export interface JpegPage {
  bytes: Uint8Array
  /** the picture's size in pixels */
  w: number
  h: number
}

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))

/** The PDF with one A4 page per picture, as bytes. */
export function jpegPagesToPdf(pages: JpegPage[], title: string): Uint8Array {
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const push = (c: Uint8Array | string) => {
    const b = typeof c === 'string' ? ascii(c) : c
    chunks.push(b)
    size += b.length
  }
  const obj = (n: number, body: string, stream?: Uint8Array) => {
    offsets[n] = size
    push(`${n} 0 obj\n${body}`)
    if (stream) {
      push('\nstream\n')
      push(stream)
      push('\nendstream')
    }
    push('\nendobj\n')
  }
  // 1 catalog, 2 page tree, 3 info, then three objects per page: page, contents, image
  push('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + 3 * i} 0 R`).join(' ')}] /Count ${pages.length} >>`)
  obj(3, `<< /Title (${title.replace(/[^\x20-\x7e]/g, '').replace(/([()\\])/g, '\\$1')}) /Producer (Hanna's Reading List) >>`)
  pages.forEach((p, i) => {
    const n = 4 + 3 * i
    const content = `q ${A4.w} 0 0 ${A4.h} 0 0 cm /Im0 Do Q`
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`)
    obj(n + 1, `<< /Length ${content.length} >>`, ascii(content))
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>`, p.bytes)
  })
  const count = 3 + 3 * pages.length
  const xref = size
  let table = `xref\n0 ${count + 1}\n0000000000 65535 f \n`
  for (let n = 1; n <= count; n++) table += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`
  push(table + `trailer\n<< /Size ${count + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

import { loadArtwork } from './loadArt'
import type { Answer, Ask } from './painter'
import { painting } from './painter'

/** The painter on its own thread (T-0293); see painter.ts. */
const paint = painting()
const reply = (a: Answer, move: Transferable[] = []) => (self as unknown as { postMessage: (a: Answer, move: Transferable[]) => void }).postMessage(a, move)

self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  try {
    if (data.load) await loadArtwork(data.load)
    const painted = data.job && (await paint(data.job))
    reply({ id: data.id, painted }, painted && 'bitmap' in painted ? [painted.bitmap] : [])
  } catch (e) {
    reply({ id: data.id, failed: e instanceof Error ? e.message : 'painting failed' })
  }
}

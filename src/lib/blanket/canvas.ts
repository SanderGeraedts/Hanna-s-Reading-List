/** Canvases that work on the page and in a worker (T-0293). */

export type Drawable = HTMLCanvasElement | OffscreenCanvas

/** A canvas of this size, or with this picture on it. */
export function canvasOf(im: ImageData | null, w = 0, h = 0): Drawable {
  const [wide, high] = [im?.width ?? w, im?.height ?? h]
  let c: Drawable
  if (typeof OffscreenCanvas === 'undefined') {
    c = document.createElement('canvas')
    c.width = wide
    c.height = high
  } else c = new OffscreenCanvas(wide, high)
  if (im) pen(c).putImageData(im, 0, 0)
  return c
}

export const pen = (c: Drawable) => c.getContext('2d') as CanvasRenderingContext2D

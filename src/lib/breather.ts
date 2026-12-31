/** The browser gets a turn when the last one is more than a few milliseconds ago. */
export function breather(most = 8): () => Promise<void> | void {
  let last = performance.now()
  return () => {
    if (performance.now() - last < most) return
    return new Promise<void>((done) => {
      const { port1, port2 } = new MessageChannel()
      port1.onmessage = () => {
        port1.close()
        last = performance.now()
        done()
      }
      port2.postMessage(0)
    })
  }
}

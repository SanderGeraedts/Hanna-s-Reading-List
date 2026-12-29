import { useEffect } from 'react'

/**
 * What stands in place of a page that failed (T-0292), for example when its file could not be
 * fetched: a card in the app's own look with a way out, instead of the framework's bare
 * "Something went wrong!". Reloading fetches the page's file again.
 */
export function PageError({ error, reload = () => window.location.reload() }: { error: unknown; reload?: () => void }) {
  useEffect(() => console.error('A page could not be opened', error), [error])
  return (
    <main className="page-error">
      <div className="dash-card" role="alert">
        <h1>This page didn’t open</h1>
        <p>Nothing has changed on your shelf. Try again: it often works the second time.</p>
        <div className="page-error-buttons">
          {/* a plain address, not the router: that is what may have failed */}
          <a className="btn" href="/?view=dashboard">
            To the dashboard
          </a>
          <button type="button" className="btn primary" onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    </main>
  )
}

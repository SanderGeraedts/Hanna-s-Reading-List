import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { PageError } from './components/PageError'
import { routeTree } from './routeTree.gen'
import { isPlayerEntry } from './lib/darts/playerHistory'
import { restoresScroll } from './lib/popups'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // not on a darts player's own entry (T-0246 review): the Darts page places that page itself;
    // nor on ⚙️ Settings (T-0274 review), which goes to its title or the card asked for: the router
    // would put the scroll it carries along from an earlier page over that
    // nor when a pop-up opened or closed over the page (T-0291): the page stayed where it was
    scrollRestoration: ({ location }) => restoresScroll(location.state) && !isPlayerEntry(location.state) && (location.search as { view?: unknown }).view !== 'settings',
    defaultErrorComponent: PageError,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

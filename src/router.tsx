import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { isPlayerEntry } from './lib/darts/playerHistory'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // not on a darts player's own entry (T-0246 review): the Darts page places that page itself
    scrollRestoration: ({ location }) => !isPlayerEntry(location.state),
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

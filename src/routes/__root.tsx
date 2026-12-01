import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

import appCss from '../styles.css?url'
import { previewClockScript } from '#/lib/devPreview'

/** The two faces the app is set in: Fraunces for headings, Inter for everything else. */
const FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400&family=Inter:wght@400;500;600&display=swap'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: "Hanna's Reading List",
      },
      // installable on a phone's home screen, for the reading reminder (#163)
      { name: 'theme-color', content: '#231a15' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'Reading List' },
    ],
    links: [
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      { rel: 'icon', type: 'image/png', href: '/icons/icon-192.png' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      /**
       * The fonts come from Google, and a plain stylesheet link there holds up the first
       * paint until a second server has answered (D-0080 §4). Fetched as a preload and
       * turned into a stylesheet the moment it lands, it is out of the way: the page draws
       * at once in the fallback fonts, and the real ones swap in as they always did
       * (`display=swap`). The <noscript> copy keeps it working without JavaScript.
       */
      {
        rel: 'preload',
        as: 'style',
        href: FONTS,
      },
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* dev only (T-0153): ?preview=darts-night sets the clock before the app starts; a production build drops it */}
        {import.meta.env.DEV && <script dangerouslySetInnerHTML={{ __html: previewClockScript() }} />}
        <HeadContent />
      </head>
      <body>
        {children}

        <Scripts />
      </body>
    </html>
  )
}

import { createFileRoute } from '@tanstack/react-router'
import { handleMcp } from '#/server/bracketMcp'

/**
 * The bracket MCP server (T-0172, D-0137): Claude plays along in Hanna's darts prediction brackets.
 * Only with BRACKET_MCP_TOKEN as a bearer token; without it set on the server, it isn't there.
 */
export const Route = createFileRoute('/api/bracket-mcp')({
  server: {
    handlers: {
      POST: ({ request }) => handleMcp(request),
      GET: ({ request }) => handleMcp(request),
      DELETE: ({ request }) => handleMcp(request),
    },
  },
})

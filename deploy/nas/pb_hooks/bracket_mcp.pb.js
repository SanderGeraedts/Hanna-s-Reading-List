/// <reference path="../pb_data/types.d.ts" />

/**
 * The bracket MCP server (T-0172, D-0137): Claude plays along in Hanna's darts prediction
 * brackets. Nobody is signed in, so the app's server reads and saves them through this route,
 * which only answers with BRACKET_MCP_SECRET (the same value on Netlify) and only for the ONE
 * account named by BRACKET_MCP_ACCOUNT (a user id or email). Without either, it isn't there (404).
 * It lives under /api/nightly/ because that is the only hook path the server lets through.
 *
 *   GET  /api/nightly/bracket-mcp  { kept, predict }: only `games.predict` of that account
 *   POST /api/nightly/bracket-mcp  { base, predict }: saves `games.predict` only, keeping every
 *                                  other key of `games`; 409 when it changed since `base` (its `at`)
 *
 * It never touches the books or any other field. The app's server cleans and checks the value.
 * Hooks run in their own context: keep everything inside the handlers.
 */

routerAdd('GET', '/api/nightly/bracket-mcp', (e) => {
  const secret = ($os.getenv('BRACKET_MCP_SECRET') || '').trim()
  const account = ($os.getenv('BRACKET_MCP_ACCOUNT') || '').trim()
  const given = e.request.header.get('x-bracket-secret') || ''
  if (secret === '' || account === '' || !$security.equal(given, secret)) throw new NotFoundError()

  let shelf
  try {
    const user = account.indexOf('@') >= 0 ? $app.findAuthRecordByEmail('users', account) : $app.findRecordById('users', account)
    shelf = $app.findFirstRecordByFilter('libraries', 'owner = {:owner}', { owner: user.id })
  } catch (_) {
    return e.json(200, { kept: false })
  }
  if (!shelf.collection().fields.getByName('games')) return e.json(200, { kept: false })
  let games = null
  try {
    games = JSON.parse(shelf.getString('games') || 'null')
  } catch (_) {
    games = null
  }
  const predict = games && typeof games === 'object' && !Array.isArray(games) && games.predict !== undefined ? games.predict : null
  return e.json(200, { kept: true, predict: predict })
})

routerAdd('POST', '/api/nightly/bracket-mcp', (e) => {
  const secret = ($os.getenv('BRACKET_MCP_SECRET') || '').trim()
  const account = ($os.getenv('BRACKET_MCP_ACCOUNT') || '').trim()
  const given = e.request.header.get('x-bracket-secret') || ''
  if (secret === '' || account === '' || !$security.equal(given, secret)) throw new NotFoundError()

  if ((e.request.header.get('content-type') || '').indexOf('application/json') !== 0) throw new BadRequestError('JSON only.')
  const body = e.requestInfo().body || {}
  const predict = body.predict
  const base = body.base
  if (typeof base !== 'number' || !predict || typeof predict !== 'object' || Array.isArray(predict)) throw new BadRequestError('Invalid brackets.')
  if (typeof predict.at !== 'number' || predict.at <= base || !Array.isArray(predict.open) || !Array.isArray(predict.kept) || !Array.isArray(predict.tick)) {
    throw new BadRequestError('Invalid brackets.')
  }
  // the app keeps them under 24 kB; never more than 32 kB here
  if (JSON.stringify(predict).length > 32 * 1024) throw new BadRequestError('Too large.')

  let shelf
  try {
    const user = account.indexOf('@') >= 0 ? $app.findAuthRecordByEmail('users', account) : $app.findRecordById('users', account)
    shelf = $app.findFirstRecordByFilter('libraries', 'owner = {:owner}', { owner: user.id })
  } catch (_) {
    throw new NotFoundError()
  }
  if (!shelf.collection().fields.getByName('games')) throw new NotFoundError()
  let games = null
  try {
    games = JSON.parse(shelf.getString('games') || 'null')
  } catch (_) {
    games = null
  }
  if (!games || typeof games !== 'object' || Array.isArray(games)) games = {}
  const current = games.predict && typeof games.predict.at === 'number' && games.predict.at > 0 ? Math.floor(games.predict.at) : 0
  // she saved in the meantime: the app's server reads again
  if (current !== base) return e.json(409, { message: 'The brackets changed in the meantime.' })

  const next = {}
  for (const key of Object.keys(games)) if (key !== 'predict') next[key] = games[key]
  next.predict = predict
  shelf.set('games', next)
  $app.save(shelf)
  return e.json(200, { ok: true, at: predict.at })
})

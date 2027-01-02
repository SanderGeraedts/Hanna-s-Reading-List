/// <reference path="../pb_data/types.d.ts" />

/**
 * Films and series (D-0177): merges what a signed-in person's device sends into
 * their own titles, detail by detail, in one transaction. Two devices saving at
 * the same moment keep each other's ticks, whatever the order of arriving.
 *
 *   POST /api/collections/libraries/watch   { after, titles: [{ key, data }] }
 *     200 { titles: [{ key, data, rev }], refused: [keys], more }
 *           every title with a `rev` above `after`, oldest change first, at most
 *           3 MB at a time; `more`: ask again with the highest `rev` of this answer
 *     404  this server has no place for films and series (yet)
 *
 * - `data` is flat: { "<detail>": "<stamp> <value>" }, the stamp 9 characters of
 *   base 36. Of each detail the greater text wins, so the newest stamp.
 * - A detail with a wrong name, stamp or length is dropped, the others are kept.
 * - `refused`: a wrong key, nothing usable sent, over 900 kB, or over 5,000
 *   titles. What is stored stays as it was.
 * - An `after` above everything stored here (the server was put back to an
 *   earlier day) counts as 0, so the device gets everything again.
 *
 * Under this address because the path Funnel already passes on (serve.json)
 * reaches it. Touches the two watch collections and nothing else.
 * Hooks run in their own context: keep everything inside the handler.
 */
routerAdd(
  'POST',
  '/api/collections/libraries/watch',
  (e) => {
    const MAX_TITLES = 5000
    const MAX_TITLE_BYTES = 900 * 1000
    const MAX_ANSWER_BYTES = 3 * 1000 * 1000
    const MAX_VALUE = 2000
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
    const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x)

    try {
      e.app.findCollectionByNameOrId('watch_titles')
    } catch (_) {
      throw new NotFoundError()
    }

    // only the well-formed details
    const clean = (data) => {
      const out = {}
      if (!isObject(data)) return out
      for (const name of Object.keys(data)) {
        const text = data[name]
        if (!/^[a-z][a-z0-9.]{0,23}$/.test(name)) continue
        if (typeof text !== 'string' || text.length > 10 + MAX_VALUE) continue
        if (!/^[0-9a-z]{9} /.test(text)) continue
        out[name] = text
      }
      return out
    }

    // a plain JS copy of the body, not the Go values behind it
    const body = JSON.parse(JSON.stringify(e.requestInfo().body || {})) || {}
    const sent = Array.isArray(body.titles) ? body.titles : []
    const owner = e.auth.id
    const refused = []
    const highest = (app) => {
      const r = app.findRecordsByFilter('watch_titles', 'owner = {:owner}', '-rev', 1, 0, { owner: owner })
      return r.length ? r[0].getInt('rev') : 0
    }

    const good = []
    for (const title of sent) {
      if (!isObject(title) || typeof title.key !== 'string') continue
      const data = clean(title.data)
      if (!/^(film|series):[A-Za-z0-9_-]{1,40}$/.test(title.key) || !Object.keys(data).length) refused.push(title.key)
      else good.push({ key: title.key, data: data })
    }

    // one writer at a time: the titles read here are the ones this save extends
    if (good.length) {
      e.app.runInTransaction((txApp) => {
        const collection = txApp.findCollectionByNameOrId('watch_titles')
        let count = txApp.countRecords('watch_titles', $dbx.hashExp({ owner: owner }))
        let rev = highest(txApp)
        for (const title of good) {
          const where = 'owner = {:owner} && key = {:key}'
          const found = txApp.findRecordsByFilter('watch_titles', where, '', 1, 0, { owner: owner, key: title.key })
          let record = found.length ? found[0] : null
          let stored = {}
          if (record) {
            try {
              stored = JSON.parse(record.getString('data'))
            } catch (_) {
              stored = null
            }
          }
          // stored data that can't be read is never written over
          if (!isObject(stored) || (!record && count >= MAX_TITLES)) {
            refused.push(title.key)
            continue
          }
          let changed = false
          for (const name of Object.keys(title.data)) {
            if (has(stored, name) && stored[name] >= title.data[name]) continue
            stored[name] = title.data[name]
            changed = true
          }
          if (!changed) continue
          const text = JSON.stringify(stored)
          if (toBytes(text).length > MAX_TITLE_BYTES) {
            refused.push(title.key)
            continue
          }
          if (!record) {
            record = new Record(collection)
            record.set('owner', owner)
            record.set('key', title.key)
            count++
          }
          record.set('data', text)
          record.set('rev', ++rev)
          txApp.save(record)
        }
      })
    }

    // Read after the transaction, so a long answer never makes another save wait.
    // Each title has a `rev` of its own, so going on from the last one skips nothing.
    let after = typeof body.after === 'number' && body.after > 0 ? body.after : 0
    if (after > highest(e.app)) after = 0
    const titles = []
    let size = 0
    let more = false
    while (!more) {
      const where = 'owner = {:owner} && rev > {:after}'
      const next = e.app.findRecordsByFilter('watch_titles', where, 'rev', 50, 0, { owner: owner, after: after })
      if (!next.length) break
      for (const record of next) {
        const text = record.getString('data')
        size += toBytes(text).length
        if (titles.length && size > MAX_ANSWER_BYTES) {
          more = true
          break
        }
        after = record.getInt('rev')
        let data = null
        try {
          data = JSON.parse(text)
        } catch (_) {
          continue
        }
        titles.push({ key: record.getString('key'), data: data, rev: after })
      }
    }
    return e.json(200, { titles: titles, refused: refused, more: more })
  },
  $apis.requireAuth('users'),
)

/**
 * Her own covers (D-0177): small JPEGs, written once and never changed.
 *
 *   POST /api/collections/libraries/watch/picture
 *     { key, data }  saves: 200 { key }; a key that is already there keeps its picture
 *     { key }        reads: 200 { key, data }, `data` null when there is no such picture
 *     400            a wrong key, not a JPEG data URL, over 200,000 characters, or over 6,000 pictures
 *     404            this server has no place for films and series (yet)
 *
 * `key` is a SHA-256 in lower-case hex.
 */
routerAdd(
  'POST',
  '/api/collections/libraries/watch/picture',
  (e) => {
    const MAX_PICTURES = 6000
    const MAX_LENGTH = 200000
    const PREFIX = 'data:image/jpeg;base64,'

    try {
      e.app.findCollectionByNameOrId('watch_pictures')
    } catch (_) {
      throw new NotFoundError()
    }

    const body = JSON.parse(JSON.stringify(e.requestInfo().body || {})) || {}
    const key = body.key
    const data = body.data
    const owner = e.auth.id
    if (typeof key !== 'string' || !/^[0-9a-f]{64}$/.test(key)) throw new BadRequestError('Wrong picture key.')
    const find = (app) => {
      const where = 'owner = {:owner} && key = {:key}'
      const found = app.findRecordsByFilter('watch_pictures', where, '', 1, 0, { owner: owner, key: key })
      return found.length ? found[0] : null
    }

    if (data === undefined) {
      const record = find(e.app)
      return e.json(200, { key: key, data: record ? record.getString('data') : null })
    }

    if (typeof data !== 'string' || data.length > MAX_LENGTH) throw new BadRequestError('The picture is too large.')
    const base64 = data.slice(PREFIX.length)
    // every JPEG starts with the bytes FF D8 FF, in base64 "/9j/"
    const jpeg = data.slice(0, PREFIX.length) === PREFIX && base64.slice(0, 4) === '/9j/'
    if (!jpeg || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      throw new BadRequestError('Only a JPEG picture can be kept.')
    }

    let full = false
    e.app.runInTransaction((txApp) => {
      if (find(txApp)) return
      if (txApp.countRecords('watch_pictures', $dbx.hashExp({ owner: owner })) >= MAX_PICTURES) {
        full = true
        return
      }
      const record = new Record(txApp.findCollectionByNameOrId('watch_pictures'))
      record.set('owner', owner)
      record.set('key', key)
      record.set('data', data)
      txApp.save(record)
    })
    if (full) throw new BadRequestError('There is no room for more pictures.')
    return e.json(200, { key: key })
  },
  $apis.requireAuth('users'),
)

/// <reference path="../pb_data/types.d.ts" />

/**
 * Game data kept with the shelf (D-0136, resolves Q-004): one JSON object with a key per game,
 * first the darts prediction brackets under `predict` (T-0170, at most 24 kB). The app saves it on
 * its own, apart from the books, and keeps the keys it doesn't know.
 *
 * Only adds a field; nothing existing changes. The app works with and without it (without it,
 * the brackets stay on each device). Room for the other game keys to move here later.
 */
migrate(
  (app) => {
    const libraries = app.findCollectionByNameOrId('libraries')
    if (libraries.fields.getByName('games')) return
    libraries.fields.add(new JSONField({ name: 'games', maxSize: 64 * 1024 }))
    app.save(libraries)
  },
  (app) => {
    const libraries = app.findCollectionByNameOrId('libraries')
    libraries.fields.removeByName('games')
    app.save(libraries)
  },
)

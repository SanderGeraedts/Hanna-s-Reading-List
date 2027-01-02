/// <reference path="../pb_data/types.d.ts" />

/**
 * Films and series (D-0177, T-0318): a place of their own, apart from the shelf.
 *
 * - watch_titles: one record per film or series. `data` is a flat JSON object of
 *   details, each with its own stamp; `rev` goes up by one per person on every change.
 * - watch_pictures: her own covers, one small JPEG per record, never changed.
 *
 * All API rules are closed: only pb_hooks/watch.pb.js reads and writes them.
 * Only adds two collections; nothing existing is read or changed.
 */
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const closed = { listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null }
    const ownerField = {
      type: 'relation',
      name: 'owner',
      collectionId: users.id,
      required: true,
      maxSelect: 1,
      cascadeDelete: true,
    }
    app.save(
      new Collection({
        type: 'base',
        name: 'watch_titles',
        ...closed,
        fields: [
          ownerField,
          { type: 'text', name: 'key', required: true, max: 60 },
          { type: 'json', name: 'data', maxSize: 1024 * 1024 },
          { type: 'number', name: 'rev', required: true, onlyInt: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_watch_titles_key ON watch_titles (owner, key)',
          'CREATE UNIQUE INDEX idx_watch_titles_rev ON watch_titles (owner, rev)',
        ],
      }),
    )
    app.save(
      new Collection({
        type: 'base',
        name: 'watch_pictures',
        ...closed,
        fields: [
          ownerField,
          { type: 'text', name: 'key', required: true, max: 64 },
          { type: 'text', name: 'data', required: true, max: 200000 },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_watch_pictures_key ON watch_pictures (owner, key)'],
      }),
    )
  },
  (app) => {
    for (const name of ['watch_pictures', 'watch_titles']) {
      try {
        app.delete(app.findCollectionByNameOrId(name))
      } catch (_) {
        // already gone
      }
    }
  },
)

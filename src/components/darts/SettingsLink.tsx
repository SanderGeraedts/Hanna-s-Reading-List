import { openSettings } from '../settings/openSettings'

/** Darts › More, in the place the settings had: the way to them on ⚙️ Settings (T-0274). */
export function SettingsLink() {
  return (
    <section className="dash-card darts-wide" aria-labelledby="darts-settings-title">
      <h2 id="darts-settings-title">Settings</h2>
      <button type="button" className="btn darts-settings-toggle" onClick={() => openSettings('darts')}>
        <span aria-hidden>⚙️</span> Darts settings ›
      </button>
    </section>
  )
}

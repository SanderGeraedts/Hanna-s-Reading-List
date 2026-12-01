import type { WelcomeBook } from '#/lib/welcomeBack'
import { WELCOME_TEXT, WELCOME_TITLE } from '#/lib/welcomeBack'
import { Cover } from './common'
import { useDog } from './dog/DogContext'

/**
 * The full welcome back (T-0137, D-0105 §8–10): after 3 or more days without reading, a warm
 * card at the very top of the dashboard with the easiest way back. Not a dashboard block: it
 * can't be moved or hidden and has no close button; it goes once she has read today. Never a
 * word about streaks, days, missing or losing anything.
 */
export function WelcomeCard({ way, onShowBook }: { way: WelcomeBook | null; onShowBook: (id: string) => void }) {
  // with Dog as her companion, her dog greets her (T-0154, D-0121 §6)
  const dog = useDog()
  return (
    <section className="dash-card welcome-card" aria-labelledby="welcome-title">
      <h2 id="welcome-title">{WELCOME_TITLE}</h2>
      <p className="welcome-text">{WELCOME_TEXT}</p>
      {dog?.companion === 'dog' && <p className="welcome-text dog-welcome">{dog.name} is so happy you're here! 🐾</p>}
      {way && (
        <div className="welcome-book">
          <button type="button" className="cover-btn" onClick={() => onShowBook(way.book.id)} aria-label={`Open ${way.book.title}`} tabIndex={-1}>
            <Cover book={way.book} small />
          </button>
          <div className="welcome-book-text">
            <strong className="welcome-book-title">{way.book.title}</strong>
            {way.line && <span className="muted small-text">{way.line}</span>}
          </div>
          <button type="button" className="btn welcome-open" onClick={() => onShowBook(way.book.id)} aria-label={`Open ${way.book.title}`}>
            Open
          </button>
        </div>
      )}
    </section>
  )
}

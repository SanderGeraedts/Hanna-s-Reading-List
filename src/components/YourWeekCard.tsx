import type { Book } from '#/lib/library'
import type { YourWeek, WeekGoal } from '#/lib/yourWeek'
import { amountLine, goalText, weekShareSpec } from '#/lib/yourWeek'
import { Cover } from './common'
import { ShareButton } from './ShareButton'
import { usePractice } from './PracticeContext'
import { practiceWeekLine, practisedCount } from '#/lib/practice'

/**
 * Your week (T-0137, D-0105 §1–5): on a Sunday, a look back on Monday to today and one quiet
 * goal for next week. Each line shows only when it has something; the order is fixed. Without a
 * week (another day, while arranging) only the title shows, so she can place the block.
 *
 * Room for later (D-0105 §2): the garden's stepping stones (T-0135) take the place of the day
 * marks, and the bookshop's orders filled (T-0136) go into the shop line (`shopLine(…, orders)`).
 */
export function YourWeekCard({
  week,
  goalMet = false,
  goal,
  den,
  shop,
  onShowBook,
  onOpenCalendar,
  onOpenCreatures,
  onOpenOrchestra,
  onOpenShop,
}: {
  /** the week, or null on a day it has nothing to show */
  week: YourWeek | null
  /** last week's goal was met: "✓ Last week's goal done" */
  goalMet?: boolean
  /** next week's goal */
  goal?: WeekGoal | null
  /** "🥚 1 hatched · 🍪 23 cookies", or null */
  den?: string | null
  /** "📚 12 sold · 🪙 40 coins", or null */
  shop?: string | null
  onShowBook: (id: string) => void
  /** each line to its page in one tap (Hanna, 3 Dec 2026): the amount to the calendar, */
  onOpenCalendar?: () => void
  /** the den line to Creatures, */
  onOpenCreatures?: () => void
  /** the practice line to the Orchestra, */
  onOpenOrchestra?: () => void
  /** and the shop line to the Bookshop */
  onOpenShop?: () => void
}) {
  const amount = week ? amountLine(week) : ''
  // music practice (T-0156 Design A2): "🎵 Practised 5 of 7 days", left out at 0
  const practice = usePractice()
  const practiceLine = week ? practiceWeekLine(practisedCount(practice.days, week.days.map((d) => d.day))) : null
  return (
    <section className="dash-card your-week" aria-labelledby="your-week-title">
      <div className="dash-card-head">
        <h2 id="your-week-title">Your week</h2>
        {week && <ShareButton spec={() => weekShareSpec(week)} label="your week" />}
      </div>
      {week && (
        <>
          {goalMet && <p className="small-text your-week-met">✓ Last week's goal done</p>}
          {/* the day marks; the garden's stones (T-0135) take their place once they are on main */}
          <div className="week-dots your-week-days" role="img" aria-label={`Read on ${week.readingDays} ${week.readingDays === 1 ? 'day' : 'days'} this week`}>
            {week.days.map((d) => (
              <span key={d.day} className={['week-dot', d.read && 'read', d.today && 'today', d.future && 'future'].filter(Boolean).join(' ')} aria-hidden>
                <span className="week-dot-mark" style={d.read && d.color ? { background: d.color, borderColor: d.color } : undefined} />
                <span className="week-dot-label">{d.label}</span>
              </span>
            ))}
          </div>
          {amount && <p className="small-text your-week-amount">{lineTo(amount, onOpenCalendar)}</p>}
          {practiceLine && <p className="small-text your-week-line your-week-practice">{lineTo(practiceLine, onOpenOrchestra)}</p>}
          {week.finished.length > 0 && (
            <>
              <p className="muted small-text your-week-label">Finished</p>
              <ul className="your-week-covers">
                {week.finished.map((b: Book) => (
                  <li key={b.id}>
                    <button type="button" className="cover-btn" onClick={() => onShowBook(b.id)} aria-label={`Open ${b.title}`} title={b.title}>
                      <Cover book={b} small />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {den && <p className="small-text your-week-line">{lineTo(den, onOpenCreatures)}</p>}
          {shop && <p className="small-text your-week-line">{lineTo(shop, onOpenShop)}</p>}
          {goal && (
            <p className="small-text your-week-goal">
              <strong>Next week:</strong> {goalText(goal)}
            </p>
          )}
        </>
      )}
    </section>
  )
}

/** A line that goes to its page when there is one to go to, else plain text. */
function lineTo(text: string, onOpen?: () => void) {
  if (!onOpen) return text
  return (
    <button type="button" className="link-btn ink-inherit" onClick={onOpen}>
      {text}
    </button>
  )
}

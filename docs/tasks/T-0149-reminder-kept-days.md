---
id: T-0149
title: "Let the 20:00 reminder count kept reading days"
description: "The nightly reminder route also sends each person's kept days (D-0115) and the app's server counts them in the reminder's read-today check and streak, so the evening reminder agrees with the streak the app shows; held for Sander."
status: Done
size: small
depends_on: [T-0143]
decisions: [D-0115, D-0110, D-0107, D-0101, D-0005, D-0077, D-0003, G-0019, G-0026, G-0031]
raised_on: 2026-11-29
done_on: 2026-12-02
result: ["https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/302", "https://github.com/SanderGeraedts/Hanna-s-Reading-List/pull/303"]
---

# Goal

Since T-0143 a day she read only in a book she later removed is a **kept day** (D-0110) and counts
everywhere in the app. The 20:00 reminder on the server doesn't know them yet: it reads only her
books, so on every evening of a streak that includes a kept day it counts a shorter streak, or
none, and can say "Time to read" with the wrong words (T-0143's tester found this). Hanna asked
for the reminder to agree with the app; Sander agreed on 29 November 2026 (issue #301).

What changes (D-0115):

1. `deploy/nas/pb_hooks/reminders.pb.js`: `GET /api/nightly/reminders` adds `kept` per item: the
   `keptDays` of the owner's extras entry in `challenges`, or `null`. Nothing else from
   `challenges`; the secret check is unchanged; a value that can't be read gives `null`, never an
   error.
2. `src/server/reminders.ts`: read `kept`, clean it with `cleanKeptDays`, make it a day set with
   `keptDaySet`, and pass it to `readOn` and to `reminderMessage` (which passes it on to
   `streakBefore`; `src/lib/reminder.ts` gains the optional argument). No `kept` = as today.

Nothing a user sees changes apart from the reminder's words being right.

# Done when

1. `pnpm test` passes, with new tests in `src/server/reminders.test.ts` and
   `src/lib/reminder.test.ts` (fakes only, no real server) that show:
   - with books covering 22–25 and 27 November and a kept day on 26 November,
     `reminderMessage(books, '2026-11-28', kept)` gives the "🔥 6 days in a row" streak text,
     and without the kept day it does not;
   - a kept day on today counts as read: no notification is sent for that item and
     `readToday` goes up;
   - an item with `kept: null`, a missing `kept`, or rubbish in `kept` behaves as today.
2. `pnpm run build` and `pnpm exec harness check` pass.
3. The diff touches only `deploy/nas/pb_hooks/reminders.pb.js`, `src/server/reminders.ts`,
   `src/lib/reminder.ts`, their tests and docs: `git diff --name-only T-0143-kept-reading-days`
   lists nothing else (no `shelf.ts`, `shelfMerge.ts`, migrations).
4. Remaining after merge, for **Sander**: review and merge the pull request; the Backend image
   workflow rebuilds the image and Watchtower restarts PocketBase; the next 20:00 run works.

# Notes

- **Size small**: server and hook only; no design before the build. What she sees: on an evening
  when a kept day is part of her streak, the reminder names the full streak, exactly as the app.
- **Needs Sander** (guardrails group 3, D-0077): the change is in `deploy/nas/`, so it is a
  change to the live database's server. Sander agreed on 29 November 2026 (Hanna said so;
  recorded on #301).
- Built on the **local** branch `T-0143-kept-reading-days` (`src/lib/keptDays.ts`,
  `src/lib/extras.ts`, `readOn(books, day, kept)` and `streakBefore(books, today, kept)` already
  take kept days). The pull request can only follow T-0143's.
- **The pull request** is opened only when Hanna says to push: a **draft**, labels
  `needs-sander` and `waits-for-engineer`, `Closes #301`, and at the top of the description a
  **Needs Sander** section: what Hanna asked (the reminder should count kept reading days, like
  the app), that she said Sander agreed on 29 November 2026, and a checklist:
  - [ ] review and merge (held by the auto-merge workflow)
  - [ ] the Backend image workflow builds the new image; Watchtower restarts PocketBase with it
  - [ ] after the next 20:00 run, the reminder's result shows no errors
  Never mark it ready or merge it.
- Reading `$app` records in the hook: keep everything inside the handler (as the file says);
  `challenges` is a JSON field on `libraries` (`pb_migrations/1795651200_own_challenges.js`).
- Local only (G-0019): never call the real account server or pull Netlify's settings; no
  secret is read or printed (G-0026).

# Design

Nothing visible beyond the reminder's words (size small).

# Test

Tester, 2026-11-29, local worktree at 0aefd3b. Nothing is pushed, so there is no CI run to read; everything below ran here, with fakes only and never against the real account server.

Commands and their actual output:

- `CI=true pnpm install --frozen-lockfile` → "Done in 5s using pnpm v10.34.9".
- New and affected tests (`src/lib/reminder.test.ts`, `src/server/reminders.test.ts`, `src/lib/keptDays.test.ts`), run twice → "Test Files  3 passed (3); Tests  55 passed (55)" both times.
- Done when 1, `pnpm test` → "Test Files  236 passed | 2 skipped (238); Tests  2958 passed | 22 skipped (2980)", no failures, no retries.
- `pnpm exec tsc --noEmit` → exit 0.
- Done when 2, `pnpm run build` → "✓ built in 1.24s" / "✓ built in 1.11s" (`src/routeTree.gen.ts` put back).
- Done when 2, `pnpm exec harness check` → "✓ tasks: 101 tasks, index in step; ✓ decisions: 96 records, index complete, 4 overrules valid; ✓ engineers: 2 listed; ✓ generated files: current".
- Done when 3, `git diff --name-only T-0143-kept-reading-days` → `deploy/nas/pb_hooks/reminders.pb.js`, D-0115, `docs/decisions/index.md`, this task, `docs/tasks/index.md`, `src/lib/reminder.test.ts`, `src/lib/reminder.ts`, `src/server/reminders.test.ts`, `src/server/reminders.ts`. Nothing else: no `shelf.ts`, no `shelfMerge.ts`, no migrations.
- `node --check deploy/nas/pb_hooks/reminders.pb.js` → no errors (syntax only).

The hook has no automated test, so I read it line by line:

- The secret check in both routes is unchanged, word for word. **OK.**
- Only `kept` is added to each item, and it carries the extras entry's `keptDays` and nothing else from `challenges`. **OK.**
- The value is read with `JSON.parse(shelf.getString('challenges') || 'null')`, the same way `creatures.pb.js`, `favourites.pb.js` and `history.pb.js` read their JSON fields. **OK.**
- No shelf, no challenges, no extras entry, or unreadable JSON all give `kept: null`. The inner try/catch sits inside the old one, and a failure there still leaves `books` as it was. The route can't fail because of `kept`. **OK.**
- Minor, no change needed: a `keptDays` that is an array also passes `typeof === 'object'` and is sent as it is. The app's server cleans it to nothing (`cleanKeptDays` refuses arrays), and it still carries nothing but the kept-days value.

What I tried to break (the new tests, plus a throwaway test that I deleted afterwards):

- `kept` set to null, left out, rubbish, an array or a string: each gives sent 1, readToday 0, and a message without the kept streak, the same as before the change (new tests). In my own probe, `keptOf` also gives 0 days for a number, a boolean, `{2026: null}`, `{2026: ['a']}` and a 100,000-character string. **OK.**
- A kept day on today: "sent 0, readToday 1", and no notification goes out. **OK.**
- A streak with a kept gap day (22–25 and 27 November on the books, 26 November kept): "🔥 6 days in a row" / "Read a little of The Hobbit to make it 7.". Without the kept day the title is not that. **OK.**
- A streak made only of kept days, with no books or `books: null`: "🔥 3 days in a row" / "Read a little today to make it 4." with no book named, which matches D-0110 (a kept day names no book). **OK.**
- An older route that sends no `kept` behaves as before (D-0115 §3). **OK.**

Verdict: **passed** locally (nothing pushed, on Hanna's say-so). The task stays Doing: after Hanna says to push, the draft needs-sander pull request, then Sander's review and merge, the Backend image workflow and Watchtower, and a clean 20:00 run.

# Log

- 2026-11-29 architect: raised from T-0143's tester finding and issue #301 (Sander agreed 29 November, per Hanna); recorded D-0115 (the route sends only the kept days); size small, to the developer; needs-sander draft PR only when Hanna says to push.
- 2026-11-29 developer: built locally on T-0149-reminder-kept-days (not pushed, no PR yet: Hanna says when). `reminders.pb.js` adds `kept` per item (the extras entry's `keptDays`, else `null`; unreadable challenges give `null`; secret check unchanged); `src/server/reminders.ts` cleans it (`keptOf` = `keptDaySet(cleanKeptDays(kept))`) and passes it to `readOn` and `reminderMessage`, which passes it to `streakBefore`. New tests: `src/lib/reminder.test.ts` (kept 26 Nov gives "🔥 6 days in a row", without it not) and `src/server/reminders.test.ts` (kept today: sent 0, readToday 1; kept null / missing / rubbish / array / string as today); 3 of them fail without the change. Check: `pnpm test` 236 files passed, 2958 tests passed (22 skipped); `pnpm run build` passed; `tsc --noEmit` clean; `git diff --name-only T-0143-kept-reading-days` lists only the hook, reminder(s).ts, their tests and docs (D-0115, the decision and task indexes, this task); `harness check` passed.
- Remaining: Hanna says to push; then the draft needs-sander PR (Closes #301); for **Sander**: review and merge, Backend image workflow and Watchtower restart PocketBase, the next 20:00 run shows no errors.
- 2026-11-29 tester: passed (tests run twice, pnpm test, build, harness check green; the diff touches only the hook, reminder(s).ts, their tests and docs; hook read line by line: secret check unchanged, only keptDays sent, null on any read problem, the route never fails). Remaining: Hanna says to push; then the draft needs-sander pull request (Closes #301); for Sander: review and merge, the Backend image workflow and Watchtower restart PocketBase, the next 20:00 run shows no errors.
- 2026-12-09 lead: the app side went live in #302; Sander merged the server half (#303) on 2 Dec 2026. Done.

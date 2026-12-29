---
id: Q-005
title: "May saving the challenges and extras first check on the server that no newer list is there?"
description: "Challenges and extras are saved as one whole list, so a device with an older copy can wipe a newer one; a safe fix needs a conditional write in src/server/shelf.ts."
status: Open
raised_on: 2026-12-29
raised_by: architect
issue: "https://github.com/SanderGeraedts/Hanna-s-Reading-List/issues/400"
blocks: []
resolved_by: []
tags: [storage, sync, needs-sander]
---

# Question

`saveChallenges` in `src/server/shelf.ts` replaces the whole `challenges` field with what the device
sends, without looking at what is stored. That field holds Hanna's own challenges and the extras
(darts settings, holiday, companion, treats and so on). A device that holds an older copy can
therefore wipe what another device saved. Books are saved through `src/lib/shelfMerge.ts` and are not
part of this question.

It was reproduced in a local test with made-up data: reading the list fails on one device, something
is saved there, and a challenge added on another device is gone. No loss of Hanna's real data from
this is known.

A fix in the app alone was built and tested (T-0297, branch `safe-save-2026-12-29`, not live). It
closes that case, but the tester found four other ways to mix up data, for example a phone that wakes
up with an answer from before the other device's save. The app alone can't rule these out, because
only the server knows what is stored at the moment of saving. May `src/server/shelf.ts` change for this?

# Options

1. **A conditional save in `src/server/shelf.ts`** (recommended). The device sends the list it last read
   along with the new one. If the stored list differs from it, nothing is written and the stored list
   comes back; the app merges and tries again. Work for Sander: review and merge one held pull
   request; no migration. The read and the write are two requests to PocketBase, so a gap of
   milliseconds stays. A tab still on the old version saves as before until it is reloaded.
2. **The same check in one transaction, in a hook in `deploy/nas/pb_hooks/`.** Closes the last gap too, but
   the image is rebuilt and PocketBase restarts, and there is one more hook to maintain.
3. **Leave it.** Nothing to do; Hanna reloads the app before changing something on another device.

With option 1 or 2 the merge from T-0297 can be reused, after the tester's four points are fixed.

# Answer

Open.

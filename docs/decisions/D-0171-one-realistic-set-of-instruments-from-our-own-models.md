---
id: D-0171
title: "One set of realistic instruments, pictures of our own 3D models, stands wherever the app shows an instrument; no musician figures"
description: "All thirteen instruments and the sleep instruments are modelled in scripts/instrument-art and rendered beforehand (at most 40 kB each, 10 kB at night, 300 kB together); a plain shape stands there until the picture is in or when it fails; the oboe and the clarinet stand a fifth larger with a smaller ribbon. Only the concerts and the Night page show instruments: the garden and the book room stay without. Takes the place of D-0127 §4 and the figures and models in its §1, §2, §5 and Consequences; adds to D-0162 and D-0167."
status: Accepted
date: 2026-12-31
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [music, night, pictures, wrap-up]
---

# Context

D-0127 §4 chose round, plush musicians holding soft instruments, modelled with Fable. Hanna (28
December 2026, T-0282): "make the instruments more realistic", all of them, everywhere, and no
figures. She plays oboe and clarinet. On 31 December 2026 she approved the example pictures of the
oboe, clarinet, violin and horn ("The instruments look good as well"), with these picks: oboe and
clarinet about a fifth larger than life with a smaller ribbon, so the keys show, and a darker brown
varnish on the violin. Fable is no longer used (her word, 3 December 2026).

The task also names the garden and her room. No instruments stand there any more: she had the
bandstand and the musicians taken out of the garden on 2 December 2026, the garden has been one
painted map since D-0154, and D-0131 took the music corner out of the room.

# Decision

1. **One set.** The thirteen instruments of the orchestra and the twelve sleep instruments come from
   our own models in `scripts/instrument-art/`: real shapes and proportions, wood and metal that
   shine, edges slightly rounded, no outline and no face. Harp, glockenspiel and the like are the
   same model in both places. Nothing is taken from the internet.
2. **Pictures, not 3D.** `pnpm run render:instruments` renders each once, see-through, into
   `public/instruments/` and writes places, shapes and version to `instrumentArt.ts`. The page holds
   no 3D code for them and paints no canvas.
3. **Light.** At most 40 kB per instrument, 10 kB per sleep instrument, 300 kB together; a test
   counts them. The page fetches only the kinds it shows, and the stage's only once it is near sight.
4. **A plain shape first.** The instrument's outline in one colour stands there until the picture
   is in, and stays when it fails or she is offline.
5. **Sizes.** Instruments stand on the stage at sizes that suit each other, not to one scale. The
   oboe and the clarinet are a fifth larger, their ribbon about two thirds of the others'. A ribbon
   never covers keys or valves where there is another place for it.
6. **Where.** The concerts (Orchestra and the wrap-up story), the Night page and its share picture.
   The garden and the book room stay without instruments, as she chose; putting them back is a new
   wish of hers.
7. **D-0127 §4 no longer holds,** nor do the figures and models in its §1, §2, §5 and Consequences. Who plays, the
   instrument per series, the concerts, the programme and "worked out, never saved" do.

# Rationale

The same way as the Night hill (D-0167) and the Sweet shop (D-0169): real light and fine detail for
a few kB, on a phone too. Live 3D would add its library and drawing time for things that stand still.
Real scale would make the flute tiny beside the double bass.

# Consequences

- A change to a model means rendering again; the address then changes by itself, because the offline
  worker keeps the folder for good.
- The room's and the garden's 3D and picture budgets are untouched.

# Guidance for agents

- Hanna judges the keywork of the oboe and the clarinet. Don't change those two without showing her.
- Don't edit `instrumentArt.ts` by hand, and don't put outlines, faces or figures back.
- A new instrument needs a model, a render and a ribbon place; the tests say what is missing.

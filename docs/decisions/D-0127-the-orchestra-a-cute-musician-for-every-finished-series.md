---
id: D-0127
title: "The orchestra: a cute musician for every finished series, playing in the year's bandstand, with silent concerts and a year-end concert and programme in the wrap-up"
description: "Every series finished in a year (the lantern rule, D-0103 §4) adds a round, plush musician to that year's garden, playing an instrument chosen from the series' genre; Hanna's own seat is the oboe giving the tuning A; before the bandstand (D-0126) they wait on the grass by the path; a silent concert plays once per device when one joins; the wrap-up ends with a night concert with lanterns and a programme leaflet; worked out, never saved; Fable makes only the instrument and musician models."
status: Accepted
date: 2026-11-29
decided_by: architect
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [music, garden, wrap-up, 3d]
---

# Context

Hanna asked (28 November 2026, T-0156) for an orchestra: every finished series adds a musician
playing a genre-fitting instrument, with her as the oboe giving the tuning A. It lives in the
garden's bandstand; until that is earned the musicians wait on the grass by the path. A silent
animated concert plays when a musician joins; the year wrap-up ends with the whole orchestra in
the bandstand at night with lanterns, the series they came from and the year's practice days,
plus a concert programme leaflet. Musicians are cute like her creatures (round, plush), not
realistic. The instruments' and musicians' 3D models are made with the Fable model; everything
else by the normal team; usage kept low.

# Decision

1. **Who plays.** Each series finished in a reading year, by the lantern rule (D-0103 §4: 2+
   books, every book of it that is out read; its day the latest first finish; never a sleep
   series), is one musician in that year's garden. A series that stops being finished (a new
   book is added) sends its musician to wait on the grass until it is read, as the lantern moves.
2. **Her seat.** The oboe chair at the front is hers: a musician in lilac with an oboe, there
   from the year's first musician. It is not a picture of her, only her seat. In every concert
   she plays first: a floating "A" while the others tune.
3. **Instruments by genre** (`seriesGenre`, the genre most of the series' books have), chosen by
   the team; Hanna checks them on the preview: Fantasy harp; Romance violin; Science fiction
   glockenspiel; Dystopian trumpet; Mystery bassoon; Thriller timpani; Crime double bass; Horror
   cello; Mythology French horn; Historical fiction cello; Adventure trumpet; Young adult flute;
   Children's glockenspiel; Classics violin; Humour tuba; Graphic novel tuba; Poetry flute;
   Biography cello; Self-help clarinet; Non-fiction clarinet; no genre violin. Twelve instruments
   in all, with the room's clarinet and oboe. The table lives in one module and may change on
   her word without a new decision.
4. **The look.** One round, plush musician figure (cute like her creatures, big friendly eyes, a
   tiny bow tie), tinted in her pastels by instrument, holding its instrument; made with the
   Fable model, as are the twelve instruments. The bandstand, the places on the grass, the
   concerts, the flat phone drawing and the wrap-up slides are made by the normal team.
5. **Where they are.** With a bandstand (D-0126) the orchestra sits in it, seated by instrument
   family; without one they stand on the grass by the path with their instruments. Both garden
   views (D-0051): the 3D view on the computer, the flat drawing on the phone. The 3D view stays
   inside D-0051's budget with the bandstand and a full orchestra: musicians and instruments are
   instanced, at most 16 are drawn in the bandstand (more wait around it on the grass), and a
   budget test fills it.
6. **A musician joins.** The first time the garden is opened after a new musician joined, a short
   silent concert plays (the oboe's A, the others play along with notes floating up, a bow at the
   end), once per musician per device (remembered in localStorage, like other seen marks).
   Reduce motion shows a still picture with one line instead.
7. **The year-end concert.** The wrap-up story (D-0061) gets a concert slide for any year with at
   least one musician: the year's orchestra in the bandstand at night with lanterns (on the grass
   in a year without a bandstand), with the series they came from and "N practice days"
   underneath (left out when 0). It is drawn in 2D so it plays on her phone. Then a **programme
   leaflet** slide: the year as a concert programme; the pieces are her finished series in the
   order she finished them, the musicians listed by instrument, her oboe first; it can be saved
   as a picture like the wrap-up's share picture.
8. **A note at a finish.** In the finishing party (D-0102) her shelf companion sometimes (one
   finish in three, chosen from the book's id so it doesn't change) lets a few notes float up.
   Silent.
9. **Silent.** No sound in any concert; the only sounds in the app are the calm reading sounds
   (D-0128), which concerts don't start.
10. **Worked out, never saved.** Musicians, seats and concerts come from her books and the
    practice bitmap; nothing new is saved and nothing goes to the server.

# Consequences

- No change to `src/server/shelf.ts`, `shelfMerge.ts` or `deploy/nas/`.
- Fable's work is one batch: the twelve instruments (the clarinet and oboe shared with the music
  corner), the instrument stand, the music stand and the one musician figure. Another Fable run
  needs Hanna's word (usage).

# Guidance for agents

- Count finished series with the same function as the lantern and the big party, never a copy
  of the rule.
- Keep the instrument table in one module, with a test that every genre in `GENRES` has one.

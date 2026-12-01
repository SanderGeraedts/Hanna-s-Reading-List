---
id: D-0114
title: "Real animals get truer shapes and natural movement, redesigned by the normal team one species at a time, starting with the red fox and the capybara"
description: "At Hanna's request a real animal's base look is redrawn to read as that animal (snout, ears, paws, tail) while keeping big friendly eyes and a soft round body, and it gains natural poses (walk, sit, sleep, tail swish, ear twitch); the normal agents do it, not Fable, which narrows D-0033 §14; fur colours and markings stay; one species at a time, red fox and capybara first; outfits, growth stages, the den budget and the phone rules (D-0033 §13, D-0040) still hold."
status: Accepted
date: 2026-11-29
decided_by: requester
overrules: []
replaces: []
replaced_by: []
resolves: []
tags: [creatures, den, looks, animation, phone]
---

# Context

On 28 November 2026 Hanna asked for the creatures to be more realistic while staying cute: real
animal shapes (a proper snout, ears, paws and a tail, so a fox is clearly a fox), with big
friendly eyes and soft round bodies, and more natural movement (walking, sitting and sleeping
like the real animal, the tail swishing, the ears twitching). She did not ask for any change to
the fur's surface or its markings. She wants to start with the two species she keeps now, the
red fox and the capybara, check them on her own computer, and then have the other species done
later, one by one.

D-0033 §14 says the base 3D look of each creature is designed once by an agent on the Fable
model and everything after that by the normal agents. Hanna asked that this work be done by the
normal team, without Fable.

# Decision

1. **Truer shapes, still cute.** A redesigned real animal reads as that animal at a glance: its
   own snout length, ear shape, paws and tail. Big friendly eyes and a soft, round body stay; it
   is not made lifelike or scary. Fur colours and markings stay as they are.
2. **Natural movement.** Each redesigned animal gets poses of its own: a walk (gait that fits the
   animal), sitting, sleeping (curled like the real animal), and small idle motions: the tail
   swishing and the ears twitching. These replace the generic poses for that species only.
3. **The normal team does it.** The UX designer, developer and tester redesign the base look;
   no Fable agent. This narrows D-0033 §14 for this redesign; the rest of D-0033 stays Accepted.
4. **One species at a time.** Red fox and capybara first (T-0148). Each further species is its
   own task, raised when Hanna asks for it after checking the earlier ones.
5. **What still holds:** every outfit fits each growth stage of the species (baby, young,
   grown-up); the den's budget test (`src/components/creatures/denBudget.test.ts`: 60 draw calls
   and 20,000 triangles on a phone, 80 / 40,000 on a computer) passes unchanged in its limits;
   on a phone movement stays as D-0033 §13 and D-0040 allow (small idle motions, the current
   pet's short gentle wander), reduce motion keeps the animal still, and a scene stops drawing
   when its page is hidden. No new saved data: the change is only in how the creature is drawn
   and moves.

*Corrected on 29 November 2026, before this record was merged: the second species was first
written down as the polar bear; Hanna answered that her second pet is a capybara.*

# Rationale

Hanna knows what she wants her pets to look like and can judge the result on her own screen. The
normal team already builds growth stages, outfits and animations from the base looks, so it is
the team best placed to keep them fitting. Doing one species at a time lets her correct the style
on two animals before it is copied to fifteen.

# Consequences

- Until all real animals are done, redesigned and older species stand side by side in the album
  and the den; that is accepted.
- Outfit anchors (head, neck, back) move with the new shapes and must be refitted per stage.
- The creature stills and share pictures that are rendered from the models pick up the new look.

# Guidance for agents

- Preserve: species ids, colours, markings, shiny colours, outfit slots, growth stages, the den
  budget's limits and the phone rules. Never put a pet's name in the code, tests or docs.
- Avoid: adding draw calls per creature beyond what the den budget allows; animations that run
  every frame on a phone while the creature is meant to rest.
- Stop and ask the architect when a shape can't stay inside the budget, or when the change
  would touch saved data or another species.

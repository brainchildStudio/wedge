---
name: one-screen-one-agent
description: When layout or arrangement changes touch several screens, hand each screen to its own design sub-agent instead of applying one layout to all. Use for "rearrange", "responsive layout", "redo the screens", "make these consistent".
---

# One screen, one agent

One shared layout laid over every screen looks even and works badly. A grid that suits a list squeezes a board game to the top corner.

## Steps

1. List the screens and what each one is for (one line each).
2. Start one design-capable sub-agent per screen, with the strongest model you have for design judgment.
3. Each brief contains:
   - the screen, its job, and the one thing the user does there
   - the breakpoints or modes that may change, and the ones that must stay as they are
   - tokens and components to reuse
   - the reference captures (see `look-first`)
   - "choose the arrangement that fits this screen and give the reason in one line"
   - "check three widths with headless screenshots before reporting" (see `headless-check`)
   - no commits, no installs, no visible windows or sound
4. Collect the one-line reasons. If two screens ended up with the same arrangement, make sure it was a decision and not a default.
5. Install, run and report yourself. Sub-agents do not do the final handover.

## Rules

- Control buttons (back, sound, settings) follow one placement rule across screens. Everything else is decided per screen.
- Do not shrink the brief to "make it nice". State the scope and what must not change.

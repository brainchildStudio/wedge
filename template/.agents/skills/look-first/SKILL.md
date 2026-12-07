---
name: look-first
description: When the user gives a reference (URL, screenshot, playground, named style), open and capture it yourself before building or delegating. Use for "like this site", "this style", "reference", or any named look. Do not guess from the name.
---

# Look first

A style name is not a reference. "Soft yellow" can mean a yellow page or a white page with one yellow button. Look before you build.

## Steps

1. Capture the reference with a headless browser (Playwright). Desktop and phone width. Do not open a visible window.
2. Write down what you see, in plain words: background, card color, where the accent color appears and how much, type scale, spacing, radius, motion.
3. Put those notes in the delegation prompt. Attach the capture files by path.
4. Ask the sub-agent to end its report with a "References used" section.
5. Before handing back, put the result next to the capture and check each note.

## Rules

- Take structure and proportion. Do not copy names, copy, or assets. Rebuild it in the project's own tokens.
- If the project has its own colors and fonts, those win over the reference.
- If it is unclear whether the user wants "the same" or "inspired by", say which one you assumed in one line and go on. For "the same", use the measured values (see `copy-measured-values`).
- A reference behind a login or from someone else's private work: capture only what the user is allowed to share, and say what you skipped.

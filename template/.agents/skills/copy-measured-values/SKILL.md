---
name: copy-measured-values
description: When the user wants a screen to match a template, kit or live page ("same as this", "like the template"), use the source's real values (source files or computed style) instead of eyeballing a screenshot.
---

# Copy measured values

"Like the template" means the same values. A screenshot plus guessing gives a close-looking page with the wrong gray, the wrong border and the wrong scroll behavior.

## Where the values come from

1. Source files of the kit or template, if you have them: class names, tokens, CSS variables, layout rules.
2. A live page, if you only have a URL: open it headless and read computed style.

```js
// Playwright: read computed style for chosen selectors
const read = (sel) => page.$eval(sel, (el) => {
  const s = getComputedStyle(el);
  return {
    color: s.color, background: s.backgroundColor, font: s.font,
    padding: s.padding, margin: s.margin, radius: s.borderRadius,
    border: s.border, shadow: s.boxShadow, height: s.height, overflow: s.overflow,
  };
});
```

## Steps

1. Pick the elements that define the look: page background, outer frame, card, heading, body text, button, input.
2. Read their values at phone and desktop width. Write them in a small table.
3. Put the table into the build or the delegation prompt.
4. After building, read the same values from your result and diff the two tables. Fix every difference or say why it stays.

## Rules

- Look at the outer frame first. Wrong page background, border or scroll container is the most common miss.
- Same does not mean copying text, images or brand names. Take the values, replace the content.
- If the user said "inspired by" and not "same as", use the measured values as a guide for steps and ratios only.

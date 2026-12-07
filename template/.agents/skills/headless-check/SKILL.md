---
name: headless-check
description: Check a screen in a headless browser before saying it is done. Phone width must use Playwright viewport, not Chrome's --window-size. Checks horizontal overflow, 44px touch targets and text contrast. Use after any UI change.
---

# Headless check

In this workspace run `pnpm shots <screen id>` first. It builds, opens `#/frame/<id>` at phone (390) and PC (1440) with Playwright viewports, reads `innerWidth` back, saves `shots/<id>-phone.png` and `shots/<id>-pc.png`, and reports horizontal overflow, touch targets under 44px and text contrast under 4.5 (exit code 1 on any). The script below is the manual version for pages outside this app.

Do not open a visible window and do not make sound. Close the browser when you finish.

## Trap: phone width

Headless Chrome with `--window-size=390,...` can lay the page out at about 500px and only crop the image. The right edge then looks cut off, and you report a bug that does not exist. For phone widths use Playwright and read `innerWidth` back.

```js
import { chromium, devices } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, ctx] of [
  ['phone', devices['iPhone 14 Pro']],
  ['tablet', { viewport: { width: 820, height: 1180 } }],
  ['desktop', { viewport: { width: 1440, height: 900 } }],
]) {
  const page = await (await browser.newContext(ctx)).newPage();
  await page.goto(URL);
  const r = await page.evaluate(() => ({
    inner: innerWidth,
    scrollW: document.documentElement.scrollWidth,
    overflowing: [...document.querySelectorAll('body *')].filter(e => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1);
    }).length,
    small: [...document.querySelectorAll('a,button,input,select,textarea,[role=button]')]
      .filter(e => { const b = e.getBoundingClientRect();
        return b.width > 0 && (b.width < 44 || b.height < 44); }).length,
  }));
  console.log(name, r);
  await page.screenshot({ path: `check-${name}.png`, fullPage: true });
}
await browser.close();
```

## Pass conditions

- `scrollW` equals `inner` at every width, and `overflowing` is 0.
- `small` is 0, or every small target is listed with a reason (for example an inline text link).
- Text on cards is readable. Avoid long text on pale gray panels; use a white or clearly contrasting surface.
- Look at the screenshots yourself. Numbers alone do not catch a broken look.

## Report

Per width: pass or fail, the numbers, and the screenshot path.

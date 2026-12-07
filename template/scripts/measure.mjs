// Measure: 참고 주소(또는 로컬 html)를 헤드리스 Chrome 으로 열어 computed style 을 재고 다섯 다이얼을 추정한다.
//   pnpm measure <url 또는 파일> [--write]   --write 면 tokens/tokens.json 의 다이얼을 갱신. 주소를 빼면 studio.config.json 의 reference
// 폰(390)과 PC(1440) 두 폭으로 열고, 결과는 표(다이얼, 현재, 측정, 근거)로 출력. 참고 값은 재해석용이고 그대로 복제하지 않음.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { en, fail, launchChrome, say } from "./browser.mjs";
import { estimateDials } from "./measure-dials.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokensPath = join(root, "tokens/tokens.json");
const config = JSON.parse(readFileSync(join(root, "studio.config.json"), "utf8"));
const args = process.argv.slice(2);
const write = args.includes("--write");
const input = args.find((a) => !a.startsWith("--")) || config.reference;
if (!input) fail("사용: pnpm measure <url 또는 파일> [--write]", "usage: pnpm measure <url or file> [--write]");

const isUrl = /^https?:\/\//i.test(input) || input.startsWith("file://");
if (!isUrl && !existsSync(resolve(input))) fail(`파일 없음: ${input}`, `file not found: ${input}`);
const url = isUrl ? input : pathToFileURL(resolve(input)).href;
const name = (url.startsWith("file:") ? fileURLToPath(url).split("/").pop().replace(/\.[^.]+$/, "") : new URL(url).hostname.replace(/^www\./, "")) || "page";

// 페이지 안에서 보이는 요소의 computed style 을 모은다
const collect = () => {
  const bump = (m, k, w = 1) => {
    if (k != null && k !== "") m[k] = (m[k] || 0) + w;
  };
  const px = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };
  const R = { count: 0, bg: {}, family: {}, bodySize: {}, controls: [], cards: [], links: [] };
  const vw = innerWidth;
  const vh = Math.max(document.documentElement.scrollHeight, innerHeight);
  const clear = (c) => !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
  const maxRadius = (cs) => Math.max(px(cs.borderTopLeftRadius), px(cs.borderTopRightRadius), px(cs.borderBottomLeftRadius), px(cs.borderBottomRightRadius));
  const rootBg = [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor];
  rootBg.forEach((c, i) => bump(R.bg, c, vw * vh * (i ? 6 : 3)));
  const skip = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "META", "LINK", "TEMPLATE", "PATH", "DEFS", "SVG"]);
  for (const el of document.body ? document.body.querySelectorAll("*") : []) {
    if (skip.has(el.tagName.toUpperCase())) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    R.count++;
    if (!clear(cs.backgroundColor)) bump(R.bg, cs.backgroundColor, Math.min(r.width, vw) * Math.min(r.height, vh));
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    if (own.length) {
      bump(R.family, cs.fontFamily, own.length);
      const fs = px(cs.fontSize);
      if (/^(P|LI|DD|BLOCKQUOTE)$/.test(el.tagName) || (own.length >= 20 && /^(DIV|SPAN)$/.test(el.tagName))) {
        if (fs >= 11 && fs <= 24) bump(R.bodySize, String(Math.round(fs * 2) / 2), own.length);
      }
      if (el.tagName === "A") R.links.push({ color: cs.color, len: own.length });
    }
    const tag = el.tagName;
    const type = (el.getAttribute("type") || "").toLowerCase();
    const isInput = (tag === "INPUT" && !["checkbox", "radio", "hidden", "range", "color", "file", "submit", "button", "image", "reset"].includes(type)) || tag === "SELECT" || tag === "TEXTAREA";
    const isButton = tag === "BUTTON" || el.getAttribute("role") === "button" || (tag === "INPUT" && ["submit", "button"].includes(type)) || (tag === "A" && !clear(cs.backgroundColor));
    if ((isInput || isButton) && r.height >= 20 && r.height <= 120 && r.width >= 24 && R.controls.length < 200) {
      R.controls.push({ kind: isInput ? "input" : "button", w: r.width, h: r.height, radius: maxRadius(cs), bg: clear(cs.backgroundColor) ? null : cs.backgroundColor, fg: cs.color });
    } else if (!isInput && !isButton && r.width >= 140 && r.width <= 900 && r.height >= 60 && r.height <= 700 && maxRadius(cs) > 0 && R.cards.length < 200) {
      const hasEdge = ["Top", "Right", "Bottom", "Left"].some((s) => px(cs["border" + s + "Width"]) > 0 && cs["border" + s + "Style"] !== "none");
      const parentBg = el.parentElement ? getComputedStyle(el.parentElement).backgroundColor : "";
      if ((cs.boxShadow && cs.boxShadow !== "none") || hasEdge || (!clear(cs.backgroundColor) && cs.backgroundColor !== parentBg)) {
        R.cards.push({ w: r.width, h: r.height, radius: maxRadius(cs) });
      }
    }
  }
  return R;
};

const merge = (...ms) => {
  const o = {};
  for (const m of ms) for (const [k, v] of Object.entries(m || {})) o[k] = (o[k] || 0) + v;
  return o;
};

const browser = await launchChrome();
const raw = [];
try {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    try {
      await page.goto(url, { waitUntil: "load", timeout: 45000 });
    } catch (e) {
      await browser.close();
      fail(`열지 못함: ${url} (${e.message.split("\n")[0]})`, `could not open: ${url} (${e.message.split("\n")[0]})`);
    }
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await page.evaluate(async () => {
      await document.fonts?.ready;
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y < Math.min(h, 12000); y += innerHeight) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(500);
    raw.push(await page.evaluate(collect));
    await ctx.close();
  }
} finally {
  await browser.close();
}

const m = {
  count: raw.reduce((n, r) => n + r.count, 0),
  bg: merge(...raw.map((r) => r.bg)),
  family: merge(...raw.map((r) => r.family)),
  bodySize: merge(...raw.map((r) => r.bodySize)),
  controls: raw.flatMap((r) => r.controls),
  cards: raw.flatMap((r) => r.cards),
  links: raw.flatMap((r) => r.links),
};
const tokens = JSON.parse(readFileSync(tokensPath, "utf8"));
const { dials, rows } = estimateDials(m, tokens.dials, en ? "en" : "ko");

// 표 출력(한글은 두 칸으로 셈)
const width = (s) => [...String(s)].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
const pad = (s, n) => String(s) + " ".repeat(Math.max(0, n - width(s)));
const head = en ? ["dial", "current", "measured", "reason"] : ["다이얼", "현재", "측정", "근거"];
const table = [head, ...rows.map((r) => [r.dial, r.current, r.value ?? "-", r.reason])];
const cols = [0, 1, 2].map((i) => Math.max(...table.map((row) => width(row[i]))) + 2);
console.log(`\nmeasure: ${url} (${m.count} elements, ${m.controls.length} controls, ${m.cards.length} cards)\n`);
for (const row of table) console.log(`${pad(row[0], cols[0])}${pad(row[1], cols[1])}${pad(row[2], cols[2])}${row[3]}`);

const fonts = Object.entries(m.family).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f]) => f.split(",")[0].replace(/["']/g, "").trim());
mkdirSync(join(root, "measure"), { recursive: true });
writeFileSync(join(root, "measure", `${name}.json`), JSON.stringify({ source: url, measuredAt: new Date().toISOString().slice(0, 10), dials, rows, fonts }, null, 2) + "\n");

if (write) {
  tokens.dials = { ...tokens.dials, ...dials };
  writeFileSync(tokensPath, JSON.stringify(tokens, null, 2) + "\n");
  say("\ntokens/tokens.json 의 다이얼을 갱신함(pnpm dev, build 가 토큰 CSS 를 다시 만듦)", "\nUpdated the dials in tokens/tokens.json (pnpm dev and build regenerate the token CSS)");
} else {
  say("\n저장하려면 --write 를 붙여 다시 실행", "\nAdd --write to save these to tokens/tokens.json");
}

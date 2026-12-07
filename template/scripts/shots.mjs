// 헤드리스 확인: 화면마다 폰(390)·PC(1440)로 캡처하고 가로 넘침, 누르는 것 44px 미만, 글자 대비 4.5 미만을 찾는다.
//   pnpm shots [화면 id] [--url <주소>] [--no-build] [--theme light|dark]
// 기본은 빌드한 뒤 vite preview 를 포트 4360 에 띄워 쓰고 끝나면 끔. --url 이면 그 주소(dev 서버 등)를 그대로 씀.
// 화면 하나는 #/frame/<id>(앱 틀 없이 화면만)로 연다. 결과: shots/<id>-phone.png, shots/<id>-pc.png, shots/report.json. 문제가 있으면 종료 코드 1.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fail, launchChrome } from "./browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 4360;
const FRAMES = [["phone", 390, 844], ["pc", 1440, 900]];

const argv = process.argv.slice(2);
const opt = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null);
const only = argv.find((a, i) => !a.startsWith("--") && !["--url", "--theme"].includes(argv[i - 1]));
const theme = opt("--theme") === "light" ? "light" : "dark";

// 화면 id 는 src/screens/*.tsx 의 meta 에서 읽음
const ids = readdirSync(join(root, "src/screens"))
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => /meta\s*=\s*\{[^}]*?\bid:\s*["']([^"']+)["']/.exec(readFileSync(join(root, "src/screens", f), "utf8"))?.[1])
  .filter(Boolean);
if (only && !ids.includes(only)) fail(`없는 화면 id: ${only} (있는 것: ${ids.join(", ")})`, `unknown screen id: ${only} (available: ${ids.join(", ")})`);
const targets = only ? [only] : ids;
if (!targets.length) fail("화면이 없음(src/screens)", "no screens (src/screens)");

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8" });
  if (r.status !== 0) fail(`실패: ${args.join(" ")}\n${r.stdout}${r.stderr}`, `failed: ${args.join(" ")}\n${r.stdout}${r.stderr}`);
};

// 페이지 안에서 도는 검사. 값은 모두 직렬화 가능한 것만 돌려줌
const inspect = () => {
  const label = (el) => `${el.tagName.toLowerCase()}${typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24)}"`;
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0;
  };
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true;
    }
    return false;
  };
  const body = [...document.body.querySelectorAll("*")].filter((el) => !["SCRIPT", "STYLE", "SVG", "PATH"].includes(el.tagName.toUpperCase()));

  // 가로 넘침
  const overflow = [];
  const sw = document.documentElement.scrollWidth;
  if (sw > innerWidth + 1) overflow.push(`문서 가로 ${sw} > 화면 ${innerWidth}`);
  for (const el of body) {
    if (overflow.length >= 6 || !seen(el) || clipped(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) overflow.push(`${label(el)} 오른쪽 ${Math.round(r.right)}, 왼쪽 ${Math.round(r.left)}`);
  }

  // 누르는 것 44px 미만(글 속 인라인 링크는 제외)
  const small = [];
  const SEL = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="switch"], [role="tab"], [role="checkbox"], summary';
  for (const el of document.querySelectorAll(SEL)) {
    if (small.length >= 10 || !seen(el) || el.closest("[inert]")) continue;
    if (el.tagName === "A" && getComputedStyle(el).display === "inline") continue;
    const box = (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.closest("label")) || el;
    const r = box.getBoundingClientRect();
    // 칩처럼 ::before 로 누르는 영역을 넓힌 것은 그 높이를 씀
    const pre = getComputedStyle(el, "::before");
    const hit = pre.position === "absolute" ? parseFloat(pre.height) || 0 : 0;
    const iconOnly = !(el.textContent || "").trim();
    if (Math.max(r.height, hit) < 43.5 || (iconOnly && r.width < 43.5)) small.push(`${label(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }

  // 글자 대비 4.5 미만
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (css) => {
    if (!cache.has(css)) {
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = "#000";
      cv.fillStyle = css;
      cv.fillRect(0, 0, 1, 1);
      const d = cv.getImageData(0, 0, 1, 1).data;
      cache.set(css, { r: d[0], g: d[1], b: d[2], a: d[3] / 255 });
    }
    return cache.get(css);
  };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a) });
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = [];
  const dup = new Set();
  for (const el of body) {
    if (contrast.length >= 12) break;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    if (!own || !seen(el) || el.closest("[inert], :disabled, [aria-disabled='true']")) continue;
    const cs = getComputedStyle(el);
    if (cs.webkitBackgroundClip === "text") continue;
    const chain = [];
    let opacity = 1;
    let unknown = false;
    for (let p = el; p; p = p.parentElement) {
      const pc = getComputedStyle(p);
      opacity *= +pc.opacity;
      if (pc.backgroundImage !== "none") unknown = true;
      chain.unshift(pc.backgroundColor);
    }
    if (unknown) continue;
    let base = { r: 255, g: 255, b: 255 };
    for (const c of chain) base = over(rgba(c), base);
    const fg = rgba(cs.color);
    const text = over({ ...fg, a: fg.a * opacity }, base);
    const [hi, lo] = [lum(text), lum(base)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const key = label(el);
    if (ratio < 4.5 && !dup.has(key)) {
      dup.add(key);
      contrast.push(`${key} ${ratio.toFixed(2)}`);
    }
  }
  return { innerWidth, overflow, small, contrast };
};

async function waitForServer(url) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

let server = null;
let base = opt("--url");
if (!base) {
  if (!argv.includes("--no-build")) {
    // pnpm build 와 같은 준비(타입 검사만 뺌). 화면을 고친 직후에도 최신 빌드를 확인
    for (const args of [["scripts/build-tokens.mjs"], ["scripts/changes.mjs"], ["scripts/ds-lint.mjs", "--out", "src/lint.result.json", "--soft"], ["scripts/tone.mjs", "--out", "src/tone.result.json", "--soft"], ["node_modules/vite/bin/vite.js", "build"]]) {
      run(process.execPath, args);
    }
  }
  if (!existsSync(join(root, "dist/index.html"))) fail("dist 가 없음. pnpm build 를 먼저 실행", "dist is missing. Run pnpm build first");
  server = spawn(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
  base = `http://127.0.0.1:${PORT}`;
  if (!(await waitForServer(base))) {
    server.kill();
    fail(`미리보기 서버가 ${PORT} 포트에서 열리지 않음(이미 쓰는 중일 수 있음)`, `preview server did not start on port ${PORT} (the port may be in use)`);
  }
}

const results = [];
let browser;
try {
  browser = await launchChrome();
  mkdirSync(join(root, "shots"), { recursive: true });
  for (const id of targets) {
    const entry = { id };
    for (const [frame, width, height] of FRAMES) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      const file = `shots/${id}-${frame}.png`;
      try {
        await page.goto(`${base}/#/frame/${id}`, { waitUntil: "load", timeout: 30000 });
        await page.waitForSelector("[data-frame-ready]", { timeout: 10000 });
        await page.evaluate(() => document.fonts?.ready);
        await page.waitForTimeout(250);
        const r = await page.evaluate(inspect);
        if (r.innerWidth !== width) r.overflow.unshift(`viewport ${r.innerWidth} (expected ${width})`);
        await page.screenshot({ path: join(root, file), fullPage: true });
        entry[frame] = { file, ...r };
      } catch (e) {
        entry[frame] = { file, innerWidth: 0, overflow: [`render failed: ${e.message.split("\n")[0]}`], small: [], contrast: [] };
      }
      await ctx.close();
    }
    results.push(entry);
  }
} finally {
  await browser?.close();
  server?.kill();
}

let total = 0;
console.log(`shots: ${results.length} screens x ${FRAMES.length} frames (${theme}) -> shots/\n`);
for (const e of results) {
  for (const [frame] of FRAMES) {
    const r = e[frame];
    const n = r.overflow.length + r.small.length + r.contrast.length;
    total += n;
    console.log(`${e.id.padEnd(14)}${frame.padEnd(7)}${n ? `overflow ${r.overflow.length}, touch<44 ${r.small.length}, contrast<4.5 ${r.contrast.length}` : "ok"}`);
    for (const [kind, list] of [["overflow", r.overflow], ["touch<44", r.small], ["contrast<4.5", r.contrast]]) for (const x of list) console.log(`    ${kind}: ${x}`);
  }
}
writeFileSync(join(root, "shots/report.json"), JSON.stringify({ at: new Date().toISOString(), base, theme, total, screens: results }, null, 2) + "\n");
console.log(`\nshots: ${total ? `${total} issue(s)` : "0 issues"} (shots/report.json)`);
process.exit(total ? 1 : 0);

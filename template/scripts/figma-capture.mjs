// 컴포넌트 「전체 보기」를 Figma 파일로 캡처한다. 창을 띄우지 않고 헤드리스 Chrome 으로 보냄.
//   1) Figma MCP 의 generate_figma_design 을 fileKey 로 불러 captureId 를 받음
//   2) pnpm figma capture <captureId> [--theme light|dark] [--url <주소>] [--no-build]
//   3) 같은 도구에 captureId 를 넘겨 completed 를 확인
// 기본은 빌드한 뒤 vite preview 를 포트 4361 에 띄워 쓰고 끝나면 끔. --url 이면 그 주소(dev 서버 등)를 씀.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fail, launchChrome, say } from "./browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 4361;
const CAPTURE_JS = "https://mcp.figma.com/mcp/html-to-design/capture.js";
const TARGET = 'section[aria-labelledby="cp-all"]'; // 컴포넌트 페이지의 전체 보기(12종 견본)

const argv = process.argv.slice(2);
const opt = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null);
const id = argv.find((a, i) => !a.startsWith("--") && !["--url", "--theme"].includes(argv[i - 1]));
if (!id || !/^[\w-]{8,}$/.test(id)) {
  fail(
    "사용: pnpm figma capture <captureId> [--theme light|dark] [--url <주소>] [--no-build]\ncaptureId 는 Figma MCP 의 generate_figma_design 을 fileKey 로 불러 받음",
    "usage: pnpm figma capture <captureId> [--theme light|dark] [--url <address>] [--no-build]\nGet the captureId by calling generate_figma_design in the Figma MCP with your fileKey",
  );
}
const theme = opt("--theme") === "light" ? "light" : "dark";

const run = (args) => {
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
  if (r.status !== 0) fail(`실패: ${args.join(" ")}\n${r.stdout}${r.stderr}`, `failed: ${args.join(" ")}\n${r.stdout}${r.stderr}`);
};
const waitForServer = async (url) => {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

let server = null;
let base = opt("--url");
if (!base) {
  if (!argv.includes("--no-build")) {
    for (const args of [["scripts/build-tokens.mjs"], ["scripts/changes.mjs"], ["scripts/ds-lint.mjs", "--out", "src/lint.result.json", "--soft"], ["scripts/tone.mjs", "--out", "src/tone.result.json", "--soft"], ["node_modules/vite/bin/vite.js", "build"]]) {
      if (existsSync(join(root, args[0]))) run(args);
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

let browser;
let code = 0;
try {
  browser = await launchChrome();
  // 세로를 넉넉히 잡아 패널 안 스크롤 없이 12종이 모두 보이게 함
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 2400 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const page = await ctx.newPage();
  await page.goto(`${base.replace(/\/$/, "")}/#/components`, { waitUntil: "networkidle" });
  await page.waitForSelector(TARGET, { timeout: 10000 });
  // 캡처 영역에 패널 바탕과 여백을 줘서 Figma 에서 투명하지 않게
  const tiles = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const css = getComputedStyle(document.documentElement);
    el.style.backgroundColor = css.getPropertyValue("--surface-canvas").trim();
    el.style.padding = css.getPropertyValue("--space-5").trim();
    return el.querySelectorAll(":scope > ul > li").length;
  }, TARGET);
  const script = await ctx.request.get(CAPTURE_JS);
  if (!script.ok()) throw new Error(`capture.js ${script.status()}`);
  await page.evaluate((s) => {
    const el = document.createElement("script");
    el.textContent = s;
    document.head.appendChild(el);
  }, await script.text());
  // 보내기를 마쳐도 약속이 끝나지 않을 때가 있어 60초에서 끊음. 결과는 Figma MCP 쪽에서 captureId 로 확인
  const res = await page.evaluate(
    ([id, sel]) =>
      Promise.race([
        window.figma.captureForDesign({ captureId: id, endpoint: `https://mcp.figma.com/mcp/capture/${id}/submit?bindVariables=true`, selector: sel }).then(() => "sent"),
        new Promise((ok) => setTimeout(() => ok("waited 60s"), 60000)),
      ]),
    [id, TARGET],
  );
  say(`figma capture: 컴포넌트 ${tiles}종(${theme}) ${res === "sent" ? "보냄" : "60초 기다림"}. generate_figma_design 에 captureId 를 넘겨 완료 확인`, `figma capture: ${tiles} components (${theme}) ${res === "sent" ? "sent" : "waited 60s"}. Pass the captureId to generate_figma_design to confirm completion`);
} catch (e) {
  console.error(e.message);
  code = 1;
} finally {
  await browser?.close();
  server?.kill();
}
process.exit(code);

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scaffold, slugify } from "../bin/create.mjs";
import { buildTokens, contrast, parseHex } from "../template/scripts/tokens-engine.mjs";

const CLI = fileURLToPath(new URL("../bin/create.mjs", import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "starter-"));
const read = (d, f) => readFileSync(join(d, f), "utf8");

test("slugify", () => {
  assert.equal(slugify("My Design!"), "my-design");
  assert.equal(slugify("한글"), "design");
});

test("ko 생성: 파일과 치환", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#FF5500", lang: "ko" });
  for (const f of ["DESIGN.md", "llms.txt", "AGENTS.md", "CLAUDE.md", "tokens/tokens.json", "scripts/build-tokens.mjs", ".gitignore",
    "src/pages/Tokens.tsx", "src/pages/Components.tsx", "src/pages/Screens.tsx", "src/pages/Rules.tsx", "src/screens/example.tsx"])
    assert.ok(existsSync(join(d, f)), f);
  assert.ok(!existsSync(join(d, "_en")) && !existsSync(join(d, "_gitignore")));
  assert.equal(JSON.parse(read(d, "tokens/tokens.json")).dials.brand, "#ff5500");
  assert.equal(JSON.parse(read(d, "package.json")).name, "acme");
  assert.equal(JSON.parse(read(d, "studio.config.json")).lang, "ko");
  assert.match(read(d, "DESIGN.md"), /Acme/);
  assert.match(read(d, "DESIGN.md"), /^# DESIGN.md\n\nAcme 의/m);
  assert.doesNotMatch(read(d, "DESIGN.md") + read(d, "src/screens/example.tsx"), /__[A-Z]+__/);
  rmSync(d, { recursive: true });
});

test("en 생성: 영어 문서가 덮어씀", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#112233", lang: "en" });
  assert.match(read(d, "DESIGN.md"), /Design rules for Acme/);
  assert.equal(JSON.parse(read(d, "studio.config.json")).lang, "en");
  assert.ok(!existsSync(join(d, "_en")));
  rmSync(d, { recursive: true });
});

test("잘못된 색, 비어 있지 않은 폴더는 거절", () => {
  const d = join(tmp(), "out");
  assert.throws(() => scaffold({ target: d, name: "A", color: "red", lang: "ko" }), /#rrggbb/);
  scaffold({ target: d, name: "A", color: "#000000", lang: "ko" });
  assert.throws(() => scaffold({ target: d, name: "A", color: "#000000", lang: "ko" }), /비어 있지 않음/);
});

test("CLI --yes 플래그", () => {
  const d = join(tmp(), "cli");
  execFileSync("node", [CLI, d, "--yes", "--name", "Cli App", "--color", "#0a84ff", "--lang", "en"], { stdio: "pipe" });
  assert.equal(JSON.parse(read(d, "package.json")).name, "cli-app");
});

test("템플릿에 금지 문자열 없음", () => {
  const dirs = ["../template", "../bin"].map((p) => fileURLToPath(new URL(p, import.meta.url)));
  const r = spawnSync("grep", ["-rIlE", "\u2014|ui\\.dev|/Users/|watiya|jiyu|starzip", ...dirs], { encoding: "utf8" });
  assert.equal(r.stdout, "");
});

test("토큰 엔진: 보조 색 대비(밝게, 어둡게), 생략하면 브랜드와 같은 값", () => {
  for (const secondary of ["#4b5bf0", undefined, "#ffdc4a", "#12a871"]) {
    for (const neutral of ["cool", "neutral", "warm"]) {
      const { css, contrasts, index } = buildTokens({ brand: "#ffdc4a", secondary, neutral, radius: 8, scale: 100, density: "regular" });
      for (const [k, v] of Object.entries(contrasts)) assert.ok(v >= 4.5, `${secondary} ${neutral} ${k} ${v.toFixed(2)}`);
      for (const n of ["default", "soft", "text", "on"]) assert.match(css, new RegExp(`--secondary-${n}: #[0-9a-f]{6};`));
      assert.equal(index.length, 75);
    }
  }
  const a = buildTokens({ brand: "#4f46e5", neutral: "warm", radius: 8, scale: 100, density: "regular" }).index;
  const b = buildTokens({ brand: "#4f46e5", secondary: "#4f46e5", neutral: "warm", radius: 8, scale: 100, density: "regular" }).index;
  const pick = (i, p) => i.filter((x) => x.name.startsWith(p)).map((x) => [x.light, x.dark]);
  assert.deepEqual(pick(a, "secondary-"), pick(b, "secondary-"));
});

test("생성: --secondary 는 tokens.json 에, 생략하면 브랜드 색과 같음, 두 색 설명이 문서에", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#FFDC4A", secondary: "#4B5BF0", lang: "ko" });
  const dials = JSON.parse(read(d, "tokens/tokens.json")).dials;
  assert.equal(dials.secondary, "#4b5bf0");
  assert.match(read(d, "DESIGN.md"), /보조 색: `#4b5bf0`/);
  assert.match(read(d, "llms.txt"), /--secondary-\*/);
  assert.match(read(d, "src/copy.ts"), /보조 색\(secondary\)/);
  const e = join(tmp(), "out");
  scaffold({ target: e, name: "Acme", color: "#FFDC4A", lang: "en" });
  assert.equal(JSON.parse(read(e, "tokens/tokens.json")).dials.secondary, "#ffdc4a");
  assert.match(read(e, "DESIGN.md"), /secondary color: `#ffdc4a`/);
  assert.throws(() => scaffold({ target: join(tmp(), "x"), name: "A", color: "#ffffff", secondary: "red", lang: "ko" }), /보조 색/);
  const cli = join(tmp(), "cli");
  execFileSync("node", [CLI, cli, "--yes", "--color", "#ffdc4a", "--secondary", "#4b5bf0"]);
  assert.equal(JSON.parse(read(cli, "tokens/tokens.json")).dials.secondary, "#4b5bf0");
  for (const x of [d, e, cli]) rmSync(x, { recursive: true });
});

test("토큰 엔진: 대비와 형식", () => {
  for (const brand of ["#4f46e5", "#ffe14d", "#ff5500", "#222222"]) {
    for (const neutral of ["cool", "neutral", "warm"]) {
      const { css, contrasts } = buildTokens({ brand, neutral, radius: 8, scale: 100, density: "regular" });
      for (const [k, v] of Object.entries(contrasts)) assert.ok(v >= 4.5, `${brand} ${neutral} ${k} ${v.toFixed(2)}`);
      assert.match(css, /--accent-default: #[0-9a-f]{6};/);
      assert.match(css, /\[data-theme="dark"\]/);
    }
  }
  assert.ok(contrast(parseHex("#000000"), parseHex("#ffffff")) > 20);
});

test("컴포넌트 12종 존재와 ds-lint 0", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  for (const n of ["Button", "Input", "Select", "Switch", "Chip", "Card", "ListRow", "Tabs", "Dialog", "Toast", "EmptyState", "Table"])
    assert.ok(existsSync(join(d, "src/components", `${n}.tsx`)), n);
  const r = spawnSync("node", ["scripts/ds-lint.mjs"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /ds-lint: 0/);
  rmSync(d, { recursive: true });
});

test("ds-lint 는 토큰 밖 값을 잡음", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  writeFileSync(join(d, "src/bad.css"), ".x { color: #fff; padding: 13px; }\n");
  const r = spawnSync("node", ["scripts/ds-lint.mjs"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /hex-color/);
  assert.match(r.stdout, /px/);
  rmSync(d, { recursive: true });
});

test("M3 기반: 새 파일, --repo 치환, 기본 repo 비어 있음", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko", repo: "acme/design" });
  for (const f of ["src/pages/Flows.tsx", "src/pages/Changes.tsx", "src/pages/Review.tsx", "src/reviews.ts", "src/changes.ts", "scripts/changes.mjs", "scripts/reviews-plugin.mjs", "reviews/.gitkeep"])
    assert.ok(existsSync(join(d, f)), f);
  const cfg = JSON.parse(read(d, "studio.config.json"));
  assert.equal(cfg.repo, "acme/design");
  assert.equal(cfg.branch, "main");
  assert.match(read(d, ".gitignore"), /changes\.result\.json/);
  const d2 = join(tmp(), "out");
  scaffold({ target: d2, name: "Acme", color: "#12a871", lang: "ko" });
  assert.equal(JSON.parse(read(d2, "studio.config.json")).repo, "");
  assert.throws(() => scaffold({ target: join(tmp(), "o"), name: "A", color: "#000000", lang: "ko", repo: "../x" }), /owner\/name/);
  const r = spawnSync("node", [CLI, join(tmp(), "cli"), "--yes", "--repo", "a/b"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  rmSync(d, { recursive: true });
  rmSync(d2, { recursive: true });
});

test("changes.mjs: git 아님은 빈 목록, 커밋 둘에서 토큰 다이얼 차이", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#112233", lang: "ko" });
  const out = join(d, "src/changes.result.json");
  execFileSync("node", ["scripts/changes.mjs"], { cwd: d });
  assert.deepEqual(JSON.parse(readFileSync(out, "utf8")), { git: false, commits: [] });

  const git = (...a) => execFileSync("git", ["-c", "user.name=T", "-c", "user.email=t@example.com", ...a], { cwd: d, stdio: "pipe" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "first");
  const tk = JSON.parse(read(d, "tokens/tokens.json"));
  tk.dials.brand = "#ff0000";
  writeFileSync(join(d, "tokens/tokens.json"), JSON.stringify(tk, null, 2));
  writeFileSync(join(d, "src/screens/list.tsx"), read(d, "src/screens/list.tsx") + "\n// edit\n");
  git("add", "-A");
  git("commit", "-q", "-m", "second");
  execFileSync("node", ["scripts/changes.mjs"], { cwd: d });
  const res = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(res.git, true);
  assert.equal(res.commits.length, 2);
  const [latest, first] = res.commits;
  assert.equal(latest.subject, "second");
  assert.deepEqual(latest.tokens, [{ dial: "brand", from: "#112233", to: "#ff0000" }]);
  assert.deepEqual(latest.screens, ["list"]);
  assert.deepEqual(first.tokens, []); // 첫 커밋은 앞 판이 없어 차이를 보이지 않음
  rmSync(d, { recursive: true });
});

test("reviews-plugin: id 검사와 댓글 만들기", async () => {
  const { validId, validStamp, buildReview, stampOf } = await import("../template/scripts/reviews-plugin.mjs");
  for (const ok of ["list", "a-1", "settings"]) assert.ok(validId(ok), ok);
  for (const bad of ["", "../x", "a/b", "A", "a.b", "a b", "a\\b", "..", 1, null]) assert.ok(!validId(bad), String(bad));
  assert.ok(validStamp("2026-12-07T01-02-03-004Z") && !validStamp("../a") && !validStamp("a.json"));
  const base = { screen: "list", frame: "pc", x: 0.25, y: 2, text: " 버튼 ", author: "kim" };
  const r = buildReview(base, new Date("2026-12-07T01:02:03.004Z"));
  assert.deepEqual(r, { screen: "list", frame: "pc", x: 0.25, y: 1, text: "버튼", author: "kim", at: "2026-12-07T01:02:03.004Z", resolved: false });
  assert.equal(stampOf(r.at), "2026-12-07T01-02-03-004Z");
  assert.equal(buildReview({ ...base, screen: "../x" }), null);
  assert.equal(buildReview({ ...base, frame: "tv" }), null);
  assert.equal(buildReview({ ...base, text: "  " }), null);
  assert.equal(buildReview({ ...base, x: "1" }), null);
});

test("figma-engine: 다이얼 -> spec -> 값 -> 다이얼 왕복", async () => {
  const { toFigmaSpec, flattenSpec, dialsFromFigma } = await import("../template/scripts/figma-engine.mjs");
  const base = { brand: "#000000", neutral: "cool", radius: 10, scale: 100, density: "regular" };
  for (const brand of ["#4f46e5", "#ffe14d", "#ff5500", "#222222"])
    for (const neutral of ["cool", "neutral", "warm"])
      for (const radius of [0, 6, 13, 24])
        for (const scale of [80, 93, 107, 130])
          for (const density of ["compact", "regular", "airy"]) {
            const d = { brand, neutral, radius, scale, density };
            assert.deepEqual(dialsFromFigma(flattenSpec(toFigmaSpec(d, "D")), base), d, JSON.stringify(d));
          }
  const s = toFigmaSpec(base, "Demo");
  assert.deepEqual(s.collections.map((c) => c.name), ["Demo 원시", "Demo 밝게", "Demo 어둡게"]);
  assert.deepEqual(toFigmaSpec(base, "Demo", "en").collections.map((c) => c.name), ["Demo Primitives", "Demo Light", "Demo Dark"]);
  assert.ok(s.collections[1].variables.every((v) => v.css.startsWith("--") && v.scopes.length));
  assert.ok(s.collections[1].variables.some((v) => v.alias));
});

test("figma-engine: 값 하나만 고치면 그 다이얼만 바뀜", async () => {
  const { toFigmaSpec, flattenSpec, dialsFromFigma, parseFigmaResult } = await import("../template/scripts/figma-engine.mjs");
  const base = { brand: "#4f46e5", neutral: "warm", radius: 10, scale: 100, density: "regular" };
  const vals = flattenSpec(toFigmaSpec(base, "D"));
  assert.deepEqual(dialsFromFigma({ ...vals, "size/radius/2": 16, "size/radius/4": 32, "size/radius/1": 8, "size/radius/3": 24, "size/radius/panel": 22 }, base), { ...base, radius: 16 });
  // 실제 Figma 왕복(12-07)에서 디자이너처럼 한 단계만 고친 경우
  assert.deepEqual(dialsFromFigma({ ...vals, "size/radius/2": 14 }, base), { ...base, radius: 14 });
  assert.deepEqual(dialsFromFigma({ ...vals, "size/text/md": 18 }, base).scale > 100, true);
  assert.deepEqual(dialsFromFigma({ ...vals, "size/control-h": 52 }, base).density !== "regular", true);
  assert.deepEqual(dialsFromFigma({ ...vals, "color/accent/500": "#ff0000" }, base), { ...base, brand: "#ff0000" });
  assert.deepEqual(dialsFromFigma({ ...vals, "accent/default": "#0a5c2e" }, base), { ...base, brand: "#0a5c2e" }); // 시맨틱 색만 고쳐도 brand
  assert.deepEqual(dialsFromFigma({ ...vals, "color/accent/300": "#ff0000", "accent/soft": "#ffffff" }, base), base); // 파생 값은 무시
  assert.deepEqual(dialsFromFigma({}, base), base);
  assert.deepEqual(parseFigmaResult(JSON.stringify({ result: vals })), vals);
  assert.throws(() => parseFigmaResult("{\"a\":1}"), /pull/);
});

test("figma-engine: 보조 색 변수 포함, 왕복", async () => {
  const { toFigmaSpec, flattenSpec, dialsFromFigma } = await import("../template/scripts/figma-engine.mjs");
  const base = { brand: "#ffdc4a", secondary: "#4b5bf0", neutral: "warm", radius: 10, scale: 100, density: "regular" };
  const spec = toFigmaSpec(base, "D");
  const vals = flattenSpec(spec);
  for (const k of ["secondary/default", "secondary/soft", "secondary/text", "secondary/on", "dark/secondary/default", "dark/secondary/on"]) assert.ok(vals[k], k);
  assert.deepEqual(dialsFromFigma(vals, base), base);
  assert.deepEqual(dialsFromFigma({ ...vals, "secondary/default": "#0a5c2e" }, base), { ...base, secondary: "#0a5c2e" });
  assert.deepEqual(dialsFromFigma({ ...vals, "dark/secondary/default": "#7be0a0" }, base), { ...base, secondary: "#7be0a0" });
  assert.deepEqual(dialsFromFigma({ ...vals, "color/accent/500": "#ff0000" }, base), { ...base, brand: "#ff0000" });
  // 보조 색은 램프가 없어 시맨틱 색으로 되돌림. 읽기 기준을 못 넘는 색(연한 초록 등)은 어둡게 밀린 값으로 돌아옴
  for (const secondary of ["#4b5bf0", "#0a5c2e", "#7a1fa2"]) {
    const d = { ...base, secondary };
    assert.deepEqual(dialsFromFigma(flattenSpec(toFigmaSpec(d, "D")), { ...base, secondary: "#000000" }), d);
  }
});

test("measure: 보조 색은 브랜드와 색상각 30도 이상 다른 두 번째 유채색, 없으면 브랜드", () => {
  const two = fake({ controls: [
    { kind: "button", w: 120, h: 52, radius: 12, bg: "rgb(255, 220, 74)", fg: "rgb(0,0,0)" },
    { kind: "button", w: 100, h: 44, radius: 12, bg: "rgb(255, 210, 60)", fg: "rgb(0,0,0)" },
    { kind: "button", w: 80, h: 44, radius: 12, bg: "rgb(75, 91, 240)", fg: "rgb(255,255,255)" },
  ] });
  const cur = { brand: "#000000", neutral: "cool", radius: 8, scale: 100, density: "regular" };
  const r = M.estimateDials(two, cur);
  assert.equal(r.dials.brand, "#ffdc4a");
  assert.equal(r.dials.secondary, "#4b5bf0");
  assert.equal(M.estimateSecondary(fake(), "#4f46e5").value, "#4f46e5");
  assert.ok(r.rows.find((x) => x.dial === "secondary").reason);
});

test("figma 스크립트는 async 함수 본문으로 문법이 맞음", async () => {
  const { toFigmaSpec, figmaPushScript, figmaPullScript } = await import("../template/scripts/figma-engine.mjs");
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const spec = toFigmaSpec({ brand: "#4f46e5", neutral: "warm", radius: 10, scale: 100, density: "regular" }, "Demo \"q\"");
  for (const src of [figmaPushScript(spec), figmaPullScript("Demo \"q\"")]) assert.doesNotThrow(() => new AsyncFunction("figma", src));
  assert.match(figmaPushScript(spec), /createVariableCollection/);
});

test("figma CLI: push, pull, read(--write)", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#4f46e5", lang: "ko" });
  const run = (...a) => execFileSync("node", ["scripts/figma.mjs", ...a], { cwd: d, encoding: "utf8" });
  assert.match(run("push"), /컬렉션 3개/);
  for (const f of ["figma/push.js", "figma/spec.json"]) assert.ok(existsSync(join(d, f)), f);
  run("pull");
  assert.match(read(d, "figma/pull.js"), /Acme/);
  const vals = Object.fromEntries(Object.entries(JSON.parse(read(d, "figma/spec.json")).collections.flatMap((c) => c.variables.map((v) => [(c.kind === "dark" ? "dark/" : "") + v.name, v.value]))));
  vals["size/radius/2"] = 16;
  vals["size/radius/1"] = 8;
  vals["size/radius/3"] = 24;
  vals["size/radius/4"] = 32;
  vals["size/radius/panel"] = 22;
  writeFileSync(join(d, "figma/received.json"), JSON.stringify(vals));
  assert.match(run("read", "figma/received.json"), /radius: 10 -> 16/);
  assert.equal(JSON.parse(read(d, "tokens/tokens.json")).dials.radius, 10);
  run("read", "figma/received.json", "--write");
  assert.equal(JSON.parse(read(d, "tokens/tokens.json")).dials.radius, 16);
  assert.match(read(d, ".gitignore"), /^figma\/$/m);
  assert.equal(JSON.parse(read(d, "package.json")).scripts.figma, "node scripts/figma.mjs");
  const bad = spawnSync("node", ["scripts/figma.mjs", "read", "package.json"], { cwd: d, encoding: "utf8" });
  assert.equal(bad.status, 1);
  rmSync(d, { recursive: true });
});

// ---- M4 연결 ----
const M = await import("../template/scripts/measure-dials.mjs");
const fake = (over = {}) => ({
  controls: [
    { kind: "button", w: 120, h: 52, radius: 12, bg: "rgb(79, 70, 229)", fg: "rgb(255, 255, 255)" },
    { kind: "input", w: 240, h: 52, radius: 12, bg: null, fg: "rgb(20, 20, 20)" },
  ],
  cards: [{ w: 300, h: 200, radius: 12 }],
  links: [{ color: "rgb(79, 70, 229)", len: 40 }],
  bg: { "rgb(250, 248, 244)": 100000 },
  bodySize: { 16: 500 },
  ...over,
});

test("measure: 다이얼 추정기(가짜 재기 결과 -> 기대 다이얼)", () => {
  const { dials, rows } = M.estimateDials(fake(), { brand: "#000000", neutral: "cool", radius: 8, scale: 100, density: "regular" });
  assert.deepEqual(dials, { brand: "#4f46e5", secondary: "#4f46e5", neutral: "warm", radius: 12, scale: 100, density: "airy" });
  assert.equal(rows.length, 6);
  assert.ok(rows.every((r) => r.reason));
  assert.equal(M.estimateNeutral(fake({ bg: { "rgb(244, 246, 250)": 1 } })).value, "cool");
  assert.equal(M.estimateNeutral(fake({ bg: { "rgb(240, 240, 240)": 1 } })).value, "neutral");
  assert.equal(M.estimateRadius(fake({ controls: [{ h: 40, radius: 999 }], cards: [] })).value, 24);
  assert.equal(M.estimateRadius(fake({ controls: [{ h: 40, radius: 0 }], cards: [{ radius: 0 }] })).value, 0);
  assert.equal(M.estimateScale(fake({ bodySize: { 14: 10 } })).value, 88);
  assert.equal(M.estimateScale(fake({ bodySize: { 30: 10 } })).value, 130);
  assert.equal(M.estimateDensity(fake({ controls: [{ h: 32 }] })).value, "regular"); // 44px 규칙 때문에 compact 는 제안하지 않음
  assert.equal(M.estimateDensity(fake({ controls: [{ h: 44 }] })).value, "regular");
});

test("measure: 채도 있는 색이 없으면 기존 값 유지, 링크 색은 버튼이 없을 때 후보", () => {
  const cur = { brand: "#123456", neutral: "neutral", radius: 8, scale: 100, density: "regular" };
  const none = M.estimateDials({ controls: [], cards: [], links: [], bg: {}, bodySize: {} }, cur);
  assert.deepEqual(none.dials, { ...cur, secondary: cur.brand });
  assert.equal(M.estimateBrand(fake({ controls: [{ h: 40, radius: 4, bg: "rgb(240,240,240)" }] })).value, "#4f46e5");
});

test("ko 생성: 스킬 여섯이 .claude, .agents 에 복사됨, 도구 파일, reference 비어 있음", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  const names = ["copy-measured-values", "headless-check", "look-first", "one-screen-one-agent", "samples-first", "screen-copy-ko"];
  for (const n of names) for (const root of [".claude", ".agents"]) assert.ok(existsSync(join(d, root, "skills", n, "SKILL.md")), `${root}/${n}`);
  for (const f of ["scripts/measure.mjs", "scripts/measure-dials.mjs", "scripts/tone.mjs", "scripts/tone/tone.cjs", "scripts/tone/rules.cjs", "scripts/shots.mjs", "scripts/browser.mjs", "src/request.ts"])
    assert.ok(existsSync(join(d, f)), f);
  assert.equal(JSON.parse(read(d, "studio.config.json")).reference, "");
  assert.match(read(d, "AGENTS.md"), /pnpm tone/);
  assert.match(read(d, ".gitignore"), /tone\.result\.json/);
  assert.match(read(d, ".gitignore"), /shots\//);
  rmSync(d, { recursive: true });
});

test("Tone: 템플릿 ko 기본 문구는 0건, 나쁜 문구는 잡음", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  const r = spawnSync("node", ["scripts/tone.mjs", "--out", "src/tone.result.json"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const res = JSON.parse(read(d, "src/tone.result.json"));
  assert.equal(res.na, false);
  assert.equal(res.items.length, 0, JSON.stringify(res.items.slice(0, 3)));
  assert.ok(res.checked > 50);
  const copy = read(d, "src/copy.ts");
  writeFileSync(join(d, "src/copy.ts"), copy.replace(/(const ko = \{)/, '$1\n  // x\n'));
  writeFileSync(join(d, "src/screens/bad.tsx"), 'export const meta = { id: "bad", name: "bad", next: [] };\nexport default function Bad() { return <button>저장하세요</button>; }\n');
  const r2 = spawnSync("node", ["scripts/tone.mjs", "--out", "src/tone.result.json"], { cwd: d, encoding: "utf8" });
  assert.notEqual(r2.status, 0);
  assert.ok(JSON.parse(read(d, "src/tone.result.json")).items.length > 0);
  const soft = spawnSync("node", ["scripts/tone.mjs", "--out", "src/tone.result.json", "--soft"], { cwd: d, encoding: "utf8" });
  assert.equal(soft.status, 0);
  rmSync(d, { recursive: true });
});

test("en 생성: screen-copy-ko 와 tone 규칙이 없고 tone 은 꺼짐", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#112233", lang: "en" });
  for (const root of [".claude", ".agents"]) {
    assert.ok(!existsSync(join(d, root, "skills", "screen-copy-ko")), root);
    assert.ok(existsSync(join(d, root, "skills", "headless-check", "SKILL.md")), root);
  }
  assert.ok(!existsSync(join(d, "scripts/tone")));
  const r = spawnSync("node", ["scripts/tone.mjs", "--out", "src/tone.result.json"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /not applicable/);
  assert.equal(JSON.parse(read(d, "src/tone.result.json")).na, true);
  assert.match(read(d, "src/copy.ts"), /pnpm lint and pnpm shots/);
  rmSync(d, { recursive: true });
});

test("요청문: 열린 리뷰 댓글, 앞뒤 화면, 확인 줄을 한 곳에서 만듦", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  const req = read(d, "src/request.ts");
  assert.match(req, /reviewsOf\(id\)\.filter\(\(c\) => !c\.resolved\)/);
  assert.match(req, /edges\.filter/);
  assert.match(read(d, "src/copy.ts"), /pnpm lint, pnpm tone, pnpm shots \$\{id\} 통과/);
  for (const f of ["src/pages/Home.tsx", "src/pages/Screens.tsx"]) {
    assert.match(read(d, f), /buildRequest\(id, ask\)/);
    assert.doesNotMatch(read(d, f), /home\.template/);
  }
  rmSync(d, { recursive: true });
});

test("--from: reference 기록, 끝에 measure 안내, 잘못된 주소는 거절", () => {
  const d = join(tmp(), "out");
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko", from: "https://example.com/a?b=1" });
  assert.equal(JSON.parse(read(d, "studio.config.json")).reference, "https://example.com/a?b=1");
  assert.throws(() => scaffold({ target: join(tmp(), "o"), name: "A", color: "#000000", lang: "ko", from: "javascript:alert(1)" }), /--from/);
  assert.throws(() => scaffold({ target: join(tmp(), "o"), name: "A", color: "#000000", lang: "ko", from: 'https://a.com/"x' }), /--from/);
  const r = spawnSync("node", [CLI, join(tmp(), "cli"), "--yes", "--from", "https://example.com"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /pnpm measure https:\/\/example\.com --write/);
  rmSync(d, { recursive: true });
});

test("measure: 근거 문구는 앱 언어를 따름", async () => {
  const M = await import("../template/scripts/measure-dials.mjs");
  const m = { controls: [{ bg: "rgb(80,60,250)", w: 100, h: 44, radius: 8 }], cards: [], links: [], bg: { "rgb(250,250,252)": 100 }, bodySize: { 16: 10 } };
  const cur = { brand: "#000000", neutral: "warm", radius: 10, scale: 100, density: "regular" };
  const ko = M.estimateDials(m, cur, "ko").rows.map((r) => r.reason).join(" ");
  const en = M.estimateDials(m, cur, "en").rows.map((r) => r.reason).join(" ");
  assert.match(ko, /[가-힣]/);
  assert.doesNotMatch(en, /[가-힣]/);
});

test("tone: 버튼과 안내는 글자 수가 아니라 쓰인 자리로 가름", () => {
  const d = tmp();
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  writeFileSync(join(d, "src/screens/probe.tsx"), [
    'import { Button } from "../components";',
    'import { t } from "../copy";',
    'export const meta = { id: "probe", name: "probe", next: [] as string[] };',
    "export default function Probe() {",
    "  const c = t.screens.samples.settings;",
    "  return (",
    "    <div>",
    "      <p>저장하세요</p>",
    "      <Button>지금 바로 내용을 저장합니다</Button>",
    "      <Button>{c.probeAction}</Button>",
    "      <p>{c.probeLead}</p>",
    "    </div>",
    "  );",
    "}",
  ].join("\n"));
  const copyPath = join(d, "src/copy.ts");
  const copy = readFileSync(copyPath, "utf8");
  const at = copy.indexOf("samples: {") + "samples: {".length;
  writeFileSync(copyPath, copy.slice(0, at) + ' probeLead: "저장하세요", probeAction: "변경한 내용을 서버로 보내기를 해 주세요",' + copy.slice(at));
  const r = spawnSync("node", ["scripts/tone.mjs"], { cwd: d, encoding: "utf8" });
  const hits = r.stdout.split("\n").filter((l) => /button-noun/.test(l));
  assert.equal(hits.length, 2, r.stdout);
  assert.ok(hits.some((l) => /probe\.tsx:9/.test(l))); // 버튼 안 긴 문장(예전에는 글자 수로 안내로 봄)
  assert.ok(hits.some((l) => /보내기를 해 주세요/.test(l))); // <Button> 에 쓰인 copy 키
  assert.ok(!hits.some((l) => /probe\.tsx:8/.test(l))); // <p> 안 짧은 문장(예전에는 버튼으로 봄)
  rmSync(d, { recursive: true });
});

test("figma capture: captureId 없이 부르면 사용법 안내", () => {
  const d = tmp();
  scaffold({ target: d, name: "Acme", color: "#12a871", lang: "ko" });
  const r = spawnSync("node", ["scripts/figma.mjs", "capture"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /generate_figma_design/);
  assert.ok(existsSync(join(d, "scripts/figma-capture.mjs")));
  rmSync(d, { recursive: true });
});

test("링크로 불러도 실행(npx 처럼)", () => {
  const base = tmp();
  const link = join(base, "create-wedge");
  symlinkSync(CLI, link);
  const r = spawnSync(process.execPath, [link, join(base, "app"), "--yes"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(base, "app", "DESIGN.md")));
});

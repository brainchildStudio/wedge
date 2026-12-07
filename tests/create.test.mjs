import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

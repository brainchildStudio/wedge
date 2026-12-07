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

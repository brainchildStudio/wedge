// 한국어 화면 문구 검사(lang ko 일 때만). src/copy.ts 의 ko 쪽 문자열과 src/screens/*.tsx 안 한글 문자열을 scripts/tone/rules.cjs 로 본다.
// --out <파일>: 결과를 json 으로 남김(규칙 화면이 읽음). --soft: 걸려도 종료 코드 0(dev, build 앞 생성용)
// 줄 끝에 tone-ignore 를 적으면 그 줄은 건너뜀(이유를 같이 적을 것).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(root, "studio.config.json"), "utf8"));
const argv = process.argv.slice(2);
const flag = (k) => argv.indexOf(k);
const outPath = flag("--out") >= 0 ? resolve(root, argv[flag("--out") + 1]) : null;
const soft = flag("--soft") >= 0;
const save = (r) => {
  if (!outPath) return;
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(r, null, 2) + "\n");
};

// 한글 문자열만 줄 번호와 함께 뽑는다. 주석은 줄 번호를 지키며 비움
const HANGUL = /[가-힣]/;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/.*$/gm, "$1");
const extractStrings = (src, jsx) => {
  const clean = stripComments(src);
  const out = [];
  const lineAt = (i) => clean.slice(0, i).split("\n").length;
  const add = (text, index) => {
    const t = text.replace(/\$\{[^}]*\}/g, "").replace(/\\n/g, "\n").replace(/\\(["'`\\])/g, "$1").trim();
    if (HANGUL.test(t)) out.push({ text: t, line: lineAt(index) });
  };
  for (const m of clean.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) add(m[1] ?? m[2] ?? m[3], m.index);
  if (jsx) for (const m of clean.matchAll(/>([^<>{}]*[가-힣][^<>{}]*)</g)) add(m[1], m.index);
  return out;
};

// 짧은 것은 버튼·라벨, 나머지는 설명 문장. 실패·오류 말이 있으면 오류 문구로도 봄
const kindsOf = (text) => {
  const kinds = [text.length <= 10 && !/[.!?]/.test(text) ? "button" : "info"];
  if (/실패|오류|에러|못 /.test(text)) kinds.push("error");
  return kinds;
};

const sources = () => {
  const copy = readFileSync(join(root, "src/copy.ts"), "utf8");
  const cut = copy.indexOf("const en");
  const list = [{ file: "src/copy.ts", src: cut > 0 ? copy.slice(0, cut) : copy, jsx: false }];
  const dir = join(root, "src/screens");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) list.push({ file: `src/screens/${f}`, src: readFileSync(join(dir, f), "utf8"), jsx: true });
  return list;
};

if (config.lang !== "ko") {
  save({ na: true, total: 0, checked: 0, byRule: {}, ruleIds: [], items: [] });
  console.log("tone: not applicable (lang is not ko)");
  process.exit(0);
}

const require = createRequire(import.meta.url);
const T = require("./tone/tone.cjs");
const R = require("./tone/rules.cjs");
const whyOf = Object.fromEntries(R.RULES.map((r) => [r.id, r.why?.ko ?? ""]));

const found = [];
let checked = 0;
for (const { file, src, jsx } of sources()) {
  const raw = src.split("\n");
  for (const s of extractStrings(src, jsx)) {
    if (/tone-ignore/.test(raw[s.line - 1] ?? "")) continue;
    checked++;
    const seen = new Set();
    for (const kind of kindsOf(s.text)) {
      for (const L of T.analyze(s.text, kind).lines) {
        for (const h of L.hits) {
          const key = `${h.rule}:${L.i}:${h.s}`;
          if (seen.has(key)) continue;
          seen.add(key);
          found.push({ file, line: s.line, rule: h.rule, sev: h.sev, text: s.text.slice(0, 100), hit: L.text.slice(h.s, h.e), why: whyOf[h.rule] });
        }
      }
    }
  }
}

const byRule = {};
for (const f of found) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
save({ na: false, total: found.length, checked, byRule, ruleIds: R.RULES.map((r) => r.id), items: found.slice(0, 50) });
for (const f of found) console.log(`${f.file}:${f.line}  ${f.rule}  ${f.hit}\n    ${f.text}`);
console.log(`tone: ${found.length} (${checked} strings)`);
process.exit(found.length && !soft ? 1 : 0);

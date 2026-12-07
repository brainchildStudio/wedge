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
    if (HANGUL.test(t)) out.push({ text: t, line: lineAt(index), index });
  };
  for (const m of clean.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) add(m[1] ?? m[2] ?? m[3], m.index);
  if (jsx) for (const m of clean.matchAll(/>([^<>{}]*[가-힣][^<>{}]*)</g)) add(m[1], m.index + 1); // + 1: 여는 태그의 > 뒤부터
  return out;
};

// 버튼·라벨인지 안내 문장인지는 「어디에 쓰였나」로 가름. 글자 수는 근거가 없을 때만.
// 1) 화면·페이지 TSX 에서 <Button>{c.save}</Button>, label={c.nameLabel} 처럼 쓰인 copy 키
// 2) copy.ts 의 키 이름(save, nameLabel 은 버튼·라벨, lead, note, placeholder 는 안내)
// 3) 화면 파일 안 글자는 감싼 태그(<Button>, <label>)나 속성(label=, placeholder=)
const BUTTON_TAGS = /^(Button|Chip|Tab|Tabs|Switch|button|a|label|option|th|Select)$/;
const BUTTON_ATTRS = /^(label|aria-label|title|alt|value)$/;
const INFO_ATTRS = /^(placeholder|description|hint)$/;
const KEY_BUTTON = /^(save|cancel|copy|copied|reset|retry|action|actions|cta|button|btn|label|labels|tab|tabs|nav|chip|chips|title|name|open|close|send|apply|play|done|next|back|more|all|menu|search|theme|light|dark|on|off|push|sound|confirm|delete|remove|add|edit|submit|ok)$|(Label|Button|Btn|Title|Name|Tab|Action|Cta)$/;
const KEY_INFO = /(lead|note|desc|hint|help|body|empty|message|msg|placeholder|Placeholder|tip|soon|why|summary|intro|caption|detail|sub|guide|setup|text)$/i;

const buttonKeys = () => {
  const keys = new Set();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".tsx")) {
        const src = readFileSync(p, "utf8");
        for (const m of src.matchAll(/<(\w+)\b[^<>]*>\s*\{\s*[\w.]*?\.(\w+)\s*\}/g)) if (BUTTON_TAGS.test(m[1])) keys.add(m[2]);
        for (const m of src.matchAll(/\b([\w-]+)=\{\s*[\w.]*?\.(\w+)\s*\}/g)) if (BUTTON_ATTRS.test(m[1])) keys.add(m[2]);
      }
    }
  };
  walk(join(root, "src"));
  return keys;
};

// copy.ts 문자열의 키: 같은 줄의 「키:」, 없으면 위로 올라가 열린 배열 「키: [」
const keyAt = (src, index) => {
  const before = src.slice(0, index);
  const line = before.slice(before.lastIndexOf("\n") + 1);
  const own = line.match(/(\w+)\s*:\s*(?:\[[^\]]*)?(?:\([^)]*\)\s*=>\s*)?$/);
  if (own) return own[1];
  const arr = before.match(/(\w+)\s*:\s*\[[^\]]*$/);
  return arr ? arr[1] : null;
};

// 화면 파일 안 글자: 바로 앞의 속성 이름이나 감싼 태그
const jsxContext = (src, index) => {
  const before = src.slice(Math.max(0, index - 200), index);
  const attr = before.match(/([\w-]+)=\{?\s*$/);
  if (attr) return BUTTON_ATTRS.test(attr[1]) ? "button" : INFO_ATTRS.test(attr[1]) ? "info" : null;
  const tag = [...before.matchAll(/<(\w+)\b[^<>]*>[^<]*$/g)].pop();
  if (tag) return BUTTON_TAGS.test(tag[1]) ? "button" : "info";
  return null;
};

const kindOfKey = (key, used) => {
  if (!key) return null;
  if (used.has(key)) return "button";
  if (KEY_INFO.test(key)) return "info";
  if (KEY_BUTTON.test(key)) return "button";
  return null;
};

const byLength = (text) => (text.length <= 10 && !/[.!?]/.test(text) ? "button" : "info");

const kindsOf = (text, context) => {
  const kinds = [context ?? byLength(text)];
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
const used = buttonKeys();
for (const { file, src, jsx } of sources()) {
  const raw = src.split("\n");
  const clean = stripComments(src);
  for (const s of extractStrings(src, jsx)) {
    if (/tone-ignore/.test(raw[s.line - 1] ?? "")) continue;
    checked++;
    const seen = new Set();
    const context = jsx ? jsxContext(clean, s.index) : kindOfKey(keyAt(clean, s.index), used);
    for (const kind of kindsOf(s.text, context)) {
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

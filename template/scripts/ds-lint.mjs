// src 의 CSS, TS, TSX 에서 토큰 밖 값을 찾는다. 하나라도 있으면 종료 코드 1.
// 줄 끝에 ds-lint-ignore 를 적으면 그 줄은 건너뜀(이유를 같이 적을 것).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["tokens.css", "tokens.index.json", "vite-env.d.ts", "copy.ts"]);

const RULES = [
  { id: "hex-color", msg: "hex 색", re: /(?<![\w&])#[0-9a-fA-F]{3,8}\b/ },
  { id: "color-fn", msg: "색 함수(rgb, hsl 등)", re: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/i },
  { id: "px", msg: "px 값(간격, 글자 크기, 반경, 높이는 토큰으로)", re: /(?<![\w.#-])-?(?:[1-9]\d*|\d*\.\d*[1-9]\d*)(?:\.\d+)?px\b/ },
  { id: "font-family", msg: "글꼴은 var(--font-*) 만", re: /font-family\s*:(?![^;]*(?:var\(|inherit))/i },
  { id: "serif", msg: "세리프(명조) 글꼴 금지", re: /(?<!sans-)\bserif\b|\b(?:Georgia|Times|Batang|Myeongjo)\b/i },
  { id: "em-dash", msg: "긴 줄표 금지", re: /\u2014/ },
  { id: "inline-number", msg: "인라인 스타일의 숫자 값(px)", re: /\b(?:padding|margin|gap|width|height|fontSize|borderRadius|top|left|right|bottom|minHeight|minWidth|maxWidth|maxHeight)\w*\s*:\s*-?[1-9]\d*(?:\.\d+)?\s*[,}]/, tsxOnly: true },
];

function* walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(css|tsx?)$/.test(f) && !SKIP.has(f)) yield p;
  }
}

// 주석은 줄 번호를 지키며 비움
const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/.*$/gm, "$1");

const found = [];
for (const file of walk(join(root, "src"))) {
  const raw = readFileSync(file, "utf8").split("\n");
  const clean = stripComments(raw.join("\n")).split("\n");
  clean.forEach((line, i) => {
    if (/ds-lint-ignore/.test(raw[i])) return;
    for (const r of RULES) {
      if (r.tsxOnly && !file.endsWith("x")) continue;
      if (r.re.test(line)) found.push({ file: relative(root, file), line: i + 1, rule: r.id, msg: r.msg, text: raw[i].trim().slice(0, 100) });
    }
  });
}

for (const f of found) console.log(`${f.file}:${f.line}  ${f.rule}  ${f.msg}\n    ${f.text}`);
console.log(`ds-lint: ${found.length}`);
process.exit(found.length ? 1 : 0);

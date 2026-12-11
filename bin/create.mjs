#!/usr/bin/env node
// create-wedge <폴더> [--yes] [--name 이름] [--color #hex] [--secondary #hex] [--lang ko|en] [--repo owner/name] [--from <참고 주소>]
import { cpSync, existsSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const TEMPLATE = join(fileURLToPath(new URL("..", import.meta.url)), "template");
const HEX = /^#[0-9a-fA-F]{6}$/;
const REPO = /^(?!\.)[A-Za-z0-9_.-]+\/(?!\.)[A-Za-z0-9_.-]+$/;
const FROM = /^https?:\/\/[^\s"\\]+$/;
const TEXT_EXT = /\.(json|md|txt|html|css|ts|tsx|mjs|js)$/;

export function parseArgs(argv) {
  const out = { dir: null, yes: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--yes" || a === "-y") out.yes = true;
    else if (a === "--name" || a === "--color" || a === "--secondary" || a === "--lang" || a === "--repo" || a === "--from") out[a.slice(2)] = argv[++i];
    else if (!a.startsWith("-") && !out.dir) out.dir = a;
    else throw new Error(`알 수 없는 인자: ${a}`);
  }
  return out;
}

export function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "design";
}

function walk(dir, fn) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    statSync(p).isDirectory() ? walk(p, fn) : fn(p);
  }
}

// 템플릿을 복사하고 __NAME__ __SLUG__ __COLOR__ __SECONDARY__ __LANG__ 을 치환한다. 보조 색을 안 주면 브랜드 색과 같음
export function scaffold({ target, name, color, secondary = "", lang, repo = "", from = "" }) {
  if (!HEX.test(color)) throw new Error(`색은 #rrggbb 형식이어야 함: ${color}`);
  if (secondary && !HEX.test(secondary)) throw new Error(`보조 색은 #rrggbb 형식이어야 함: ${secondary}`);
  if (repo && !REPO.test(repo)) throw new Error(`repo 는 owner/name 형식이어야 함: ${repo}`);
  if (from && !FROM.test(from)) throw new Error(`--from 은 http(s) 주소여야 함: ${from}`);
  if (!["ko", "en"].includes(lang)) throw new Error(`언어는 ko 또는 en: ${lang}`);
  if (existsSync(target) && readdirSync(target).length) throw new Error(`폴더가 비어 있지 않음: ${target}`);
  // 작업 도구가 템플릿 안에 남긴 상태 폴더(.omc, node_modules 등)는 복사하지 않음
  const SKIP = new Set([".omc", "node_modules", "dist", ".DS_Store"]);
  cpSync(TEMPLATE, target, { recursive: true, filter: (src) => !SKIP.has(basename(src)) });
  const overlay = join(target, "_en");
  if (lang === "en") {
    cpSync(overlay, target, { recursive: true });
    // 한국어 전용: 화면 문구 스킬과 Tone 규칙(scripts/tone.mjs 는 남아 「해당 없음」만 알림)
    for (const p of [".claude/skills/screen-copy-ko", ".agents/skills/screen-copy-ko", "scripts/tone"]) rmSync(join(target, p), { recursive: true, force: true });
  }
  rmSync(overlay, { recursive: true, force: true });
  renameSync(join(target, "_gitignore"), join(target, ".gitignore"));
  const vars = { __NAME__: name, __SLUG__: slugify(name), __COLOR__: color.toLowerCase(), __SECONDARY__: (secondary || color).toLowerCase(), __LANG__: lang, __REPO__: repo, __REFERENCE__: from };
  walk(target, (p) => {
    if (!TEXT_EXT.test(p)) return;
    let s = readFileSync(p, "utf8");
    for (const [k, v] of Object.entries(vars)) s = s.split(k).join(v);
    writeFileSync(p, s);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.dir) {
    console.error("사용법: create-wedge <폴더> [--yes] [--name 이름] [--color #hex] [--secondary #hex] [--lang ko|en] [--repo owner/name] [--from <참고 주소>]");
    process.exit(1);
  }
  const target = resolve(args.dir);
  let name = args.name ?? basename(target);
  let color = args.color ?? "#4f46e5";
  let lang = args.lang ?? "ko";
  const ask = !args.yes && process.stdin.isTTY;
  if (ask) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    // 틀린 값은 그 자리에서 다시 묻는다. 빈 입력(엔터)은 괄호 안 기본값
    const prompt = async (label, def, ok, hint) => {
      for (;;) {
        const v = (await rl.question(`${label} (${def}): `)).trim() || def;
        if (ok(v)) return v;
        console.log(`  ${hint}`);
      }
    };
    console.log("엔터를 누르면 괄호 안 기본값을 써요.");
    if (!args.name) name = await prompt("이름", name, () => true, "");
    if (!args.color) color = await prompt("브랜드 색 hex", color, (v) => HEX.test(v), "#rrggbb 형식으로 입력해 주세요. 예: #4f46e5");
    if (!args.lang) lang = await prompt("언어 ko/en", lang, (v) => ["ko", "en"].includes(v), "ko 또는 en 으로 입력해 주세요.");
    rl.close();
  }
  scaffold({ target, name, color, secondary: args.secondary, lang, repo: args.repo, from: args.from });
  const measure = args.from ? `  pnpm measure ${args.from} --write   # 참고 주소를 재서 첫 토큰으로(설치된 Chrome 필요)\n` : "";
  console.log(`\n${target} 생성 완료\n\n  cd ${args.dir}\n  pnpm install\n${measure}  pnpm dev\n`);
}

// npx 는 node_modules/.bin 의 링크로 부르므로 실제 경로로 비교
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

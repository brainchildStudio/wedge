#!/usr/bin/env node
// create-wedge <폴더> [--yes] [--name 이름] [--color #hex] [--lang ko|en] [--repo owner/name]
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const TEMPLATE = join(fileURLToPath(new URL("..", import.meta.url)), "template");
const HEX = /^#[0-9a-fA-F]{6}$/;
const REPO = /^(?!\.)[A-Za-z0-9_.-]+\/(?!\.)[A-Za-z0-9_.-]+$/;
const TEXT_EXT = /\.(json|md|txt|html|css|ts|tsx|mjs|js)$/;

export function parseArgs(argv) {
  const out = { dir: null, yes: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--yes" || a === "-y") out.yes = true;
    else if (a === "--name" || a === "--color" || a === "--lang" || a === "--repo") out[a.slice(2)] = argv[++i];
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

// 템플릿을 복사하고 __NAME__ __SLUG__ __COLOR__ __LANG__ 을 치환한다.
export function scaffold({ target, name, color, lang, repo = "" }) {
  if (!HEX.test(color)) throw new Error(`색은 #rrggbb 형식이어야 함: ${color}`);
  if (repo && !REPO.test(repo)) throw new Error(`repo 는 owner/name 형식이어야 함: ${repo}`);
  if (!["ko", "en"].includes(lang)) throw new Error(`언어는 ko 또는 en: ${lang}`);
  if (existsSync(target) && readdirSync(target).length) throw new Error(`폴더가 비어 있지 않음: ${target}`);
  // 작업 도구가 템플릿 안에 남긴 상태 폴더(.omc, node_modules 등)는 복사하지 않음
  const SKIP = new Set([".omc", "node_modules", "dist", ".DS_Store"]);
  cpSync(TEMPLATE, target, { recursive: true, filter: (src) => !SKIP.has(basename(src)) });
  const overlay = join(target, "_en");
  if (lang === "en") cpSync(overlay, target, { recursive: true });
  rmSync(overlay, { recursive: true, force: true });
  renameSync(join(target, "_gitignore"), join(target, ".gitignore"));
  const vars = { __NAME__: name, __SLUG__: slugify(name), __COLOR__: color.toLowerCase(), __LANG__: lang, __REPO__: repo };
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
    console.error("사용법: create-wedge <폴더> [--yes] [--name 이름] [--color #hex] [--lang ko|en] [--repo owner/name]");
    process.exit(1);
  }
  const target = resolve(args.dir);
  let name = args.name ?? basename(target);
  let color = args.color ?? "#4f46e5";
  let lang = args.lang ?? "ko";
  const ask = !args.yes && process.stdin.isTTY;
  if (ask) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    if (!args.name) name = (await rl.question(`이름 (${name}): `)).trim() || name;
    if (!args.color) color = (await rl.question(`브랜드 색 hex (${color}): `)).trim() || color;
    if (!args.lang) lang = (await rl.question(`언어 ko/en (${lang}): `)).trim() || lang;
    rl.close();
  }
  scaffold({ target, name, color, lang, repo: args.repo });
  console.log(`\n${target} 생성 완료\n\n  cd ${args.dir}\n  pnpm install\n  pnpm dev\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

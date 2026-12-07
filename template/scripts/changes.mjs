// git log 에서 화면, 컴포넌트, 토큰 다이얼을 건드린 커밋을 모아 src/changes.result.json 을 만든다.
// git 레포가 아니거나 커밋이 없으면 빈 목록. 의존성 없음.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "src/changes.result.json");
const PATHS = ["src/screens", "src/components", "tokens/tokens.json"];

const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });

const dials = (rev) => {
  try {
    return JSON.parse(git(["show", `${rev}:./tokens/tokens.json`])).dials ?? {};
  } catch {
    return null; // 그 시점에 tokens.json 이 없음(첫 커밋 등)
  }
};

// 두 다이얼 묶음의 차이: [{ dial, from, to }]
export const diffDials = (before, after) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((k) => ({ dial: k, from: before[k] ?? null, to: after[k] ?? null }));

// 화면 파일 이름(확장자 뺀 것)이 화면 id. css 와 하위 폴더는 화면이 아님
export const screenIds = (files) => [...new Set(files.filter((f) => /^src\/screens\/[^/]+\.tsx$/.test(f)).map((f) => f.slice("src/screens/".length, -".tsx".length)))];

export function collect() {
  try {
    git(["rev-parse", "--is-inside-work-tree"]);
  } catch {
    return { git: false, commits: [] };
  }
  let log = "";
  try {
    log = git(["log", "--relative", "--name-only", "--format=%x1e%H%x1f%aI%x1f%an%x1f%s", "--", ...PATHS]);
  } catch {
    return { git: true, commits: [] }; // 커밋이 아직 없음
  }
  const commits = log.split("\x1e").filter((b) => b.trim()).map((block) => {
    const [head, ...rest] = block.split("\n");
    const [hash, date, author, subject] = head.split("\x1f");
    const files = rest.map((l) => l.trim()).filter(Boolean);
    // 앞 판이 없으면(첫 커밋, 처음 추가) 차이 대신 빈 목록. 전부 「없음 → 값」으로 보이는 것을 막음
    const before = files.includes("tokens/tokens.json") ? dials(`${hash}^`) : null;
    const tokens = before ? diffDials(before, dials(hash) ?? {}) : [];
    return { hash, date, author, subject, files, screens: screenIds(files), tokens };
  });
  return { git: true, commits };
}

if (process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = collect();
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
  console.log(`changes: ${result.commits.length}${result.git ? "" : " (git 아님)"}`);
}

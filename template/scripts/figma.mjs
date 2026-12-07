// 피그마 변수 왕복. 실제 Figma 호출은 하지 않고, 사람이 use_figma 에 붙일 스크립트와 결과 해석만 만든다.
//   pnpm figma push            figma/push.js, figma/spec.json 생성(tokens/tokens.json 의 다이얼로)
//   pnpm figma pull            figma/pull.js 생성
//   pnpm figma read <파일>      받은 json 을 읽어 바뀐 다이얼 표시. --write 면 tokens/tokens.json 갱신
//   pnpm figma capture <id>    컴포넌트 전체 보기를 Figma 로 캡처(figma-capture.mjs, captureId 는 generate_figma_design 에서)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { diffDials } from "./tokens-engine.mjs";
import { dialsFromFigma, figmaPullScript, figmaPushScript, flattenSpec, parseFigmaResult, toFigmaSpec } from "./figma-engine.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokensPath = join(root, "tokens/tokens.json");
const config = JSON.parse(readFileSync(join(root, "studio.config.json"), "utf8"));
const en = config.lang === "en";
const say = (ko, e) => console.log(en ? e : ko);
const fail = (ko, e) => {
  console.error(en ? e : ko);
  process.exit(1);
};

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "capture") {
  // 브라우저가 필요한 일은 따로 둔 스크립트로 넘김(playwright-core 는 이때만 불러옴)
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [join(root, "scripts/figma-capture.mjs"), ...rest], { cwd: root, stdio: "inherit" });
  process.exit(r.status ?? 1);
}
const tokens = JSON.parse(readFileSync(tokensPath, "utf8"));
const out = (f, text) => {
  mkdirSync(join(root, "figma"), { recursive: true });
  writeFileSync(join(root, "figma", f), text);
};

if (cmd === "push") {
  const spec = toFigmaSpec(tokens.dials, config.name, config.lang);
  out("push.js", figmaPushScript(spec));
  out("spec.json", JSON.stringify(spec, null, 2) + "\n");
  const n = spec.collections.reduce((s, c) => s + c.variables.length, 0);
  say(`figma: 컬렉션 ${spec.collections.length}개, 변수 ${n}개 -> figma/push.js (use_figma 에 붙여 실행)`, `figma: ${spec.collections.length} collections, ${n} variables -> figma/push.js (paste into use_figma)`);
} else if (cmd === "pull") {
  out("pull.js", figmaPullScript(config.name));
  say("figma: figma/pull.js 생성 (use_figma 에 붙여 실행, 결과를 figma/received.json 으로 저장)", "figma: figma/pull.js written (run it in use_figma, save the result as figma/received.json)");
} else if (cmd === "read") {
  const file = rest.find((a) => !a.startsWith("--"));
  if (!file) fail("사용: pnpm figma read <받은.json> [--write]", "usage: pnpm figma read <received.json> [--write]");
  let values;
  try {
    values = parseFigmaResult(readFileSync(resolve(file), "utf8"));
  } catch (e) {
    fail(`읽기 실패: ${e.message}`, `read failed: ${e.message}`);
  }
  const next = dialsFromFigma(values, tokens.dials);
  const changes = diffDials(tokens.dials, next);
  if (!changes.length) say("figma: 바뀐 다이얼 없음", "figma: no dial changed");
  for (const c of changes) console.log(`  ${c.dial}: ${c.from} -> ${c.to}`);
  if (changes.length && rest.includes("--write")) {
    writeFileSync(tokensPath, JSON.stringify({ ...tokens, dials: next }, null, 2) + "\n");
    say("figma: tokens/tokens.json 갱신. pnpm tokens 로 CSS 다시 생성", "figma: tokens/tokens.json updated. Run pnpm tokens to rebuild the CSS");
  } else if (changes.length) say("(저장하려면 --write)", "(add --write to save)");
} else {
  fail("사용: pnpm figma push | pull | read <받은.json> [--write] | capture <captureId>", "usage: pnpm figma push | pull | read <received.json> [--write] | capture <captureId>");
}

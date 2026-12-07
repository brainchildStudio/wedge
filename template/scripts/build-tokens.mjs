// tokens/tokens.json -> src/tokens.css, src/tokens.index.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens } from "./tokens-engine.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { dials } = JSON.parse(readFileSync(join(root, "tokens/tokens.json"), "utf8"));
const { css, index, contrasts } = buildTokens(dials);
mkdirSync(join(root, "src"), { recursive: true });
// 글꼴은 public/fonts 의 파일을 쓴다(외부 주소 의존 없음). 파일이 없으면 시스템 고딕으로 대체됨
const face = `@font-face {
  font-family: "Pretendard Variable";
  font-weight: 45 920;
  font-style: normal;
  font-display: swap;
  src: local("Pretendard Variable"), url("/fonts/PretendardVariable.woff2") format("woff2-variations");
}
`;
writeFileSync(join(root, "src/tokens.css"), css.replace("*/\n", "*/\n" + face));
writeFileSync(join(root, "src/tokens.index.json"), JSON.stringify(index, null, 2));
const low = Object.entries(contrasts).filter(([, v]) => v < 4.5);
if (low.length) console.warn("대비 4.5 미만:", low.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", "));
console.log(`tokens: ${index.length}개 -> src/tokens.css`);

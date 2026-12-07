// measure.mjs 와 shots.mjs 가 같이 쓰는 헤드리스 브라우저 열기. 설치된 Chrome 을 쓰고(내려받기 없음), 없으면 오류 대신 안내만 한다.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const en = JSON.parse(readFileSync(join(root, "studio.config.json"), "utf8")).lang === "en";

export const say = (ko, e) => console.log(en ? e : ko);
export const fail = (ko, e) => {
  console.error(en ? e : ko);
  process.exit(1);
};

// 소리 없이, 창 없이 연다. 실패하면 안내를 출력하고 종료 코드 1
export async function launchChrome() {
  let chromium;
  try {
    ({ chromium } = await import("playwright-core"));
  } catch {
    fail("playwright-core 가 없음. pnpm install 로 설치한 뒤 다시 실행", "playwright-core is missing. Run pnpm install, then try again");
  }
  try {
    return await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
  } catch {
    fail(
      "Chrome 을 찾지 못함. Google Chrome 을 설치한 뒤 다시 실행(브라우저를 따로 내려받지 않고 설치된 Chrome 을 씀)",
      "Chrome was not found. Install Google Chrome and run again (no browser is downloaded, the installed Chrome is used)",
    );
  }
}

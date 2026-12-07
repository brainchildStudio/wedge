import config from "../studio.config.json";
import { copyText } from "./pages/screens/copyText";

// 댓글 하나 = 파일 하나: reviews/<화면 id>/<시각>.json. x, y 는 화면 틀 안의 위치(0~1 비율)
export type Frame = "phone" | "pc";
export type Review = { screen: string; frame: Frame; x: number; y: number; text: string; author: string; at: string; resolved: boolean };
export type ReviewItem = Review & { file: string }; // file: 확장자 뺀 파일 이름
export type NewReview = Omit<Review, "at" | "resolved">;
// dev: 파일로 저장됨, github: 새 파일 화면을 열었음, copy: JSON 복사(path 에 넣기)
export type SaveResult = { mode: "dev"; path: string } | { mode: "github"; path: string } | { mode: "copy"; path: string; copied: boolean } | { mode: "error"; path: string };

const mods = import.meta.glob<Review>("../reviews/**/*.json", { eager: true, import: "default" });

export const reviews: ReviewItem[] = Object.entries(mods)
  .map(([p, r]) => ({ ...r, file: p.slice(p.lastIndexOf("/") + 1, -".json".length) }))
  .sort((a, b) => a.at.localeCompare(b.at));
export const reviewsOf = (screen: string) => reviews.filter((r) => r.screen === screen);

// 해결 표시를 파일에 쓰는 것은 pnpm dev 에서만 가능
export const canResolve: boolean = import.meta.env.DEV;

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return res.ok ? ((await res.json()) as { file?: string }) : null;
};

export const reviewPath = (screen: string, stamp: string) => `reviews/${screen}/${stamp}.json`;

export async function resolveReview(item: ReviewItem, resolved = true): Promise<boolean> {
  if (!canResolve) return false;
  return !!(await post("/__reviews/resolve", { screen: item.screen, file: item.file, resolved }));
}

// dev 는 파일로 바로 저장, 배포본은 GitHub 새 파일 화면(repo 설정이 있을 때) 또는 JSON 복사
export async function saveReview(input: NewReview): Promise<SaveResult> {
  if (import.meta.env.DEV) {
    const r = await post("/__reviews", input).catch(() => null);
    return r?.file ? { mode: "dev", path: r.file } : { mode: "error", path: "" };
  }
  const at = new Date().toISOString();
  const path = reviewPath(input.screen, at.replace(/[:.]/g, "-"));
  const json = JSON.stringify({ ...input, at, resolved: false }, null, 2) + "\n";
  if (config.repo) {
    const url = `https://github.com/${config.repo}/new/${config.branch || "main"}?filename=${encodeURIComponent(path)}&value=${encodeURIComponent(json)}`;
    window.open(url, "_blank", "noopener");
    return { mode: "github", path };
  }
  return { mode: "copy", path, copied: await copyText(json) };
}

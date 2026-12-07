import type { ComponentType } from "react";

// next: 이어지는 화면. "id" 또는 { to: "id", when: "조건 문구" }
export type NextLink = string | { to: string; when?: string };
export type ScreenMeta = { id: string; name: string; next: NextLink[] };
export type ScreenEntry = { file: string; meta: ScreenMeta; Component: ComponentType; uses: string[]; tokens: string[] };
export type Edge = { from: string; to: string; when?: string };

const mods = import.meta.glob<{ meta: ScreenMeta; default: ComponentType }>("./screens/*.tsx", { eager: true });
const sources = import.meta.glob<string>("./screens/*.tsx", { eager: true, query: "?raw", import: "default" });
const styles = import.meta.glob<string>("./screens/*.css", { eager: true, query: "?raw", import: "default" });

// 화면 파일을 읽어 쓰는 컴포넌트와 토큰을 찾음(화면 정보 표시용)
const usedComponents = (src: string) => {
  const names = [...src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']\.\.\/components["']/g)].flatMap((m) =>
    m[1].split(",").map((s) => s.trim()).filter((s) => s && !s.startsWith("type ")),
  );
  return [...new Set(names)];
};
const usedTokens = (src: string) => {
  const css = [...src.matchAll(/import\s+["']\.\/([^"']+\.css)["']/g)].map((m) => styles[`./screens/${m[1]}`] ?? "");
  const all = [src, ...css].join("\n");
  return [...new Set([...all.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]))].sort();
};

export const screens: ScreenEntry[] = Object.entries(mods).map(([path, m]) => ({
  file: `src${path.slice(1)}`,
  meta: m.meta,
  Component: m.default,
  uses: usedComponents(sources[path] ?? ""),
  tokens: usedTokens(sources[path] ?? ""),
}));

const ids = new Set(screens.map((s) => s.meta.id));

// 흐름 갈래. next 를 { from, to, when? } 로 풀어 놓음(없는 id 를 가리키는 것은 brokenLinks 로)
const all: Edge[] = screens.flatMap((s) =>
  s.meta.next.map((n) => (typeof n === "string" ? { from: s.meta.id, to: n } : { from: s.meta.id, to: n.to, ...(n.when ? { when: n.when } : {}) })),
);
export const edges: Edge[] = all.filter((e) => ids.has(e.to));
export const brokenLinks: Edge[] = all.filter((e) => !ids.has(e.to));

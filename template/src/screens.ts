import type { ComponentType } from "react";

export type ScreenMeta = { id: string; name: string; next: string[] };
export type ScreenEntry = { file: string; meta: ScreenMeta; Component: ComponentType; uses: string[]; tokens: string[] };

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

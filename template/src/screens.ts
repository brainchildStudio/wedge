import type { ComponentType } from "react";

export type ScreenMeta = { id: string; name: string; next: string[] };
export type ScreenEntry = { file: string; meta: ScreenMeta; Component: ComponentType };

const mods = import.meta.glob<{ meta: ScreenMeta; default: ComponentType }>("./screens/*.tsx", { eager: true });

export const screens: ScreenEntry[] = Object.entries(mods).map(([path, m]) => ({
  file: `src${path.slice(1)}`,
  meta: m.meta,
  Component: m.default,
}));

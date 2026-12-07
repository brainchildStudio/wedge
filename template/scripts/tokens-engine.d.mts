export type Dials = { brand: string; neutral: string; radius: number; scale: number; density: string };
export function buildTokens(dials: Dials, scope?: string): {
  css: string;
  index: { name: string; group: string; light?: string; dark?: string; value?: string }[];
  contrasts: Record<string, number>;
};

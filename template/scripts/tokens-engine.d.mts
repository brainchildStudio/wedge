export type Dials = { brand: string; secondary?: string; neutral: string; radius: number; scale: number; density: string };
export function buildTokens(dials: Dials, scope?: string): {
  css: string;
  index: { name: string; group: string; light?: string; dark?: string; value?: string }[];
  contrasts: Record<string, number>;
};
export type DialChange = { dial: string; from: unknown; to: unknown };
export function diffDials(before: Record<string, unknown>, after: Record<string, unknown>): DialChange[];

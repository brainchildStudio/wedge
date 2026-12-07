// 다이얼 -> 토큰. 브랜드 색 하나에서 강조 단계를, 중성색 온도에서 회색 단계를 만든다.
// 밝은 모드와 어두운 모드 값을 함께 내고, 글자 대비는 4.5:1 아래로 내려가지 않게 밀어 맞춘다.

const WHITE = [255, 255, 255];
const NEUTRAL_ANCHOR = { cool: "#0f172a", neutral: "#111111", warm: "#1c1917" };
const NEUTRAL_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const NEUTRAL_T = [0.03, 0.06, 0.12, 0.2, 0.32, 0.46, 0.62, 0.76, 0.88, 0.96];
const ACCENT_STEPS = [
  [50, 0.92], [100, 0.82], [200, 0.64], [300, 0.44], [400, 0.22],
  [500, 0], [600, -0.16], [700, -0.32], [800, -0.5], [900, -0.68],
];
const DANGER = [217, 45, 32];
const DENSITY_H = { compact: 36, regular: 44, airy: 52 };
const TEXT_SIZES = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, "2xl": 28, "3xl": 36 };
const SPACES = [4, 8, 12, 16, 24, 32, 48, 64];

export const AA = 4.5;

export function parseHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`hex 가 아님: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const toHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

// t>0 이면 흰색 쪽, t<0 이면 검정 쪽으로 섞는다
const tint = (rgb, t) => (t >= 0 ? rgb.map((v, i) => v + (WHITE[i] - v) * t) : rgb.map((v) => v * (1 + t)));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// fg 를 bg 대비 min 이상이 될 때까지 toward(흰/검정) 쪽으로 민다
function ensure(fg, bg, toward, min = AA) {
  let out = fg;
  for (let i = 0; i < 40 && contrast(out, bg) < min; i++) out = mix(out, toward, 0.06);
  return out;
}

export function buildTokens(dials) {
  const brand = parseHex(dials.brand);
  const anchor = parseHex(NEUTRAL_ANCHOR[dials.neutral] ?? NEUTRAL_ANCHOR.cool);
  const ink = anchor;
  const neutral = Object.fromEntries(NEUTRAL_STEPS.map((s, i) => [s, mix(WHITE, anchor, NEUTRAL_T[i])]));
  const accentRamp = Object.fromEntries(ACCENT_STEPS.map(([s, t]) => [s, tint(brand, t)]));

  const light = {
    "surface-canvas": neutral[50],
    "surface-raised": WHITE,
    "surface-sunken": neutral[100],
    "border-default": neutral[200],
    "text-default": neutral[900],
  };
  light["text-muted"] = ensure(neutral[600], light["surface-canvas"], ink);
  light["accent-default"] = ensure(brand, WHITE, ink);
  light["accent-soft"] = accentRamp[50];
  light["accent-text"] = ensure(brand, light["surface-raised"], ink);
  light["border-strong"] = ensure(neutral[500], WHITE, ink, 3);
  light["danger-default"] = ensure(DANGER, WHITE, ink);
  light["danger-soft"] = tint(DANGER, 0.9);
  light["danger-text"] = ensure(DANGER, light["surface-raised"], ink);

  const dCanvas = anchor;
  const dark = {
    "surface-canvas": dCanvas,
    "surface-raised": mix(dCanvas, WHITE, 0.06),
    "surface-sunken": mix(dCanvas, WHITE, 0.03),
    "border-default": mix(dCanvas, WHITE, 0.16),
    "text-default": mix(dCanvas, WHITE, 0.95),
    "text-muted": ensure(mix(dCanvas, WHITE, 0.62), dCanvas, WHITE),
  };
  dark["accent-default"] = ensure(brand, dark["surface-raised"], WHITE);
  dark["accent-soft"] = mix(dCanvas, brand, 0.2);
  dark["accent-text"] = ensure(brand, dark["surface-raised"], WHITE);
  dark["border-strong"] = ensure(mix(dCanvas, WHITE, 0.4), dark["surface-raised"], WHITE, 3);
  dark["danger-default"] = ensure(DANGER, dark["surface-raised"], WHITE);
  dark["danger-soft"] = mix(dCanvas, DANGER, 0.2);
  dark["danger-text"] = ensure(DANGER, dark["surface-raised"], WHITE);

  for (const mode of [light, dark]) {
    mode["accent-on"] = contrast(WHITE, mode["accent-default"]) >= contrast(ink, mode["accent-default"]) ? WHITE : ink;
    mode["danger-on"] = contrast(WHITE, mode["danger-default"]) >= contrast(ink, mode["danger-default"]) ? WHITE : ink;
  }

  const r = Math.max(0, Math.min(24, Number(dials.radius) || 0));
  const scale = Math.max(80, Math.min(130, Number(dials.scale) || 100)) / 100;
  const shared = {
    "radius-1": `${Math.round(r * 0.5)}px`,
    "radius-2": `${r}px`,
    "radius-3": `${Math.round(r * 1.5)}px`,
    "radius-4": `${r * 2}px`,
    "radius-full": "999px",
    "stroke-1": "1px",
    "stroke-2": "2px",
    "overlay": `rgb(${anchor.join(" ")} / 0.5)`,
    "shadow-1": `0 1px 2px rgb(${anchor.join(" ")} / 0.12)`,
    "shadow-2": `0 8px 24px rgb(${anchor.join(" ")} / 0.24)`,
    "motion-fast": "120ms",
    "control-h": `${DENSITY_H[dials.density] ?? 44}px`,
    "font-sans": "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif",
    "font-mono": "ui-monospace, 'SF Mono', Menlo, monospace",
    ...Object.fromEntries(Object.entries(TEXT_SIZES).map(([k, v]) => [`text-${k}`, `${Math.round(v * scale)}px`])),
    ...Object.fromEntries(SPACES.map((v, i) => [`space-${i + 1}`, `${v}px`])),
  };

  const hexed = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toHex(v)]));
  const ramps = {
    ...Object.fromEntries(NEUTRAL_STEPS.map((s) => [`neutral-${s}`, toHex(neutral[s])])),
    ...Object.fromEntries(ACCENT_STEPS.map(([s]) => [`accent-${s}`, toHex(accentRamp[s])])),
  };
  const tokens = { shared: { ...shared, ...ramps }, light: hexed(light), dark: hexed(dark) };

  const block = (sel, o) => `${sel} {\n${Object.entries(o).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}\n`;
  const css =
    "/* 자동 생성. scripts/build-tokens.mjs 가 tokens/tokens.json 에서 만듦. 직접 고치지 않음 */\n" +
    block(":root", { ...tokens.shared, ...tokens.light }) +
    block('[data-theme="dark"]', tokens.dark);

  const index = [
    ...Object.entries(tokens.light).map(([name, light]) => ({ name, group: "color", light, dark: tokens.dark[name] })),
    ...Object.entries(tokens.shared).map(([name, value]) => ({ name, group: name.startsWith("neutral-") || name.startsWith("accent-") ? "ramp" : name.split("-")[0], value })),
  ];
  const contrasts = {
    light: contrast(light["text-default"], light["surface-canvas"]),
    lightMuted: contrast(light["text-muted"], light["surface-canvas"]),
    lightAccent: contrast(light["accent-on"], light["accent-default"]),
    dark: contrast(dark["text-default"], dark["surface-canvas"]),
    darkMuted: contrast(dark["text-muted"], dark["surface-canvas"]),
    darkAccent: contrast(dark["accent-on"], dark["accent-default"]),
    lightDanger: contrast(light["danger-on"], light["danger-default"]),
    darkDanger: contrast(dark["danger-on"], dark["danger-default"]),
    lightDangerText: contrast(light["danger-text"], light["surface-raised"]),
    darkDangerText: contrast(dark["danger-text"], dark["surface-raised"]),
    lightDangerSoft: contrast(light["text-default"], light["danger-soft"]),
    lightAccentSoft: contrast(light["text-default"], light["accent-soft"]),
    darkAccentSoft: contrast(dark["text-default"], dark["accent-soft"]),
    darkDangerSoft: contrast(dark["text-default"], dark["danger-soft"]),
  };
  return { css, index, contrasts };
}

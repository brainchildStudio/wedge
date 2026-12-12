// 다이얼 -> 토큰. 브랜드 색 하나에서 강조 단계를, 보조 색(없으면 브랜드와 같음)에서 보조 4종을, 중성색 온도에서 회색 단계를 만든다.
// 밝은 모드와 어두운 모드 값을 함께 내고, 글자 대비는 4.5:1 아래로 내려가지 않게 밀어 맞춘다.

const WHITE = [255, 255, 255];
const NEUTRAL_ANCHOR = { cool: "#0f172a", neutral: "#111111", warm: "#1c1917" };
// 어두운 바탕(따뜻한 무채색이 기본), 밝은 바탕(따뜻한 흰색). 면은 이 바탕에서 흰색/검정을 섞어 만든다
const DARK_BASE = { cool: [18, 19, 23], neutral: [20, 20, 20], warm: [20, 19, 17] };
const LIGHT_BASE = { cool: [246, 247, 249], neutral: [247, 247, 247], warm: [250, 249, 246] };
const BLACK = [0, 0, 0];
const NEUTRAL_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const NEUTRAL_T = [0.03, 0.06, 0.12, 0.2, 0.32, 0.46, 0.62, 0.76, 0.88, 0.96];
const ACCENT_STEPS = [
  [50, 0.92], [100, 0.82], [200, 0.64], [300, 0.44], [400, 0.22],
  [500, 0], [600, -0.16], [700, -0.32], [800, -0.5], [900, -0.68],
];
const DANGER = [217, 45, 32];
const DENSITY_H = { compact: 32, regular: 36, airy: 44 };
const TEXT_SIZES = { xs: 12, sm: 13, md: 14, lg: 16, xl: 22, "2xl": 26, "3xl": 34, "4xl": 44 };
const SPACES = [4, 8, 12, 16, 24, 32, 48, 64];

export const AA = 4.5;

// 두 다이얼 묶음의 차이: [{ dial, from, to }]
export const diffDials = (before, after) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((k) => ({ dial: k, from: before[k] ?? null, to: after[k] ?? null }));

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

// 여러 바탕 위에서 모두 min 이상이 될 때까지 민다
function ensureAll(fg, bgs, toward, min = AA) {
  let out = fg;
  for (let i = 0; i < 40 && bgs.some((b) => contrast(out, b) < min); i++) out = mix(out, toward, 0.06);
  return out;
}

// scope 가 있으면 :root 대신 그 선택자 안에서만 값을 바꾼다(다이얼 미리보기용).
// 이때는 밝게/어둡게를 해당 요소의 data-theme 로 고른다.
export function buildTokens(dials, scope) {
  const brand = parseHex(dials.brand);
  const secondary = parseHex(dials.secondary || dials.brand);
  const anchor = parseHex(NEUTRAL_ANCHOR[dials.neutral] ?? NEUTRAL_ANCHOR.cool);
  const ink = anchor;
  const neutral = Object.fromEntries(NEUTRAL_STEPS.map((s, i) => [s, mix(WHITE, anchor, NEUTRAL_T[i])]));
  const accentRamp = Object.fromEntries(ACCENT_STEPS.map(([s, t]) => [s, tint(brand, t)]));

  const lBase = LIGHT_BASE[dials.neutral] ?? LIGHT_BASE.cool;
  const light = {
    "surface-floor": mix(lBase, anchor, 0.04),
    "surface-canvas": mix(lBase, WHITE, 0.7),
    "surface-raised": WHITE,
    "surface-sunken": mix(lBase, anchor, 0.03),
    "border-default": mix(WHITE, anchor, 0.12),
    "text-default": neutral[900],
  };
  const lSurfaces = [light["surface-floor"], light["surface-canvas"], light["surface-raised"], light["surface-sunken"]];
  light["text-muted"] = ensureAll(neutral[600], lSurfaces, ink);
  // 밝게에서도 브랜드 색은 면 채움 그대로(글자는 accent-on). 글자로 쓸 때만 accent-text 가 진해짐
  light["accent-default"] = brand;
  light["accent-mark"] = accentRamp[600];
  light["focus-ring"] = ensureAll(brand, lSurfaces, ink, 3);
  light["accent-soft"] = accentRamp[100];
  light["accent-text"] = ensureAll(brand, [...lSurfaces, light["accent-soft"]], ink);
  light["secondary-default"] = ensure(secondary, WHITE, ink);
  light["secondary-soft"] = tint(secondary, 0.92);
  light["secondary-text"] = ensureAll(secondary, [...lSurfaces, light["secondary-soft"]], ink);
  // 진한 선은 쓰지 않음: 한 단계 진한 선도 옅게(마우스 올림, 손잡이 테두리 정도). 구분은 면 채움 차이로
  light["border-strong"] = mix(WHITE, anchor, 0.22);
  light["danger-default"] = ensure(DANGER, WHITE, ink);
  light["danger-soft"] = tint(DANGER, 0.9);
  light["danger-text"] = ensureAll(DANGER, [...lSurfaces, light["danger-soft"]], ink);

  // 어둡게: 바탕 < 카드(면 밝기 차) < 위쪽 밝은 선. 입력 우물은 바탕보다 한 단 꺼진 면
  const dCanvas = DARK_BASE[dials.neutral] ?? DARK_BASE.cool;
  const dark = {
    "surface-floor": mix(dCanvas, BLACK, 0.45),
    "surface-canvas": dCanvas,
    "surface-raised": mix(dCanvas, WHITE, 0.035),
    "surface-sunken": mix(dCanvas, BLACK, 0.35),
    "border-default": mix(dCanvas, WHITE, 0.11),
    "text-default": mix(dCanvas, WHITE, 0.94),
  };
  const dSurfaces = [dark["surface-floor"], dark["surface-canvas"], dark["surface-raised"], dark["surface-sunken"]];
  dark["text-muted"] = ensureAll(mix(dCanvas, WHITE, 0.62), [dark["surface-raised"], dark["surface-canvas"], dark["surface-floor"]], WHITE);
  dark["accent-default"] = ensure(brand, dark["surface-raised"], WHITE);
  dark["accent-mark"] = dark["accent-default"];
  dark["focus-ring"] = dark["accent-default"];
  dark["accent-soft"] = mix(dCanvas, brand, 0.14);
  dark["accent-text"] = ensureAll(brand, [...dSurfaces, dark["accent-soft"]], WHITE);
  dark["secondary-default"] = ensure(secondary, dark["surface-raised"], WHITE);
  dark["secondary-soft"] = mix(dCanvas, secondary, 0.16);
  dark["secondary-text"] = ensureAll(secondary, [...dSurfaces, dark["secondary-soft"]], WHITE);
  dark["border-strong"] = mix(dCanvas, WHITE, 0.2);
  dark["danger-default"] = ensure(DANGER, dark["surface-raised"], WHITE);
  dark["danger-soft"] = mix(dCanvas, DANGER, 0.2);
  dark["danger-text"] = ensureAll(DANGER, [...dSurfaces, dark["danger-soft"]], WHITE);

  // 깊이: 그림자 대신 위쪽 밝은 선. 빛(stage-light)은 어둡게의 강조 버튼과 홈 입력 뒤 한 곳에만 씀
  light["edge-hi"] = "transparent";
  light["shadow-well"] = "rgb(" + anchor.join(" ") + " / 0.06)";
  dark["shadow-well"] = "rgb(0 0 0 / 0.5)";
  dark["edge-hi"] = "rgb(255 255 255 / 0.05)";
  light["stage-light"] = "transparent";
  dark["stage-light"] = "transparent"; // 무광 면 위계: 빛 번짐 없음(토큰은 호환용으로 남김)

  for (const mode of [light, dark]) {
    mode["accent-on"] = contrast(WHITE, mode["accent-default"]) >= contrast(ink, mode["accent-default"]) ? WHITE : ink;
    mode["secondary-on"] = contrast(WHITE, mode["secondary-default"]) >= contrast(ink, mode["secondary-default"]) ? WHITE : ink;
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
    "panel-radius": `${Math.round(r * 1.75)}px`,
    "panel-gap": "8px",
    "stroke-1": "1px",
    "stroke-2": "2px",
    "overlay": `rgb(${anchor.join(" ")} / 0.6)`,
    "shadow-1": `0 1px 2px rgb(${anchor.join(" ")} / 0.16)`,
    "shadow-2": `0 12px 32px -8px rgb(${anchor.join(" ")} / 0.4)`,
    "motion-fast": "120ms",
    "control-h": `${DENSITY_H[dials.density] ?? 44}px`,
    "font-sans": "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif",
    "font-mono": "ui-monospace, 'SF Mono', Menlo, monospace",
    ...Object.fromEntries(Object.entries(TEXT_SIZES).map(([k, v]) => [`text-${k}`, `${Math.round(v * scale)}px`])),
    ...Object.fromEntries(SPACES.map((v, i) => [`space-${i + 1}`, `${v}px`])),
  };

  const hexed = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v : toHex(v)]));
  const ramps = {
    ...Object.fromEntries(NEUTRAL_STEPS.map((s) => [`neutral-${s}`, toHex(neutral[s])])),
    ...Object.fromEntries(ACCENT_STEPS.map(([s]) => [`accent-${s}`, toHex(accentRamp[s])])),
  };
  const tokens = { shared: { ...shared, ...ramps }, light: hexed(light), dark: hexed(dark) };

  const block = (sel, o) => `${sel} {\n${Object.entries(o).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}\n`;
  const css = scope
    ? block(`${scope}[data-theme="light"]`, { ...tokens.shared, ...tokens.light }) + block(`${scope}[data-theme="dark"]`, { ...tokens.shared, ...tokens.dark })
    : "/* 자동 생성. scripts/build-tokens.mjs 가 tokens/tokens.json 에서 만듦. 직접 고치지 않음 */\n" +
      block(":root", { ...tokens.shared, ...tokens.light }) +
      block('[data-theme="dark"]', tokens.dark) +
      // 손가락 입력은 누르는 영역 44 이상
      `@media (pointer: coarse) {\n  :root { --control-h: 44px; }\n}\n`;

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
    lightSecondary: contrast(light["secondary-on"], light["secondary-default"]),
    darkSecondary: contrast(dark["secondary-on"], dark["secondary-default"]),
    lightSecondaryText: Math.min(...[...lSurfaces, light["secondary-soft"]].map((b) => contrast(light["secondary-text"], b))),
    darkSecondaryText: Math.min(...[...dSurfaces, dark["secondary-soft"]].map((b) => contrast(dark["secondary-text"], b))),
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

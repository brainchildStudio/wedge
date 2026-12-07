// 재기 결과(measure.mjs 가 모은 값) -> 다섯 다이얼 추정. 브라우저를 쓰지 않는 순수 함수라 시험할 수 있다.
// 입력 m: { controls: [{ kind: "button"|"input", w, h, radius, bg, fg }], cards: [{ w, h, radius }],
//           links: [{ color, len }], bg: { css: 면적 }, bodySize: { px: 글자 수 } }
// 각 함수는 { value, reason } 을 돌려준다. value 가 null 이면 근거가 부족해 기존 값을 유지한다는 뜻.

export function parseCss(s) {
  const str = String(s ?? "").trim();
  let m = /^rgba?\(([^)]+)\)$/i.exec(str);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
  }
  m = /^color\(srgb\s+([^)]+)\)$/i.exec(str);
  if (m) {
    const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p[3] ?? 1 };
  }
  m = /^#([0-9a-f]{6})$/i.exec(str);
  if (m) {
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  return null;
}

export const toHex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

function hue({ r, g, b }) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  if (d === 0) return 0;
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return (h * 60 + 360) % 360;
}
const hueGap = (a, b) => {
  const d = Math.abs(hue(a) - hue(b)) % 360;
  return Math.min(d, 360 - d);
};

function hsl({ r, g, b }) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  return { s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l };
}

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
};
const weightedMedian = (map) => {
  const rows = Object.entries(map ?? {}).map(([k, w]) => [parseFloat(k), w]).filter(([k, w]) => Number.isFinite(k) && w > 0).sort((a, b) => a[0] - b[0]);
  const total = rows.reduce((n, [, w]) => n + w, 0);
  let acc = 0;
  for (const [k, w] of rows) {
    acc += w;
    if (acc >= total / 2) return k;
  }
  return null;
};

// 브랜드 색: 가장 눈에 띄는 채도 높은 색. 버튼·링크 배경을 먼저, 없으면 글자 링크, 그다음 큰 면
const SAT = 0.4; // HSL 채도 하한
const vivid = (c) => {
  const { s, l } = hsl(c);
  return s >= SAT && l >= 0.12 && l <= 0.88;
};

export function estimateBrand(m, lang = "ko") {
  const pick = (entries) => {
    const score = new Map();
    for (const [css, w] of entries) {
      const c = parseCss(css);
      if (!c || c.a < 0.5 || !vivid(c)) continue;
      const hex = toHex(c);
      score.set(hex, (score.get(hex) ?? 0) + w);
    }
    return [...score.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  };
  const buttons = (m.controls ?? []).filter((c) => c.bg).map((c) => [c.bg, 3 + Math.sqrt(Math.max(0, c.w * c.h)) / 10]);
  const hit = pick(buttons);
  if (hit) return { value: hit[0], reason: t(lang, "버튼·링크 배경에서 가장 눈에 띄는 채도 높은 색", "Most prominent saturated color in button and link backgrounds") };
  const link = pick((m.links ?? []).map((l) => [l.color, (l.len ?? 1) / 20]));
  if (link) return { value: link[0], reason: t(lang, "링크 글자 색(채도 있는 버튼 배경 없음)", "Link text color (no saturated button background)") };
  const face = pick(Object.entries(m.bg ?? {}));
  if (face) return { value: face[0], reason: t(lang, "채도 높은 큰 면 색(버튼·링크에서는 못 찾음)", "Large saturated surface color (none in buttons or links)") };
  return { value: null, reason: t(lang, "채도 있는 색을 못 찾아 기존 값 유지", "No saturated color found, kept current value") };
}

// 보조 색: 브랜드 다음으로 많이 쓰인 채도 높은 색 중 브랜드와 색상각이 30도 이상 다른 것. 없으면 브랜드와 같은 값
export function estimateSecondary(m, brand, lang = "ko") {
  const score = new Map();
  const add = (css, w) => {
    const c = parseCss(css);
    if (!c || c.a < 0.5 || !vivid(c)) return;
    const hex = toHex(c);
    score.set(hex, (score.get(hex) ?? 0) + w);
  };
  for (const c of m.controls ?? []) if (c.bg) add(c.bg, 3 + Math.sqrt(Math.max(0, c.w * c.h)) / 10);
  for (const l of m.links ?? []) add(l.color, (l.len ?? 1) / 20);
  for (const [css, w] of Object.entries(m.bg ?? {})) add(css, w);
  const b = parseCss(brand);
  const hit = b ? [...score.entries()].filter(([hex]) => hueGap(parseCss(hex), b) >= 30).sort((x, y) => y[1] - x[1])[0] : null;
  if (hit) return { value: hit[0], reason: t(lang, "브랜드 다음으로 많이 쓰인 채도 높은 색(색상각 30도 이상 차이)", "Next most used saturated color after the brand (hue 30 degrees or more apart)") };
  return { value: brand, reason: t(lang, "브랜드와 다른 채도 높은 색이 없어 브랜드와 같은 값", "No saturated color apart from the brand, same as the brand") };
}

// 중립색: 바탕·면(채도 낮은 색)의 색온도. 빨강-파랑 차의 면적 가중 평균이 +2 이상 warm, -2 이하 cool
export function estimateNeutral(m, lang = "ko") {
  let sum = 0;
  let total = 0;
  for (const [css, w] of Object.entries(m.bg ?? {})) {
    const c = parseCss(css);
    if (!c || c.a < 0.5) continue;
    if (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) > 30) continue;
    sum += (c.r - c.b) * w;
    total += w;
  }
  if (!total) return { value: null, reason: t(lang, "채도 낮은 바탕·면 색이 없어 기존 값 유지", "No low-saturation background found, kept current value") };
  const d = sum / total;
  const value = d >= 2 ? "warm" : d <= -2 ? "cool" : "neutral";
  return { value, reason: t(lang, "바탕·면 색 빨강-파랑 차 평균", "Background red minus blue, average") + ` ${d >= 0 ? "+" : ""}${d.toFixed(1)}` };
}

// 반경: 버튼·입력·카드 반경의 중앙값을 0~24 짝수로(알약 모양은 24 로 묶음)
export function estimateRadius(m, lang = "ko") {
  const samples = [...(m.controls ?? []), ...(m.cards ?? [])].map((c) => Math.min(24, Math.max(0, c.radius ?? 0)));
  const med = median(samples);
  if (med === null) return { value: null, reason: t(lang, "버튼·카드를 못 찾아 기존 값 유지", "No buttons or cards found, kept current value") };
  const value = Math.min(24, Math.max(0, Math.round(med / 2) * 2));
  return { value, reason: t(lang, `버튼·카드 ${samples.length}개 반경 중앙값 ${med}px`, `Median radius of ${samples.length} buttons and cards: ${med}px`) };
}

// 글자 크기 배율: 본문 글자 크기 / 16 x 100, 80~130
export function estimateScale(m, lang = "ko") {
  const px = weightedMedian(m.bodySize);
  if (px === null) return { value: null, reason: t(lang, "본문 글자를 못 찾아 기존 값 유지", "No body text found, kept current value") };
  const value = Math.min(130, Math.max(80, Math.round((px / 16) * 100)));
  return { value, reason: t(lang, `본문 글자 ${px}px / 16`, `Body text ${px}px / 16`) };
}

// 밀도: 버튼·입력 높이 중앙값. 48 이상 airy, 그 아래는 regular.
// compact(36px)는 누르는 것 44px 규칙(touch/min-44)과 부딪혀 제안하지 않음. 원하면 다이얼에서 직접
export function estimateDensity(m, lang = "ko") {
  const med = median((m.controls ?? []).map((c) => c.h));
  if (med === null) return { value: null, reason: t(lang, "버튼·입력을 못 찾아 기존 값 유지", "No buttons or inputs found, kept current value") };
  const value = med >= 48 ? "airy" : "regular";
  const note = med < 40 ? t(lang, ", 44px 규칙 때문에 compact 대신 regular", ", regular instead of compact because of the 44px rule") : "";
  return { value, reason: t(lang, `버튼·입력 높이 중앙값 ${Math.round(med)}px`, `Median button and input height ${Math.round(med)}px`) + note };
}

// 근거 문구 언어: 앱 언어(studio.config.json 의 lang)를 따름
const t = (lang, ko, en) => (lang === "en" ? en : ko);

export const DIALS = ["brand", "secondary", "neutral", "radius", "scale", "density"];
const FNS = { brand: estimateBrand, neutral: estimateNeutral, radius: estimateRadius, scale: estimateScale, density: estimateDensity };

// current: 지금 다이얼. 돌려주는 dials 는 근거가 없는 것을 current 로 채운 전체 묶음
export function estimateDials(m, current, lang = "ko") {
  const brand = estimateBrand(m, lang);
  const brandValue = brand.value ?? current.brand;
  const rows = DIALS.map((dial) => ({
    dial,
    current: dial === "secondary" ? (current.secondary ?? current.brand) : current[dial],
    ...(dial === "brand" ? brand : dial === "secondary" ? estimateSecondary(m, brandValue, lang) : FNS[dial](m, lang)),
  }));
  const dials = Object.fromEntries(rows.map((r) => [r.dial, r.value ?? r.current]));
  return { dials, rows };
}

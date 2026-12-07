// 다이얼 <-> Figma 변수. 의존성 없음, node: 모듈 없음(브라우저와 node 둘 다에서 import).
// 실제 Figma 호출은 하지 않는다. 사람이 Figma MCP 의 use_figma 에 붙여 실행할 스크립트와,
// 그 결과를 읽어 다이얼로 되돌리는 계산만 만든다.
//
// 컬렉션 셋(무료 플랜은 모드가 하나라 밝게와 어둡게를 컬렉션으로 나눔):
//   <이름> 원시   색 램프, 간격, 반경, 글자 크기, 누르는 곳 높이 (모드 하나)
//   <이름> 밝게   시맨틱 색(surface/text/border/accent/secondary/danger). 원시 램프와 같은 값이면 별칭
//   <이름> 어둡게  같은 이름, 어두운 값
// 변수 이름은 group/name 슬래시. 각 변수는 css 이름(--accent-default)을 코드 구문으로 가짐.
import { buildTokens } from "./tokens-engine.mjs";

export const KINDS = ["prim", "light", "dark"];
const LABEL = {
  ko: { prim: "원시", light: "밝게", dark: "어둡게" },
  en: { prim: "Primitives", light: "Light", dark: "Dark" },
};
// pull 이 컬렉션 이름 끝으로 종류를 알아보는 표(두 언어 모두)
const SUFFIX = { 원시: "prim", Primitives: "prim", 밝게: "light", Light: "light", 어둡게: "dark", Dark: "dark" };

const HEX = /^#[0-9a-f]{6}$/;
const ALL = "ALL_SCOPES";
const SEMANTIC_SCOPES = {
  surface: ["FRAME_FILL", "SHAPE_FILL"],
  text: ["TEXT_FILL"],
  border: ["STROKE_COLOR"],
  accent: ["ALL_FILLS", "STROKE_COLOR"],
  secondary: ["ALL_FILLS", "STROKE_COLOR"],
  danger: ["ALL_FILLS", "STROKE_COLOR"],
};
const RAMP_RE = /^(neutral|accent)-(\d+)$/;

// 변수 이름 -> 비교용 키. 원시와 밝게는 이름 그대로, 어둡게는 앞에 dark/ (이름이 겹치므로)
export const keyOf = (kind, name) => (kind === "dark" ? `dark/${name}` : name);

/** dials -> { name, lang, collections: [{ kind, name, mode, variables: [{ name, css, type, value, alias?, scopes }] }] } */
export function toFigmaSpec(dials, name, lang = "ko") {
  const { index } = buildTokens(dials);
  const label = LABEL[lang === "en" ? "en" : "ko"];
  const shared = new Map(index.filter((i) => i.value !== undefined).map((i) => [i.name, i.value]));
  const px = (k) => parseFloat(shared.get(k));
  const num = (css, n, scopes) => ({ name: n, css: `--${css}`, type: "FLOAT", value: px(css), scopes });

  const prim = [];
  for (const [css, value] of shared) {
    const m = RAMP_RE.exec(css);
    if (m) prim.push({ name: `color/${m[1]}/${m[2]}`, css: `--${css}`, type: "COLOR", value, scopes: [] }); // 원시는 속성 목록에 띄우지 않고 시맨틱의 별칭으로만 씀
  }
  for (const css of [...shared.keys()].filter((k) => /^space-\d+$/.test(k))) prim.push(num(css, `size/space/${css.slice(6)}`, ["GAP"]));
  for (const css of ["radius-1", "radius-2", "radius-3", "radius-4"]) prim.push(num(css, `size/radius/${css.slice(7)}`, ["CORNER_RADIUS"]));
  prim.push(num("radius-full", "size/radius/full", ["CORNER_RADIUS"]), num("panel-radius", "size/radius/panel", ["CORNER_RADIUS"]));
  for (const css of [...shared.keys()].filter((k) => k.startsWith("text-"))) prim.push(num(css, `size/text/${css.slice(5)}`, ["FONT_SIZE"]));
  prim.push(num("control-h", "size/control-h", ["WIDTH_HEIGHT"]));

  // 램프와 같은 값이면 그 램프 변수의 별칭으로 둔다
  const rampByHex = new Map();
  for (const v of prim) if (v.type === "COLOR" && !rampByHex.has(v.value)) rampByHex.set(v.value, v.name);
  const semantic = (mode) =>
    index
      .filter((i) => i.group === "color" && HEX.test(i[mode] ?? ""))
      .map((i) => {
        const group = i.name.split("-")[0];
        const v = { name: `${group}/${i.name.slice(group.length + 1)}`, css: `--${i.name}`, type: "COLOR", value: i[mode], scopes: SEMANTIC_SCOPES[group] ?? [ALL] };
        if (rampByHex.has(v.value)) v.alias = rampByHex.get(v.value);
        return v;
      });

  const make = (kind, variables) => ({ kind, name: `${name} ${label[kind]}`, mode: label[kind], variables });
  return { name, lang: lang === "en" ? "en" : "ko", collections: [make("prim", prim), make("light", semantic("light")), make("dark", semantic("dark"))] };
}

/** spec -> { 비교용 키: 값 }. 값은 색이면 #rrggbb, 아니면 숫자 */
export function flattenSpec(spec) {
  const out = {};
  for (const c of spec.collections) for (const v of c.variables) out[keyOf(c.kind, v.name)] = v.value;
  return out;
}

const fn = (body) => `// 웨지 생성. Figma MCP 의 use_figma 에 코드로 그대로 붙여 실행(async 본문)\n${body}\n`;

/** Figma 에서 실행할 JS(async 함수 본문). 컬렉션과 변수를 만들거나 값만 갱신(멱등). 개수를 돌려줌 */
export function figmaPushScript(spec) {
  const slim = { collections: spec.collections.map((c) => ({ kind: c.kind, name: c.name, mode: c.mode, variables: c.variables.map(({ name, css, type, value, alias, scopes }) => ({ name, css, type, value, alias, scopes })) })) };
  return fn(`const spec = ${JSON.stringify(slim)};
const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const vars = await figma.variables.getLocalVariablesAsync();
const prim = {};
const done = { collections: 0, created: 0, updated: 0, variables: 0 };
for (const c of spec.collections) {
  let col = cols.find((x) => x.name === c.name);
  if (!col) { col = figma.variables.createVariableCollection(c.name); done.collections++; }
  col.renameMode(col.modes[0].modeId, c.mode);
  const modeId = col.modes[0].modeId;
  const own = vars.filter((v) => v.variableCollectionId === col.id);
  for (const d of c.variables) {
    let v = own.find((x) => x.name === d.name);
    if (v) done.updated++;
    else { v = figma.variables.createVariable(d.name, col, d.type); done.created++; }
    v.scopes = d.scopes;
    v.setVariableCodeSyntax("WEB", "var(" + d.css + ")");
    const target = d.alias && prim[d.alias];
    v.setValueForMode(modeId, target ? figma.variables.createVariableAlias(target) : d.type === "COLOR" ? rgb(d.value) : d.value);
    if (c.kind === "prim") prim[d.name] = v;
    done.variables++;
  }
}
return done;`);
}

/** Figma 에서 실행할 JS. 그 이름의 컬렉션 셋 값을 { 키: 값 } 으로 돌려줌(색 #rrggbb, 별칭은 따라가 값으로) */
export function figmaPullScript(name) {
  return fn(`const name = ${JSON.stringify(name)};
const SUFFIX = ${JSON.stringify(SUFFIX)};
const hex = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const vars = await figma.variables.getLocalVariablesAsync();
const byId = {};
for (const v of vars) byId[v.id] = v;
const plain = (v, modeId, depth) => {
  const val = v.valuesByMode[modeId] ?? Object.values(v.valuesByMode)[0];
  if (val && val.type === "VARIABLE_ALIAS") return depth < 8 && byId[val.id] ? plain(byId[val.id], Object.keys(byId[val.id].valuesByMode)[0], depth + 1) : undefined;
  return typeof val === "number" ? Math.round(val * 100) / 100 : val && typeof val === "object" ? hex(val) : val;
};
const out = {};
for (const col of cols) {
  if (!col.name.startsWith(name + " ")) continue;
  const kind = SUFFIX[col.name.slice(name.length + 1)];
  if (!kind) continue;
  for (const id of col.variableIds) {
    const v = byId[id];
    if (!v) continue;
    const val = plain(v, col.modes[0].modeId, 0);
    if (val !== undefined) out[kind === "dark" ? "dark/" + v.name : v.name] = val;
  }
}
return out;`);
}

/** use_figma 결과 글(JSON, { result: {...} } 로 감싼 것도 허용) -> { 키: 값 }. 아니면 Error */
export function parseFigmaResult(text) {
  let data = JSON.parse(text);
  for (let i = 0; i < 3 && data && typeof data === "object" && !Array.isArray(data); i++) {
    const keys = Object.keys(data);
    if (keys.some((k) => k.includes("/"))) return data;
    if (keys.length === 1 && data[keys[0]] && typeof data[keys[0]] === "object") data = data[keys[0]];
    else break;
  }
  throw new Error("pull 결과가 아님(키가 group/name 꼴이어야 함)");
}

const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// 같은 종류 값 둘의 거리: 숫자는 차이, 색은 RGB 거리 제곱
const dist = (a, b) => {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b);
  if (HEX.test(a) && HEX.test(b)) return rgbOf(a).reduce((s, v, i) => s + (v - rgbOf(b)[i]) ** 2, 0);
  return a === b ? 0 : Infinity;
};
const same = (a, b) => dist(a, b) < 0.011;

const withDial = (base, dial, v) => ({ ...base, [dial]: v });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// 다이얼 하나를 되찾는 방법: 그 다이얼이 만드는 키들만 보고, 후보를 하나씩 엔진에 돌려 가장 가까운 것을 고름
const FIT = {
  radius: { keys: (k) => /^size\/radius\/(1|2|3|4|panel)$/.test(k), candidates: range(0, 24) },
  scale: { keys: (k) => k.startsWith("size/text/"), candidates: range(80, 130) },
  density: { keys: (k) => k === "size/control-h", candidates: ["compact", "regular", "airy"] },
  neutral: { keys: (k) => k.startsWith("color/neutral/"), candidates: ["cool", "neutral", "warm"] },
};

/**
 * Figma 에서 읽은 값 -> 다이얼. base(지금 다이얼) 에서 출발해 바뀐 것만 갱신.
 * 역산 규칙:
 * - brand: 첫 번째로 바뀐 것을 채택. (1) 원시 color/accent/500 (엔진에서 t=0 인 단계라 브랜드 그대로)
 *   (2) 시맨틱 accent/default 밝게 (3) 어둡게. 시맨틱 색만 고친 경우도 브랜드로 받음(엔진이 대비를 다시 맞추므로
 *   받은 색이 이미 읽기 기준이면 그대로 쓰이고, 아니면 어둡게 밀려 쓰임). 램프의 다른 단계나 accent/soft 등만 고친 것은 무시
 * - secondary: 시맨틱 secondary/default 밝게, 어둡게 순으로 첫 번째로 바뀐 것을 채택(램프가 없어 시맨틱 색이 기준)
 * - radius: size/radius 1~4, panel 을 0~24 후보에 하나씩 돌려 가장 가까운 정수
 * - scale: size/text 크기들을 80~130 후보 배율에 돌려 가장 가까운 정수(반올림 때문에 한 단계 크기만으로는 모호)
 * - density: size/control-h 에 가장 가까운 compact, regular, airy
 * - neutral: color/neutral 램프를 cool, neutral, warm 으로 만든 램프와 비교해 가장 가까운 것
 * - 어떤 다이얼의 키가 하나도 바뀌지 않았거나 읽은 값에 없으면 base 값 유지(동점도 base 우선)
 */
export function dialsFromFigma(values, base) {
  const expected = flattenSpec(toFigmaSpec(base, "x"));
  const changed = (k) => values[k] !== undefined && expected[k] !== undefined && !same(values[k], expected[k]);
  const next = { ...base };

  for (const k of ["color/accent/500", "accent/default", "dark/accent/default"]) {
    if (changed(k) && HEX.test(String(values[k]).toLowerCase())) {
      next.brand = String(values[k]).toLowerCase();
      break;
    }
  }

  for (const [dial, { keys, candidates }] of Object.entries(FIT)) {
    // 고친 변수만 맞춤에 씀. 디자이너는 보통 하나(예: radius/2)만 고치므로,
    // 고치지 않은 단계까지 넣으면 원래 값이 계속 가장 가깝게 나옴(12-07 실제 Figma 왕복에서 확인)
    const ks = Object.keys(expected).filter(keys).filter(changed);
    if (!ks.length) continue;
    let best = base[dial];
    let bestScore = Infinity;
    for (const c of [base[dial], ...candidates]) {
      const exp = flattenSpec(toFigmaSpec(withDial(base, dial, c), "x"));
      const score = ks.reduce((s, k) => s + (values[k] === undefined ? 0 : dist(values[k], exp[k])), 0);
      if (score < bestScore) [best, bestScore] = [c, score];
    }
    next[dial] = best;
  }
  // 보조 색을 안 정한 상태(브랜드를 따라감)에서 브랜드만 고치면 보조 변수도 같이 바뀌어 오므로, 새 브랜드가 만드는 값과 같으면 무시
  const followed = flattenSpec(toFigmaSpec(next, "x"));
  for (const k of ["secondary/default", "dark/secondary/default"]) {
    if (changed(k) && !same(values[k], followed[k]) && HEX.test(String(values[k]).toLowerCase())) {
      next.secondary = String(values[k]).toLowerCase();
      break;
    }
  }
  return next;
}

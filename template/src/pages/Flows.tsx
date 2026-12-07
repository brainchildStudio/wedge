import type { ComponentType } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { t } from "../copy";
import { brokenLinks, edges, screens } from "../screens";
import { Chip } from "../components";
import { ScaledFrame } from "./screens/ScaledFrame";
import "./flows-page.css";

// 노드 칸과 간격(단위 없는 숫자, 그림 좌표). 칸 안 모양은 CSS 가 정함
const NW = 120;
const NH = 224;
const GX = 168;
const GY = 40;
const PAD = 32;
const ZOOM_MIN = 0.4;
const FIT_MIN = 0.4;
const DOCK = 96; // 아래 알약 막대가 차지하는 높이(그림 좌표 밖 여백 포함)
const ZOOM_MAX = 1.5;

type Link = { from: string; to: string; when?: string };
type Placed = { id: string; name: string; col: number; row: number; x: number; y: number; Component: ComponentType; start: boolean; lone: boolean };
type Path = { key: string; d: string; lx: number; ly: number; from: string; to: string; when?: string; back: boolean };

const bezierMid = (p: number[][]) => ({
  x: (p[0][0] + 3 * p[1][0] + 3 * p[2][0] + p[3][0]) / 8,
  y: (p[0][1] + 3 * p[1][1] + 3 * p[2][1] + p[3][1]) / 8,
});
const spread = (i: number, n: number, step: number) => (i - (n - 1) / 2) * step;

const HOME_IDS = ["home", "index", "start", "main", "example"];
type Mode = "fwd" | "top" | "bottom" | "side";

// 시작 화면(들어오는 갈래가 없는 화면, 없으면 home 류 id 나 들어오는 갈래가 가장 적은 화면)에서 BFS 로 열을 나누고, 열 안은 찾은 순서대로 쌓음
function layout(list: Link[]) {
  const ids = screens.map((s) => s.meta.id);
  const indeg = (id: string) => list.filter((e) => e.to === id && e.from !== id).length;
  let starts = ids.filter((id) => !indeg(id));
  if (!starts.length && ids.length) {
    const home = HOME_IDS.find((id) => ids.includes(id));
    starts = [home ?? [...ids].sort((p, q) => indeg(p) - indeg(q))[0]];
  }
  const depth = new Map<string, number>();
  const order: string[] = [];
  const queue = [...starts];
  starts.forEach((id) => depth.set(id, 0));
  while (queue.length) {
    const id = queue.shift() as string;
    order.push(id);
    for (const e of list) {
      if (e.from === id && !depth.has(e.to)) {
        depth.set(e.to, (depth.get(id) ?? 0) + 1);
        queue.push(e.to);
      }
    }
  }
  // 어디서도 닿지 않는 화면은 마지막 열 오른쪽에
  const reached = Math.max(-1, ...depth.values());
  const lone = ids.filter((id) => !depth.has(id));
  lone.forEach((id) => {
    depth.set(id, reached + 1);
    order.push(id);
  });
  const cols = new Map<number, number>();
  const raw = order.map((id) => {
    const col = depth.get(id) ?? 0;
    const row = cols.get(col) ?? 0;
    cols.set(col, row + 1);
    return { id, col, row };
  });
  const tallest = Math.max(1, ...cols.values());
  const maxCol = Math.max(0, ...raw.map((r) => r.col));
  const modes = backModes(list, raw);
  const topN = [...modes.values()].filter((m) => m === "top").length;
  const botN = [...modes.values()].filter((m) => m === "bottom").length;
  const top = PAD + (topN ? 44 + 26 * topN : 0);
  const placed: Placed[] = raw.map(({ id, col, row }) => {
    const s = screens.find((x) => x.meta.id === id)!;
    const offset = ((tallest - (cols.get(col) ?? 1)) * (NH + GY)) / 2;
    return {
      id,
      name: s.meta.name,
      col,
      row,
      x: PAD + col * (NW + GX),
      y: top + offset + row * (NH + GY),
      Component: s.Component,
      start: starts.includes(id) && starts.length < ids.length,
      lone: lone.includes(id),
    };
  });
  const width = PAD * 2 + (maxCol + 1) * NW + maxCol * GX;
  const bodyBottom = top + tallest * NH + (tallest - 1) * GY;
  const height = bodyBottom + (botN ? 44 + 26 * botN : 0) + PAD;
  return { placed, width, height, bodyBottom };
}

// 앞으로 가는 갈래는 옆면끼리, 되돌아가는 갈래는 맨 윗줄끼리 위 호, 맨 아랫줄끼리 아래 호, 나머지는 옆면을 거꾸로 잇는 곡선
function backModes(list: Link[], raw: { id: string; col: number; row: number }[]) {
  const at = new Map(raw.map((r) => [r.id, r]));
  const colRows = new Map<number, number>();
  raw.forEach((r) => colRows.set(r.col, Math.max(colRows.get(r.col) ?? 0, r.row + 1)));
  const modes = new Map<Link, Mode>();
  for (const e of list) {
    const a = at.get(e.from);
    const b = at.get(e.to);
    if (!a || !b) continue;
    if (b.col > a.col) modes.set(e, "fwd");
    else if (a.row === 0 && b.row === 0) modes.set(e, "top");
    else if (a.row === (colRows.get(a.col) ?? 1) - 1 && b.row === (colRows.get(b.col) ?? 1) - 1) modes.set(e, "bottom");
    else modes.set(e, "side");
  }
  return modes;
}

function route(list: Link[], placed: Placed[], bodyBottom: number): Path[] {
  const at = new Map(placed.map((p) => [p.id, p]));
  const modes = backModes(list, placed);
  const of = (m: Mode) => list.filter((e) => modes.get(e) === m);
  const fwd = of("fwd");
  const mid = NH * 0.42;
  const count = (arr: Link[], key: "from" | "to") => {
    const m = new Map<string, number>();
    arr.forEach((e) => m.set(e[key], (m.get(e[key]) ?? 0) + 1));
    return m;
  };
  const slot = (n: Map<string, number>, seen: Map<string, number>, id: string, step: number) => {
    const i = seen.get(id) ?? 0;
    seen.set(id, i + 1);
    return spread(i, n.get(id) ?? 1, step);
  };
  const paths: Path[] = [];
  const mk = (key: string, e: Link, pts: number[][], back: boolean) => {
    const m = bezierMid(pts);
    paths.push({ key, d: `M${pts[0]} C${pts[1]} ${pts[2]} ${pts[3]}`, lx: m.x, ly: m.y, from: e.from, to: e.to, when: e.when, back });
  };

  const fo = count(fwd, "from");
  const fi = count(fwd, "to");
  const foAt = new Map<string, number>();
  const fiAt = new Map<string, number>();
  fwd.forEach((e, i) => {
    const a = at.get(e.from)!;
    const b = at.get(e.to)!;
    const p0 = [a.x + NW, a.y + mid + slot(fo, foAt, e.from, 18)];
    const p3 = [b.x, b.y + mid + slot(fi, fiAt, e.to, 18)];
    const k = Math.max(48, (p3[0] - p0[0]) * 0.5);
    mk(`f${i}`, e, [p0, [p0[0] + k, p0[1]], [p3[0] - k, p3[1]], p3], false);
  });

  // 위 호와 아래 호: 가까운 것부터 안쪽, 먼 것은 바깥쪽 층
  (["top", "bottom"] as const).forEach((mode) => {
    const arr = of(mode)
      .map((e) => ({ e, span: Math.abs(at.get(e.to)!.col - at.get(e.from)!.col) }))
      .sort((p, q) => p.span - q.span);
    const list2 = arr.map((x) => x.e);
    const o = count(list2, "from");
    const n = count(list2, "to");
    const oAt = new Map<string, number>();
    const nAt = new Map<string, number>();
    arr.forEach(({ e }, rank) => {
      const a = at.get(e.from)!;
      const b = at.get(e.to)!;
      const same = a.id === b.id ? 20 : 0;
      const x0 = a.x + NW / 2 + slot(o, oAt, e.from, 16) + same;
      const x3 = b.x + NW / 2 + slot(n, nAt, e.to, 16) - same;
      const rise = 44 + 26 * rank;
      if (mode === "top") {
        const c = Math.min(...placed.map((p) => p.y)) - rise;
        mk(`t${rank}`, e, [[x0, a.y], [x0, c], [x3, c], [x3, b.y]], true);
      } else {
        const c = bodyBottom + rise;
        mk(`u${rank}`, e, [[x0, a.y + NH], [x0, c], [x3, c], [x3, b.y + NH]], true);
      }
    });
  });

  // 옆면을 거꾸로 잇는 곡선(윗줄도 아랫줄도 아닌 노드끼리)
  const sides = of("side");
  const so = count(sides, "from");
  const si = count(sides, "to");
  const soAt = new Map<string, number>();
  const siAt = new Map<string, number>();
  sides.forEach((e, i) => {
    const a = at.get(e.from)!;
    const b = at.get(e.to)!;
    const p0 = [a.x, a.y + mid + 40 + slot(so, soAt, e.from, 18)];
    const p3 = [b.x + NW, b.y + mid + 40 + slot(si, siAt, e.to, 18)];
    const k = Math.max(48, Math.abs(p0[0] - p3[0]) * 0.5);
    mk(`s${i}`, e, [p0, [p0[0] - k, p0[1]], [p3[0] + k, p3[1]], p3], true);
  });
  return paths;
}

const nameOf = (id: string) => screens.find((s) => s.meta.id === id)?.meta.name ?? id;

export default function Flows() {
  const h = t.flows;
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [fit, setFit] = useState(1);
  const [hot, setHot] = useState<string | null>(null);

  const { placed, width, height, bodyBottom } = useMemo(() => layout(edges), []);
  const paths = useMemo(() => route(edges, placed, bodyBottom), [placed, bodyBottom]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setFit(Math.max(FIT_MIN, Math.min(1, (el.clientWidth - 32) / width, (el.clientHeight - 32 - DOCK) / height)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  const z = zoom ?? fit;
  const bump = (d: number) => setZoom(Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z + d)) * 100) / 100);
  useEffect(() => {
    if (zoom !== null && Math.abs(zoom - fit) < 0.005) setZoom(null);
  }, [zoom, fit]);

  const open = (id: string) => `#/screens/${id}`;
  const isHot = (p: { from: string; to: string }) => hot === p.from || hot === p.to;

  return (
    <div className="fl panel">
      <header className="fl-head">
        <div>
          <h1 className="fl-title">{h.title}</h1>
          <p className="lead fl-lead">{h.lead}</p>
        </div>
        <span className="fl-count">{h.counts(screens.length, edges.length)}</span>
      </header>

      {brokenLinks.length > 0 && (
        <aside className="fl-warn" role="alert" aria-label={h.broken}>
          <strong className="fl-warn-title">{h.broken}</strong>
          <ul className="fl-warn-list">
            {brokenLinks.map((e, i) => (
              <li key={`${e.from}-${e.to}-${i}`}>
                <b>{nameOf(e.from)}</b> <code>{e.from}</code> {h.brokenAt}: <code>{e.to}</code>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* 폰 폭: 그림 대신 화면별 세로 목록 */}
      <ul className="fl-rows" aria-label={h.listLabel}>
        {placed.map((n) => screens.find((x) => x.meta.id === n.id)!).map((s) => {
          const own = edges.filter((e) => e.from === s.meta.id);
          const bad = brokenLinks.filter((e) => e.from === s.meta.id);
          return (
            <li key={s.meta.id} className="fl-row">
              <a className="fl-row-name" href={open(s.meta.id)}>
                <b>{s.meta.name}</b>
                <code>{s.meta.id}</code>
              </a>
              <ul className="fl-row-next">
                {own.map((e, i) => (
                  <li key={i}>
                    <span aria-hidden="true">{"->"}</span>
                    <a href={open(e.to)}>{nameOf(e.to)}</a>
                    <span className="fl-when">{e.when ?? h.always}</span>
                  </li>
                ))}
                {bad.map((e, i) => (
                  <li key={`b${i}`} className="fl-row-bad">
                    <span aria-hidden="true">{"->"}</span>
                    <code>{e.to}</code>
                  </li>
                ))}
                {!own.length && !bad.length && <li className="hint">{h.none}</li>}
              </ul>
            </li>
          );
        })}
      </ul>

      <section className="fl-stage" aria-label={h.stage}>
        <div ref={stage} className="fl-canvas" data-scroll tabIndex={0}>
          <div className="fl-size" style={{ width: width * z, height: height * z }}>
            <div className="fl-world" style={{ width, height, transform: `scale(${z})` }}>
              <svg className="fl-svg" width={width} height={height} aria-hidden="true">
                <defs>
                  <marker id="fl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto">
                    <path className="fl-tip" d="M1 1 L9 5 L1 9 Z" />
                  </marker>
                  <marker id="fl-arrow-hot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto">
                    <path className="fl-tip fl-tip-hot" d="M1 1 L9 5 L1 9 Z" />
                  </marker>
                </defs>
                {paths.map((p) => (
                  <path
                    key={p.key}
                    d={p.d}
                    className="fl-line"
                    data-back={p.back || undefined}
                    data-hot={isHot(p) || undefined}
                    data-dim={(hot && !isHot(p)) || undefined}
                    markerEnd={isHot(p) ? "url(#fl-arrow-hot)" : "url(#fl-arrow)"}
                  />
                ))}
              </svg>
              {paths.map((p) =>
                p.when ? (
                  <span
                    key={`l${p.key}`}
                    className="fl-label"
                    data-back={p.back || undefined}
                    data-hot={isHot(p) || undefined}
                    data-dim={(hot && !isHot(p)) || undefined}
                    style={{ left: p.lx, top: p.ly }}
                  >
                    {p.back && <i className="fl-back" aria-label={h.back} />}
                    {p.when}
                  </span>
                ) : null,
              )}
              {placed.map((n) => {
                const Thumb = n.Component;
                return (
                  <a
                    key={n.id}
                    className="fl-node"
                    href={open(n.id)}
                    data-start={n.start || undefined}
                    data-lone={n.lone || undefined}
                    style={{ left: n.x, top: n.y, width: NW, height: NH }}
                    aria-label={`${h.open}: ${n.name}`}
                    onMouseEnter={() => setHot(n.id)}
                    onMouseLeave={() => setHot(null)}
                    onFocus={() => setHot(n.id)}
                    onBlur={() => setHot(null)}
                  >
                    <span className="fl-thumb">
                      <ScaledFrame kind="phone" inert>
                        <Thumb />
                      </ScaledFrame>
                    </span>
                    <span className="fl-node-name" title={n.name}>{n.name}</span>
                    <code className="fl-node-id">{n.id}</code>
                    {n.start && <span className="fl-badge">{h.start}</span>}
                    {n.lone && <span className="fl-badge fl-badge-lone">{h.detached}</span>}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
        <div className="fl-dock">
          <div className="pill" role="group" aria-label={h.stage}>
            <Chip onClick={() => bump(-0.1)} disabled={z <= ZOOM_MIN} aria-label={h.zoomOut}>-</Chip>
            <span className="pill-text">{Math.round(z * 100)}%</span>
            <Chip onClick={() => bump(0.1)} disabled={z >= ZOOM_MAX} aria-label={h.zoomIn}>+</Chip>
            <i className="pill-sep" aria-hidden="true" />
            <Chip selected={zoom === null} onClick={() => setZoom(null)}>{h.fit}</Chip>
          </div>
        </div>
      </section>
    </div>
  );
}

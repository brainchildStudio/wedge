import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { buildTokens, type Dials } from "../../scripts/tokens-engine.mjs";
import { t } from "../copy";
import { dials as initial } from "../dials";
import { useTheme } from "../useTheme";
import { Button, Chip } from "../components";
import "./tokens.css";

const c = t.tokens;
const cc = t.components;

type Entry = { name: string; group: string; light?: string; dark?: string; value?: string };
type Mode = "light" | "dark";
type Kind = "fill" | "text" | "line" | "on";
type Role = "surface" | "text" | "line" | "accent" | "secondary" | "danger";
type Row = { name: string; kind: Kind; on?: string };

// 역할별 묶음. fill 은 값이 바탕, text 는 값이 글자, line 은 값이 선, on 은 값이 강조 바탕 위 글자
const ROLES: { id: Role; rows: Row[] }[] = [
  { id: "surface", rows: [{ name: "surface-floor", kind: "fill" }, { name: "surface-canvas", kind: "fill" }, { name: "surface-raised", kind: "fill" }, { name: "surface-sunken", kind: "fill" }] },
  { id: "text", rows: [{ name: "text-default", kind: "text" }, { name: "text-muted", kind: "text" }, { name: "accent-text", kind: "text" }, { name: "secondary-text", kind: "text" }, { name: "danger-text", kind: "text" }] },
  { id: "line", rows: [{ name: "border-default", kind: "line" }, { name: "border-strong", kind: "line" }, { name: "accent-mark", kind: "line" }, { name: "focus-ring", kind: "line" }] },
  { id: "accent", rows: [{ name: "accent-default", kind: "fill", on: "accent-on" }, { name: "accent-soft", kind: "fill" }, { name: "accent-on", kind: "on", on: "accent-default" }] },
  { id: "secondary", rows: [{ name: "secondary-default", kind: "fill", on: "secondary-on" }, { name: "secondary-soft", kind: "fill" }, { name: "secondary-on", kind: "on", on: "secondary-default" }] },
  { id: "danger", rows: [{ name: "danger-default", kind: "fill", on: "danger-on" }, { name: "danger-soft", kind: "fill" }, { name: "danger-on", kind: "on", on: "danger-default" }] },
];

const CONTRAST: { id: keyof typeof c.color.contrast.rows; light: string; dark: string }[] = [
  { id: "text", light: "light", dark: "dark" },
  { id: "muted", light: "lightMuted", dark: "darkMuted" },
  { id: "accent", light: "lightAccent", dark: "darkAccent" },
  { id: "secondary", light: "lightSecondary", dark: "darkSecondary" },
  { id: "secondaryText", light: "lightSecondaryText", dark: "darkSecondaryText" },
  { id: "danger", light: "lightDanger", dark: "darkDanger" },
  { id: "dangerText", light: "lightDangerText", dark: "darkDangerText" },
];

const NAV = ["color", "type", "space", "shape"] as const;

export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 보안 없는 주소에서는 임시 입력칸으로 복사
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
};

function useCopy() {
  const [done, setDone] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async (key: string, text: string) => {
    const ok = await copyText(text);
    setFail(!ok);
    setDone(ok ? key : null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setDone(null); setFail(false); }, 1600);
  };
  return { done, fail, copy };
}

type CopyApi = ReturnType<typeof useCopy>;

const style = (v: Record<string, string>) => v as CSSProperties;

function VarName({ name, api }: { name: string; api: CopyApi }) {
  const key = `--${name}`;
  const ok = api.done === key;
  return (
    <button type="button" className="tk-var" onClick={() => api.copy(key, key)} aria-label={`${c.copyName}: ${key}`} data-done={ok || undefined}>
      <code>{key}</code>
      <span className="tk-var-tip" aria-hidden="true">{ok ? c.copied : ""}</span>
    </button>
  );
}

function Tile({ row, mode, val }: { row: Row; mode: Mode; val: (n: string, m: Mode) => string }) {
  const own = val(row.name, mode);
  const raised = val("surface-raised", mode);
  const text = val("text-default", mode);
  let bg = own;
  let fg = text;
  if (row.kind === "fill") fg = row.on ? val(row.on, mode) : text;
  if (row.kind === "text") { bg = raised; fg = own; }
  if (row.kind === "line") { bg = raised; fg = text; }
  if (row.kind === "on") { bg = val(row.on!, mode); fg = own; }
  return (
    <div className="tk-tile" style={style({ "--tk-bg": bg, "--tk-fg": fg, "--tk-line": own, "--tk-edge": val("border-default", mode) })}>
      {row.kind === "line" ? <i className="tk-tile-line" /> : <b>{c.sample}</b>}
      <small>{own}</small>
    </div>
  );
}

export default function Tokens() {
  const [d, setD] = useState<Dials>(initial);
  const [playing, setPlaying] = useState(false);
  const api = useCopy();
  const theme = useTheme();
  const built = useMemo(() => buildTokens(d), [d]);
  const idx = built.index as Entry[];

  // 다이얼 미리보기: .tk-scope 안에서만 값을 바꾸는 토큰 CSS 를 얹고, 페이지를 떠나면 걷어냄
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = buildTokens(d, ".tk-scope").css;
    document.head.append(el);
    return () => el.remove();
  }, [d]);

  const by = useMemo(() => new Map(idx.map((r) => [r.name, r])), [idx]);
  const val = (n: string, m: Mode) => by.get(n)?.[m] ?? "";
  const group = (g: string) => idx.filter((r) => r.group === g);
  const ramp = (prefix: string) => idx.filter((r) => r.group === "ramp" && r.name.startsWith(prefix));

  const set = <K extends keyof Dials>(k: K, v: Dials[K]) => setD((p) => ({ ...p, [k]: v }));
  const json = JSON.stringify({ dials: d }, null, 2);
  const same = JSON.stringify(d) === JSON.stringify(initial);
  const go = (id: string) => document.getElementById(`tk-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const pick = (label: string, now: string, items: Record<string, string>, on: (v: string) => void) => (
    <div className="tk-field" role="group" aria-label={label}>
      <span className="tk-label">{label}</span>
      <div className="tk-seg">
        {Object.entries(items).map(([k, v]) => (
          <Chip key={k} selected={now === k} onClick={() => on(k)}>{v}</Chip>
        ))}
      </div>
    </div>
  );
  const slider = (label: string, v: number, min: number, max: number, step: number, on: (n: number) => void) => (
    <label className="tk-field">
      <span className="tk-label">{label}<output>{v}</output></span>
      <input className="tk-range" type="range" min={min} max={max} step={step} value={v} style={{ "--fill": `${((v - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => on(Number(e.target.value))} />
    </label>
  );

  return (
    <div className="tk">
      <div className="tk-body">
        <aside className="tk-panel panel" data-scroll aria-label={c.dials.title}>
          <div className="tk-panel-top">
            <h2>{c.dials.title}</h2>
            <Button variant="ghost" onClick={() => setD(initial)} disabled={same}>{c.dials.reset}</Button>
          </div>

          <label className="tk-brand">
            <input className="tk-brand-input" type="color" value={d.brand} onChange={(e) => set("brand", e.target.value)} aria-label={c.dials.brand} />
            <span className="tk-brand-face" style={style({ "--tk-bg": d.brand })} aria-hidden="true" />
            <span className="tk-brand-text">
              <span className="tk-label">{c.dials.brand}</span>
              <code>{d.brand}</code>
            </span>
          </label>

          <label className="tk-brand">
            <input className="tk-brand-input" type="color" value={d.secondary || d.brand} onChange={(e) => set("secondary", e.target.value)} aria-label={c.dials.secondary} />
            <span className="tk-brand-face" style={style({ "--tk-bg": d.secondary || d.brand })} aria-hidden="true" />
            <span className="tk-brand-text">
              <span className="tk-label">{c.dials.secondary}</span>
              <code>{d.secondary || d.brand}</code>
            </span>
          </label>

          <div className="tk-dials">
            {pick(c.dials.neutral, d.neutral, cc.neutral, (v) => set("neutral", v))}
            {slider(c.dials.radius, d.radius, 0, 24, 2, (n) => set("radius", n))}
            {slider(c.dials.scale, d.scale, 80, 130, 5, (n) => set("scale", n))}
            {pick(c.dials.density, d.density, cc.density, (v) => set("density", v))}
          </div>

          <div className="tk-live tk-scope" data-theme={theme} role="group" aria-label={c.dials.live}>
            <Button>{cc.sample.save}</Button>
            <Button variant="tonal">{cc.sample.save}</Button>
            <Chip selected>{cc.sample.chips[1]}</Chip>
            <i className="tk-live-box" aria-hidden="true" />
          </div>

          <div className="tk-out">
            <div className="tk-out-head">
              <h3>{c.json.title}</h3>
              <span className="tk-badge" data-changed={!same || undefined}>{same ? c.json.same : c.json.changed}</span>
            </div>
            <pre className="code tk-json">{json}</pre>
            <p className="hint">{c.json.note}</p>
            <Button variant={same ? "secondary" : "primary"} onClick={() => api.copy("json", json)}>
              {api.done === "json" ? c.copied : c.json.copy}
            </Button>
            <p className="hint" role="status">{api.fail ? c.copyFail : ""}</p>
          </div>

          <div className="tk-out">
            <h3>{c.export.title}</h3>
            <div className="tk-export">
              <Button variant="secondary" disabled>{c.export.css}</Button>
              <Button variant="secondary" disabled>{c.export.json}</Button>
            </div>
            <p className="hint">{c.export.soon}</p>
          </div>
        </aside>

        <div className="tk-main">
          <header className="tk-head panel">
            <div className="tk-head-text">
              <h1>{c.title}</h1>
              <p className="lead">{c.lead}</p>
            </div>
            <nav className="tk-nav" aria-label={c.title}>
              {NAV.map((k) => (
                <Chip key={k} onClick={() => go(k)}>{c.nav[k]}</Chip>
              ))}
            </nav>
          </header>

          <div className="tk-stage tk-scope panel" data-scroll data-theme={theme}>
            <section id="tk-color" className="tk-sec" aria-labelledby="tk-color-h">
              <h2 id="tk-color-h">{c.color.title}</h2>
              <p className="hint">{c.color.lead}</p>
              <div className="tk-roles">
                {ROLES.map((role) => (
                  <article key={role.id} className="tk-role">
                    <header>
                      <h3>{c.color.roles[role.id].name}</h3>
                      <p className="hint">{c.color.roles[role.id].note}</p>
                      <div className="tk-modes" aria-hidden="true"><span>{c.light}</span><span>{c.dark}</span></div>
                    </header>
                    {role.rows.map((row) => (
                      <div key={row.name} className="tk-pair">
                        <VarName name={row.name} api={api} />
                        <Tile row={row} mode="light" val={val} />
                        <Tile row={row} mode="dark" val={val} />
                      </div>
                    ))}
                  </article>
                ))}

                <article className="tk-role">
                  <header>
                    <h3>{c.color.contrast.title}</h3>
                    <p className="hint">{c.color.contrast.note}</p>
                    <div className="tk-modes tk-modes-ratio" aria-hidden="true"><span>{c.light}</span><span>{c.dark}</span></div>
                  </header>
                  {CONTRAST.map((r) => (
                    <div key={r.id} className="tk-ratio">
                      <span>{c.color.contrast.rows[r.id]}</span>
                      {([r.light, r.dark] as const).map((k, i) => {
                        const v = built.contrasts[k] ?? 0;
                        return (
                          <span key={k} className="tk-ratio-v" data-pass={v >= 4.5}>
                            <b>{v.toFixed(1)}</b>
                            <small>{v >= 4.5 ? c.color.contrast.pass : c.color.contrast.fail}</small>
                            <span className="sr-only">{i ? c.dark : c.light}</span>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </article>
              </div>

              <h3 className="tk-sub">{c.color.rampTitle}</h3>
              {(["neutral", "accent"] as const).map((p) => (
                <div key={p} className="tk-ramp-wrap">
                  <p className="hint">{p === "neutral" ? c.color.rampNeutral : c.color.rampBrand}</p>
                  <div className="tk-ramp">
                    {ramp(p).map((r) => {
                      const step = r.name.split("-")[1];
                      const key = `--${r.name}`;
                      return (
                        <button key={r.name} type="button" className="tk-step" onClick={() => api.copy(key, key)} aria-label={`${c.copyName}: ${key}`} data-done={api.done === key || undefined}>
                          <i style={style({ "--tk-bg": r.value ?? "" })} />
                          <small>{api.done === key ? c.copied : step}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            <section id="tk-type" className="tk-sec" aria-labelledby="tk-type-h">
              <h2 id="tk-type-h">{c.type.title}</h2>
              <p className="hint">{c.type.lead}</p>
              <div className="tk-list">
                {group("text").map((r) => (
                  <div key={r.name} className="tk-type-row">
                    <VarName name={r.name} api={api} />
                    <span className="tk-val">{r.value}</span>
                    <span className="tk-type-sample" style={style({ fontSize: `var(--${r.name})` })}>{c.type.sample}</span>
                  </div>
                ))}
              </div>
              <div className="tk-fonts">
                {group("font").map((r) => (
                  <div key={r.name} className="tk-font">
                    <VarName name={r.name} api={api} />
                    <small>{r.name === "font-mono" ? c.type.mono : c.type.sans}</small>
                    <p style={style({ fontFamily: `var(--${r.name})` })}>{r.name === "font-mono" ? c.type.monoSample : c.type.sample}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="tk-space" className="tk-sec" aria-labelledby="tk-space-h">
              <h2 id="tk-space-h">{c.space.title}</h2>
              <p className="hint">{c.space.lead}</p>
              <div className="tk-list">
                {group("space").map((r) => (
                  <div key={r.name} className="tk-space-row">
                    <VarName name={r.name} api={api} />
                    <span className="tk-val">{r.value}</span>
                    <span className="tk-bar-track"><i className="tk-bar" style={style({ width: `var(--${r.name})` })} /></span>
                  </div>
                ))}
              </div>
            </section>

            <section id="tk-shape" className="tk-sec" aria-labelledby="tk-shape-h">
              <h2 id="tk-shape-h">{c.shape.title}</h2>

              <h3 className="tk-sub">{c.shape.radius}</h3>
              <div className="tk-cards">
                {group("radius").map((r) => (
                  <div key={r.name} className="tk-shape">
                    <i className="tk-radius" style={style({ borderRadius: `var(--${r.name})` })} />
                    <VarName name={r.name} api={api} />
                    <span className="tk-val">{r.name === "radius-full" ? "full" : r.value}</span>
                  </div>
                ))}
              </div>

              <h3 className="tk-sub">{c.shape.shadow}</h3>
              <div className="tk-cards">
                {group("shadow").map((r) => (
                  <div key={r.name} className="tk-shape">
                    <i className="tk-shadow" style={style({ boxShadow: `var(--${r.name})` })} />
                    <VarName name={r.name} api={api} />
                  </div>
                ))}
              </div>

              <h3 className="tk-sub">{c.shape.stroke}</h3>
              <div className="tk-list">
                {group("stroke").map((r) => (
                  <div key={r.name} className="tk-space-row">
                    <VarName name={r.name} api={api} />
                    <span className="tk-val">{r.value}</span>
                    <span className="tk-bar-track"><i className="tk-stroke" style={style({ borderTopWidth: `var(--${r.name})` })} /></span>
                  </div>
                ))}
              </div>

              <h3 className="tk-sub">{c.shape.control}</h3>
              <div className="tk-space-row">
                <VarName name="control-h" api={api} />
                <span className="tk-val">{by.get("control-h")?.value}</span>
                <span className="tk-bar-track"><i className="tk-control" /></span>
              </div>

              <h3 className="tk-sub">{c.shape.motion}</h3>
              <div className="tk-space-row">
                <VarName name="motion-fast" api={api} />
                <span className="tk-val">{by.get("motion-fast")?.value}</span>
                <span className="tk-motion">
                  <span className="tk-bar-track"><i className="tk-dot" data-on={playing || undefined} /></span>
                  <Button variant="secondary" onClick={() => setPlaying((v) => !v)}>{c.shape.play}</Button>
                </span>
              </div>

              <h3 className="tk-sub">{c.shape.overlay}</h3>
              <div className="tk-space-row">
                <VarName name="overlay" api={api} />
                <span className="tk-val">{c.shape.overlayNote}</span>
                <span className="tk-bar-track tk-veil"><i /></span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { diffDials } from "../../scripts/tokens-engine.mjs";
import { dialsFromFigma, figmaPullScript, figmaPushScript, parseFigmaResult, toFigmaSpec } from "../../scripts/figma-engine.mjs";
import config from "../../studio.config.json";
import { t } from "../copy";
import { dials as initial } from "../dials";
import { Button } from "../components";
import { copyText } from "./Tokens";
import "./figma-page.css";

const h = t.figma;

function CopyButton({ text, label, variant, onCopied }: { text: string; label: string; variant?: "primary" | "secondary"; onCopied?: () => void }) {
  const [state, setState] = useState<"" | "ok" | "fail">("");
  const go = async () => {
    const ok = await copyText(text);
    if (ok) onCopied?.();
    setState(ok ? "ok" : "fail");
    window.setTimeout(() => setState(""), 1600);
  };
  return (
    <Button variant={variant} onClick={go}>
      {state === "ok" ? h.copied : state === "fail" ? h.copyFail : label}
    </Button>
  );
}

const isColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6,8}$/i.test(v);

type Variable = { name: string; type: string; value: number | string; alias?: string };
type Collection = { kind: "prim" | "light" | "dark"; name: string; variables: Variable[] };

// 견본: 원시는 색 둘과 숫자 셋, 시맨틱은 별칭이 걸린 색 셋(그룹이 겹치지 않게)
function samples(c: Collection): Variable[] {
  if (c.kind === "prim") {
    const pick = (n: string) => c.variables.find((v) => v.name === n);
    const named = ["color/accent/500", "color/neutral/900", "size/radius/2", "size/space/4", "size/text/md"].map(pick).filter(Boolean) as Variable[];
    return named.length === 5 ? named : c.variables.slice(0, 5);
  }
  const seen = new Set<string>();
  const out: Variable[] = [];
  for (const v of c.variables) {
    const g = v.name.split("/")[0];
    if (v.alias && !seen.has(g)) { seen.add(g); out.push(v); }
    if (out.length === 3) break;
  }
  return out.length ? out : c.variables.slice(0, 3);
}

function Val({ v }: { v: number | string }) {
  return (
    <span className="fg-val">
      {isColor(v) && <i className="fg-swatch" style={{ background: v }} aria-hidden="true" />}
      <span>{String(v)}</span>
    </span>
  );
}

function Step({ n, state, id, title, children }: { n: number; state: "done" | "now" | "todo"; id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="fg-card" data-state={state} aria-labelledby={`${id}-h`}>
      <header className="fg-card-head">
        <span className="fg-num" aria-hidden="true">{state === "done" ? "✓" : n}</span>
        <h2 id={`${id}-h`} className="fg-h">{title}</h2>
      </header>
      {children}
    </section>
  );
}

export default function Figma() {
  const [raw, setRaw] = useState("");
  const [pushed, setPushed] = useState(false);
  const [edited, setEdited] = useState(false);
  const spec = useMemo(() => toFigmaSpec(initial, config.name, config.lang), []);
  const pushScript = useMemo(() => figmaPushScript(spec), [spec]);
  const pushLines = useMemo(() => pushScript.split("\n"), [pushScript]);
  const total = spec.collections.reduce((s: number, c: Collection) => s + c.variables.length, 0);
  const result = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      const next = dialsFromFigma(parseFigmaResult(raw), initial);
      return { next, changes: diffDials(initial, next) };
    } catch {
      return "invalid" as const;
    }
  }, [raw]);

  const current = result && result !== "invalid" ? 3 : raw.trim() || edited ? 3 : pushed ? 2 : 1;
  const done = result && result !== "invalid";
  const stateOf = (n: number) => (n < current || (n === 3 && done) ? "done" : n === current ? "now" : "todo");
  const ids = ["fg-s1", "fg-s2", "fg-s3"];
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  const json = result && result !== "invalid" ? JSON.stringify({ dials: result.next }, null, 2) : "";

  return (
    <div className="fg panel" data-scroll>
      <header className="fg-head">
        <h1 className="fg-title">{h.title}</h1>
        <p className="lead fg-lead">{h.lead}</p>
      </header>
      <div className="fg-body">
        <ol className="fg-rail" aria-label={h.stepsTitle}>
          {h.steps.map((s, i) => {
            const st = stateOf(i + 1);
            return (
              <li key={s.title} className="fg-rail-item" data-state={st} aria-current={st === "now" ? "step" : undefined}>
                <button type="button" className="fg-rail-hit" onClick={() => jump(ids[i])}>
                  <span className="fg-num" aria-hidden="true">{st === "done" ? "✓" : i + 1}</span>
                  <span className="fg-rail-text">
                    <span className="fg-rail-title">{s.title}</span>
                    <span className="fg-rail-note">{s.note}</span>
                  </span>
                  <span className="fg-state">{h.state[st]}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="fg-grid">
          <Step n={1} id={ids[0]} state={stateOf(1)} title={h.push.title}>
            <p className="fg-note">{h.push.note}</p>
            <div className="fg-cols" aria-label={h.push.preview}>
              {(spec.collections as Collection[]).map((c) => (
                <article key={c.kind} className="fg-col" data-kind={c.kind}>
                  <header className="fg-col-head">
                    <h3 className="fg-col-name">{h.push.kinds[c.kind]}</h3>
                    <span className="fg-col-n">{h.push.vars(c.variables.length)}</span>
                  </header>
                  <ul className="fg-col-list">
                    {samples(c).map((v) => (
                      <li key={v.name} className="fg-var">
                        <span className="fg-var-name">{v.name}</span>
                        <Val v={v.value} />
                        {v.alias && <span className="fg-alias"><span className="fg-alias-tag">{h.push.alias}</span>{v.alias}</span>}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="fg-note fg-note-sm">{h.push.aliasNote}</p>
            <div className="fg-actions">
              <CopyButton text={pushScript} label={h.push.copy} onCopied={() => setPushed(true)} />
              <span className="fg-count">{h.push.count(spec.collections.length, total)}</span>
            </div>
            <details className="fg-fold">
              <summary>{h.push.script(pushLines.length)}</summary>
              <pre className="code fg-script" tabIndex={0}>{pushLines.slice(0, 8).join("\n")}{"\n..."}</pre>
            </details>
          </Step>

          <Step n={2} id={ids[1]} state={stateOf(2)} title={h.edit.title}>
            <p className="fg-note">{h.edit.note}</p>
            <div className="fg-actions">
              <Button variant="secondary" onClick={() => { setPushed(true); setEdited(true); jump(ids[2]); }}>{h.edit.done}</Button>
            </div>
          </Step>

          <Step n={3} id={ids[2]} state={stateOf(3)} title={h.pull.title}>
            <div className="fg-recv">
              <div className="fg-recv-in">
                <p className="fg-note">{h.pull.note}</p>
                <div className="fg-actions">
                  <CopyButton text={figmaPullScript(config.name)} label={h.pull.copy} variant="secondary" />
                </div>
                <label className="fg-label" htmlFor="fg-raw">{h.paste.label}</label>
                <textarea id="fg-raw" className="fg-raw" rows={8} value={raw} placeholder={h.paste.placeholder} spellCheck={false} aria-invalid={result === "invalid" || undefined} onChange={(e) => setRaw(e.target.value)} />
                <p className="fg-cli"><span>{h.pull.cli}</span> {h.pull.cliNote}<code>pnpm figma read figma/received.json --write</code></p>
              </div>
              <div className="fg-recv-out" aria-live="polite">
                <h3 className="fg-label fg-mono-h">{h.result.title}{done && result.changes.length > 0 && <span className="fg-badge">{h.result.count(result.changes.length)}</span>}</h3>
                {!result && <p className="fg-empty">{h.result.empty}</p>}
                {result === "invalid" && <p className="fg-bad" role="alert">{h.result.invalid}</p>}
                {done && result.changes.length === 0 && <p className="fg-empty" data-ok>{h.result.none}</p>}
                {done && result.changes.length > 0 && (
                  <>
                    <dl className="fg-diff">
                      {result.changes.map((c) => (
                        <div key={c.dial} className="fg-diff-row">
                          <dt>{c.dial}</dt>
                          <dd>
                            <span className="fg-from"><Val v={c.from as number | string} /></span>
                            <span className="fg-arrow" aria-hidden="true">{"→"}</span>
                            <span className="fg-to"><Val v={c.to as number | string} /></span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <p className="fg-note fg-note-sm">{h.result.jsonNote}</p>
                    <pre className="code fg-json" tabIndex={0} aria-label={h.result.json}>{json}</pre>
                    <div className="fg-actions"><CopyButton text={json + "\n"} label={h.result.copyJson} /></div>
                  </>
                )}
              </div>
            </div>
          </Step>
        </div>
      </div>
    </div>
  );
}

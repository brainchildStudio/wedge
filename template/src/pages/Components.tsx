import { useEffect, useState, type MouseEvent } from "react";
import { buildTokens, type Dials } from "../../scripts/tokens-engine.mjs";
import { t } from "../copy";
import { dials as initial } from "../dials";
import { Button, Select, Switch } from "../components";
import { DEMOS, MINIS } from "./components/demos";
import { GROUPS, IDS, USAGE, groupOf, tokensOf, type CompId } from "./components/meta";
import "./components-page.css";

const c = t.components;
const ui = c.ui;

// 고른 컴포넌트는 #/components/<id> 꼴이면 그것을, 아니면 ?component=<id> 를 읽음.
// 셸이 #/components/<id> 를 아직 못 알아봐서 지금은 ?component= 로 남김(App.tsx 의 current() 를 고치면 해시로 옮길 수 있음)
const read = (): CompId | null => {
  const tail = location.hash.split("/")[2];
  const q = new URLSearchParams(location.search).get("component");
  const id = (tail ?? q) as CompId | null;
  return id && (IDS as readonly string[]).includes(id) ? id : null;
};

const href = (id: CompId | null) => {
  const q = new URLSearchParams(location.search);
  if (id) q.set("component", id);
  else q.delete("component");
  const s = q.toString();
  return `${location.pathname}${s ? `?${s}` : ""}#/components`;
};

const range = (label: string, value: number, min: number, max: number, step: number, on: (v: number) => void) => (
  <label className="ui-field">
    <span className="ui-label">{label} {value}</span>
    <input className="dial-range" type="range" min={min} max={max} step={step} value={value} onChange={(e) => on(Number(e.target.value))} />
  </label>
);

function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(id);
  }, [done]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
    } catch {
      /* 클립보드를 못 쓰는 환경에서는 코드를 직접 선택해 복사 */
    }
  };
  return (
    <div className="cp-code">
      <div className="cp-code-bar">
        <span>tsx</span>
        <Button variant="ghost" onClick={copy}>{done ? ui.copied : ui.copy}</Button>
        <span className="sr-only" role="status">{done ? ui.copied : ""}</span>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}

function Detail({ id, go }: { id: CompId; go: (id: CompId | null) => (e: MouseEvent) => void }) {
  const Demo = DEMOS[id];
  const d = c.detail[id];
  const tokens = tokensOf(id);
  const at = IDS.indexOf(id);
  const prev = IDS[at - 1];
  const next = IDS[at + 1];
  return (
    <article className="cp-detail" aria-labelledby="cp-title">
      <header className="cp-head">
        <p className="cp-crumb"><a href={href(null)} onClick={go(null)}>{ui.crumb}</a><span aria-hidden="true"> / </span><span>{String(at + 1).padStart(2, "0")}</span></p>
        <h2 id="cp-title" className="cp-title">{c.sections[id].name}</h2>
        <p className="cp-desc">{d.desc}</p>
      </header>

      <section aria-labelledby="cp-samples">
        <h3 id="cp-samples" className="cp-h">{ui.samples}</h3>
        <div className="cp-stage"><Demo /></div>
      </section>

      <div className="cp-info">
        <section aria-labelledby="cp-usage" className="cp-usage">
          <h3 id="cp-usage" className="cp-h">{ui.usage}</h3>
          <CopyCode code={USAGE[id]} />
        </section>
        <section aria-labelledby="cp-tokens">
          <h3 id="cp-tokens" className="cp-h">{ui.tokens}</h3>
          <p className="hint cp-note">{ui.tokensNote}</p>
          <dl className="cp-tokens">
            {GROUPS.map((g) => {
              const list = tokens.filter((k) => groupOf(k) === g);
              return list.length ? (
                <div key={g} className="cp-token-group">
                  <dt>{ui.group[g]}</dt>
                  <dd>
                    {list.map((k) => (
                      <code key={k}>{g === "color" && <i className="cp-sw" style={{ background: `var(${k})` }} />}{k}</code>
                    ))}
                  </dd>
                </div>
              ) : null;
            })}
          </dl>
        </section>
        <section aria-labelledby="cp-a11y">
          <h3 id="cp-a11y" className="cp-h">{ui.a11y}</h3>
          <ul className="cp-a11y">{d.a11y.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>

      <nav className="cp-pager" aria-label={c.title}>
        {prev ? <a href={href(prev)} onClick={go(prev)} rel="prev"><small>{ui.prev}</small><span>{c.sections[prev].name}</span></a> : <span />}
        {next ? <a href={href(next)} onClick={go(next)} rel="next" data-end><small>{ui.next}</small><span>{c.sections[next].name}</span></a> : <span />}
      </nav>
    </article>
  );
}

function Overview({ go }: { go: (id: CompId | null) => (e: MouseEvent) => void }) {
  return (
    <section aria-labelledby="cp-all">
      <header className="cp-head">
        <h2 id="cp-all" className="cp-title">{ui.all}</h2>
        <p className="cp-desc">{ui.allLead}</p>
      </header>
      <ul className="cp-all">
        {IDS.map((id, i) => {
          const Mini = MINIS[id];
          return (
            <li key={id}>
              <a className="cp-tile" href={href(id)} onClick={go(id)}>
                <span className="cp-mini" aria-hidden="true"><span inert><Mini /></span></span>
                <span className="cp-tile-meta">
                  <span className="cp-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="cp-tile-name">{c.sections[id].name}</span>
                  <span className="cp-tile-note">{c.sections[id].note}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Components() {
  const [d, setD] = useState<Dials>(initial);
  const [dark, setDark] = useState(false);
  const [dials, setDials] = useState(false);
  const [id, setId] = useState<CompId | null>(read);

  // 다이얼 미리보기: 토큰 CSS 를 하나 더 얹고, 페이지를 떠나면 걷어냄
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = buildTokens(d).css;
    document.head.append(el);
    return () => el.remove();
  }, [d]);

  useEffect(() => {
    const on = () => setId(read());
    window.addEventListener("popstate", on);
    window.addEventListener("hashchange", on);
    return () => {
      window.removeEventListener("popstate", on);
      window.removeEventListener("hashchange", on);
    };
  }, []);

  const go = (next: CompId | null) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    history.pushState(null, "", href(next));
    setId(next);
    window.scrollTo({ top: 0 });
  };

  const set = <K extends keyof Dials>(k: K, v: Dials[K]) => setD((p) => ({ ...p, [k]: v }));

  return (
    <div className="cp">
      <header className="cp-top">
        <div>
          <h1>{c.title}</h1>
          <p className="lead">{c.lead}</p>
        </div>
        <button type="button" className="cp-dial-btn" aria-expanded={dials} aria-controls="cp-dials" onClick={() => setDials(!dials)}>
          <svg className="cp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          {dials ? ui.dialsClose : ui.dialsOpen}
        </button>
      </header>

      <div id="cp-dials" className="cp-dials" hidden={!dials}>
        <div className="dial-bar" role="group" aria-label={c.dials.title}>
          <label className="ui-field">
            <span className="ui-label">{c.dials.brand}</span>
            <input className="dial-color" type="color" value={d.brand} onChange={(e) => set("brand", e.target.value)} />
          </label>
          <Select label={c.dials.neutral} value={d.neutral} onChange={(e) => set("neutral", e.target.value)}
            options={Object.entries(c.neutral).map(([value, label]) => ({ value, label }))} />
          {range(c.dials.radius, d.radius, 0, 24, 2, (v) => set("radius", v))}
          {range(c.dials.scale, d.scale, 80, 130, 5, (v) => set("scale", v))}
          <Select label={c.dials.density} value={d.density} onChange={(e) => set("density", e.target.value)}
            options={Object.entries(c.density).map(([value, label]) => ({ value, label }))} />
          <Switch checked={dark} onChange={setDark}>{c.dials.dark}</Switch>
          <Button variant="ghost" onClick={() => { setD(initial); setDark(false); }}>{c.dials.reset}</Button>
        </div>
        <p className="hint">{c.previewNote}</p>
      </div>

      <div className="cp-body" data-theme={dark ? "dark" : undefined}>
        <nav className="cp-list" aria-label={ui.list}>
          <ul>
            <li>
              <a href={href(null)} onClick={go(null)} aria-current={id === null ? "page" : undefined}>
                <span className="cp-num" aria-hidden="true">+</span>
                <span>{ui.all}</span>
              </a>
            </li>
            {IDS.map((k, i) => (
              <li key={k}>
                <a href={href(k)} onClick={go(k)} aria-current={id === k ? "page" : undefined}>
                  <span className="cp-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span>{c.sections[k].name}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="cp-main">{id ? <Detail id={id} go={go} /> : <Overview go={go} />}</div>
      </div>
    </div>
  );
}

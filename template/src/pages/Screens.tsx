import { useEffect, useState } from "react";
import { t } from "../copy";
import { edges, screens } from "../screens";
import { buildRequest } from "../request";
import { Button, Chip, EmptyState, Input } from "../components";
import { FRAME_SIZE, ScaledFrame, type FrameKind } from "./screens/ScaledFrame";
import { copyText } from "./screens/copyText";
import "./screens-page.css";

// 고른 화면과 틀은 #/screens/<화면 id>/<pc> 로 보관(틀이 폰이면 뒤 조각 없음)
const readHash = () => {
  const [, , seg, f] = location.hash.split("?")[0].split("/");
  return { id: screens.some((s) => s.meta.id === seg) ? seg : (screens[0]?.meta.id ?? ""), frame: (f === "pc" ? "pc" : "phone") as FrameKind };
};
const hashOf = (id: string, frame: FrameKind) => `#/screens/${id}${frame === "pc" ? "/pc" : ""}`;

const TOKEN_LIMIT = 8;

export default function Screens() {
  const [{ id, frame }, setSel] = useState(readHash);
  const [ask, setAsk] = useState("");
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const [scale, setScale] = useState(0);
  const [allTokens, setAllTokens] = useState(false);
  const h = t.screens;

  useEffect(() => {
    const on = () => setSel(readHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const select = (next: string, f: FrameKind) => {
    location.hash = hashOf(next, f);
  };
  const pick = (next: string) => {
    select(next, frame);
    setAllTokens(false);
    setState("idle");
  };

  const current = screens.find((s) => s.meta.id === id);
  if (!current) {
    return (
      <>
        <h1>{h.title}</h1>
        <EmptyState title={h.empty.title} description={h.empty.body} />
      </>
    );
  }

  const { meta, file, Component, uses, tokens } = current;
  const request = buildRequest(id, ask);
  const nextScreens = edges.filter((e) => e.from === id).map((e) => screens.find((s) => s.meta.id === e.to)).filter((s) => !!s);
  const shownTokens = allTokens ? tokens : tokens.slice(0, TOKEN_LIMIT);
  const size = FRAME_SIZE[frame];

  const copy = async () => {
    setState((await copyText(request)) ? "done" : "fail");
    window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <div className="sp">
      <nav className="sp-list panel" data-scroll aria-label={h.listLabel}>
        <ul className="sp-thumbs" data-kind={frame}>
          {screens.map((s) => {
            const on = s.meta.id === id;
            const Thumb = s.Component;
            return (
              <li key={s.meta.id} className="sp-thumb" data-on={on || undefined}>
                <ScaledFrame key={frame} kind={frame} inert>
                  <Thumb />
                </ScaledFrame>
                <button type="button" className="sp-thumb-hit" aria-pressed={on} onClick={() => pick(s.meta.id)}>
                  <span className="sp-thumb-name">{s.meta.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="sp-stage panel" aria-label={h.stageLabel}>
        <header className="sp-head">
          <div>
            <h1 className="sp-title">{h.title}</h1>
            <p className="lead sp-lead">{h.lead}</p>
          </div>
          <code className="sp-path">{file}</code>
        </header>
        <div className="sp-canvas" data-kind={frame}>
          <ScaledFrame key={`${frame}-${id}`} kind={frame} onScale={setScale}>
            <Component />
          </ScaledFrame>
        </div>
        <div className="sp-dock">
          <div className="pill" role="group" aria-label={h.frameLabel}>
            {(["phone", "pc"] as const).map((f) => (
              <Chip key={f} selected={f === frame} onClick={() => select(id, f)}>{h[f]}</Chip>
            ))}
            <i className="pill-sep" aria-hidden="true" />
            <span className="pill-text">{h.size} {size.w} × {size.h}{scale ? ` · ${Math.round(scale * 100)}%` : ""}</span>
          </div>
        </div>
      </section>

      <aside className="sp-info panel" data-scroll aria-label={h.info}>
        <div className="sp-info-body">
          <h2 className="sp-name">{meta.name}</h2>
          <dl className="sp-facts">
            <div>
              <dt>{h.file}</dt>
              <dd><code>{file}</code></dd>
            </div>
            <div>
              <dt>{h.next}</dt>
              <dd className="sp-tags">
                {nextScreens.length ? nextScreens.map((n) => <Chip key={n.meta.id} onClick={() => pick(n.meta.id)}>{n.meta.name}</Chip>) : <span className="hint">{h.none}</span>}
              </dd>
            </div>
            <div>
              <dt>{h.uses}</dt>
              <dd className="sp-tags">
                {uses.length ? uses.map((u) => <span key={u} className="sp-tag">{u}</span>) : <span className="hint">{h.none}</span>}
              </dd>
            </div>
            <div>
              <dt>{h.tokens}</dt>
              <dd className="sp-tags">
                {shownTokens.map((k) => <span key={k} className="sp-tag">{k}</span>)}
                {!allTokens && tokens.length > TOKEN_LIMIT && (
                  <button type="button" className="sp-more" onClick={() => setAllTokens(true)}>{h.more(tokens.length - TOKEN_LIMIT)}</button>
                )}
                {!tokens.length && <span className="hint">{h.none}</span>}
              </dd>
            </div>
          </dl>

          <div className="sp-ask">
            <h3 className="sp-ask-title">{h.ask.title}</h3>
            <Input label={h.ask.change} value={ask} placeholder={h.ask.placeholder} onChange={(e) => setAsk(e.target.value)} />
            <pre className="code sp-code" tabIndex={0} aria-label={h.ask.preview}>{request}</pre>
            <div className="sp-ask-actions">
              <Button onClick={copy}>{h.ask.copy}</Button>
              <span className="hint" role="status">{state === "done" ? h.ask.copied : state === "fail" ? h.ask.fail : ""}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

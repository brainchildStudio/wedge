import { useEffect, useId, useState, type KeyboardEvent, type MouseEvent } from "react";
import { locale, t } from "../copy";
import { screens } from "../screens";
import { canResolve, resolveReview, reviewsOf, saveReview, type SaveResult } from "../reviews";
import { Button, Chip, EmptyState, Input } from "../components";
import { ScaledFrame, type FrameKind } from "./screens/ScaledFrame";
import "./screens-page.css";
import "./review-page.css";

// 고른 화면과 틀은 #/review/<화면 id>/<pc>
const readHash = () => {
  const [, , seg, f] = location.hash.split("?")[0].split("/");
  return { id: screens.some((s) => s.meta.id === seg) ? seg : (screens[0]?.meta.id ?? ""), frame: (f === "pc" ? "pc" : "phone") as FrameKind };
};
const hashOf = (id: string, frame: FrameKind) => `#/review/${id}${frame === "pc" ? "/pc" : ""}`;

const HIT = 18; // 핀을 눌렀다고 보는 거리(화면 픽셀)
const round = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
const shortDate = (at: string) => new Date(at).toLocaleDateString(locale, { month: "numeric", day: "numeric" });

// 화면 위를 눌러 핀을 놓고 댓글을 남김. 핀과 목록이 서로 강조됨. 저장 결과는 길에 따라 다르게 안내
export default function Review() {
  const [{ id, frame }, setSel] = useState(readHash);
  const [scale, setScale] = useState(0);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [text, setText] = useState("");
  const [author, setAuthor] = useState(() => localStorage.getItem("reviewAuthor") ?? "");
  const [result, setResult] = useState<SaveResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"open" | "done">("open");
  const [hot, setHot] = useState<string | null>(null); // 훑는 중인 댓글
  const [sel, setSelected] = useState<string | null>(null); // 누른 댓글
  const h = t.review;
  const keys = useId();

  useEffect(() => {
    const on = () => {
      setSel(readHash());
      setSpot(null);
      setResult(null);
      setHot(null);
      setSelected(null);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const current = screens.find((s) => s.meta.id === id);
  if (!current) {
    return (
      <>
        <h1>{h.title}</h1>
        <EmptyState title={t.screens.empty.title} description={t.screens.empty.body} />
      </>
    );
  }
  const Component = current.Component;
  const items = reviewsOf(id).filter((r) => r.frame === frame);
  const numbered = items.map((r, i) => ({ r, n: i + 1 }));
  const openCount = items.filter((r) => !r.resolved).length;
  const doneCount = items.length - openCount;
  const shown = numbered.filter(({ r }) => (filter === "done") === r.resolved);
  const lit = hot ?? sel;

  const rectOf = (root: HTMLElement) => root.querySelector(".sp-device")?.getBoundingClientRect();
  // 눌렀거나 올려 둔 자리 근처의 기존 핀
  const pinAt = (e: MouseEvent<HTMLElement>) => {
    const r = rectOf(e.currentTarget);
    if (!r) return null;
    let best: { file: string; d: number } | null = null;
    for (const { r: c } of shown) {
      const d = Math.hypot(e.clientX - (r.left + c.x * r.width), e.clientY - (r.top + c.y * r.height));
      if (d <= HIT && (!best || d < best.d)) best = { file: c.file, d };
    }
    return best?.file ?? null;
  };

  const focusText = () => window.setTimeout(() => document.getElementById("rv-text")?.focus(), 0);

  // 틀 안의 위치를 0~1 비율로. 틀 밖을 누르면 무시
  const place = (e: MouseEvent<HTMLDivElement>) => {
    const hit = pinAt(e);
    if (hit) {
      setSelected(hit);
      document.getElementById(`rv-c-${hit}`)?.scrollIntoView({ block: "nearest" });
      return;
    }
    const r = rectOf(e.currentTarget);
    if (!r) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setSpot({ x: round(x), y: round(y) });
    setSelected(null);
    setResult(null);
    focusText();
  };

  const hover = (e: MouseEvent<HTMLDivElement>) => {
    const hit = pinAt(e);
    if (hit !== hot) setHot(hit);
  };

  // 키보드: Enter 로 가운데에 핀, 방향키로 옮기기(Shift 는 크게)
  const keyboard = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (spot) focusText();
      else {
        setSpot({ x: 0.5, y: 0.5 });
        setSelected(null);
        setResult(null);
        focusText();
      }
      return;
    }
    const step = e.shiftKey ? 0.1 : 0.02;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (spot && move) {
      e.preventDefault();
      setSpot({ x: round(spot.x + move[0]), y: round(spot.y + move[1]) });
    }
  };

  const save = async () => {
    if (!spot || !text.trim() || busy) return;
    setBusy(true);
    const r = await saveReview({ screen: id, frame, x: spot.x, y: spot.y, text, author });
    setBusy(false);
    setResult(r);
    if (r.mode !== "error") {
      setText("");
      setSpot(null);
    }
  };

  const pin = (key: string, x: number, y: number, label: string, cls: string, on?: boolean) => (
    <span key={key} className={cls} data-on={on || undefined} style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%, -50%) scale(${scale ? 1 / scale : 1})` }}>{label}</span>
  );

  const note = result && (
    <div className="rv-note" data-mode={result.mode} role="status">
      <p className="rv-note-title">
        {result.mode === "copy" && !result.copied ? h.note.copy.fail : h.note[result.mode].title}
      </p>
      {result.path && <code className="rv-note-path">{result.path}</code>}
      <p className="hint">{result.mode === "copy" ? h.note.copy.body : h.note[result.mode].body}</p>
      {result.mode === "copy" && <p className="hint">{h.note.copy.setup}</p>}
    </div>
  );

  return (
    <div className="rv">
      <nav className="rv-screens panel" data-scroll aria-label={h.listLabel}>
        <ul className="rv-screen-list">
          {screens.map((s) => {
            const n = reviewsOf(s.meta.id).filter((r) => !r.resolved).length;
            return (
              <li key={s.meta.id}>
                <button type="button" className="rv-screen" aria-pressed={s.meta.id === id} onClick={() => (location.hash = hashOf(s.meta.id, frame))}>
                  <span className="rv-screen-name">{s.meta.name}</span>
                  <span className="rv-screen-count" data-zero={n === 0 || undefined} aria-label={h.openCount(n)}>{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="rv-stage panel" aria-label={h.stage}>
        <header className="rv-head">
          <div>
            <h1 className="rv-title">{h.title}</h1>
            <p className="lead rv-lead">{h.lead}</p>
          </div>
          <code className="rv-path">{current.file}</code>
        </header>
        <div
          className="rv-canvas"
          data-kind={frame}
          tabIndex={0}
          role="group"
          aria-label={h.stage}
          aria-describedby={keys}
          onClick={place}
          onMouseMove={hover}
          onMouseLeave={() => setHot(null)}
          onKeyDown={keyboard}
        >
          <ScaledFrame key={`${frame}-${id}`} kind={frame} inert onScale={setScale}>
            <Component />
            {shown.map(({ r, n }) => pin(r.file, r.x, r.y, String(n), r.resolved ? "rv-pin rv-pin-done" : "rv-pin", lit === r.file))}
            {spot && pin("draft", spot.x, spot.y, "+", "rv-pin rv-pin-draft")}
          </ScaledFrame>
        </div>
        <span id={keys} className="sr-only">{h.stageKeys}</span>
        <div className="rv-dock">
          <div className="pill" role="group" aria-label={h.frameLabel}>
            {(["phone", "pc"] as const).map((f) => (
              <Chip key={f} selected={f === frame} onClick={() => (location.hash = hashOf(id, f))}>{h[f]}</Chip>
            ))}
            <i className="pill-sep" aria-hidden="true" />
            <span className="pill-text">{h.stageHint}</span>
          </div>
        </div>
      </section>

      <aside className="rv-side panel" aria-label={h.pins}>
        <div className="panel-head rv-side-head">
          <h2 className="rv-h">{h.pins}</h2>
          <div className="rv-filter" role="group" aria-label={h.filter}>
            <Chip selected={filter === "open"} onClick={() => setFilter("open")}>{h.open} {openCount}</Chip>
            <Chip selected={filter === "done"} onClick={() => setFilter("done")}>{h.done} {doneCount}</Chip>
          </div>
        </div>
        <div className="rv-body" data-scroll>
          {spot && (
            <form className="rv-draft" onSubmit={(e) => { e.preventDefault(); save(); }}>
              <div className="rv-draft-head">
                <span className="rv-draft-pin" aria-hidden="true">+</span>
                <div>
                  <h3 className="rv-draft-title">{h.draft}</h3>
                  <p className="rv-draft-at">{h.draftAt(spot.x, spot.y)}</p>
                </div>
              </div>
              <Input id="rv-text" label={h.text} value={text} placeholder={h.textPlaceholder} onChange={(e) => setText(e.target.value)} />
              <Input
                label={h.author}
                value={author}
                onChange={(e) => {
                  setAuthor(e.target.value);
                  localStorage.setItem("reviewAuthor", e.target.value);
                }}
              />
              <div className="rv-actions">
                <Button type="submit" disabled={busy || !text.trim()}>{h.save}</Button>
                <Button type="button" variant="ghost" onClick={() => setSpot(null)}>{h.cancel}</Button>
              </div>
            </form>
          )}
          {note}
          {shown.length ? (
            <ul className="rv-items">
              {shown.map(({ r, n }) => (
                <li
                  key={r.file}
                  id={`rv-c-${r.file}`}
                  className="rv-item"
                  data-on={lit === r.file || undefined}
                  data-resolved={r.resolved || undefined}
                  onMouseEnter={() => setHot(r.file)}
                  onMouseLeave={() => setHot(null)}
                  onFocus={() => setHot(r.file)}
                  onBlur={() => setHot(null)}
                >
                  <span className="rv-num">{n}</span>
                  <div className="rv-text">
                    <p className="rv-line">{r.text}</p>
                    <p className="rv-meta">{[r.author, shortDate(r.at)].filter(Boolean).join(" · ")}</p>
                  </div>
                  {r.resolved ? (
                    <span className="rv-done">{h.resolved}</span>
                  ) : (
                    canResolve && <Button variant="secondary" onClick={() => resolveReview({ ...r })}>{h.resolve}</Button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rv-empty">
              <p className="rv-empty-title">{filter === "open" ? h.empty : h.emptyDone}</p>
              {filter === "open" && <p className="hint">{h.emptyHint}</p>}
            </div>
          )}
          {!canResolve && openCount > 0 && filter === "open" && <p className="hint rv-manual">{h.manual}</p>}
        </div>
      </aside>
    </div>
  );
}

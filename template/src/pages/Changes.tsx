import { useEffect, useMemo, useState } from "react";
import { t } from "../copy";
import { screens } from "../screens";
import { changes, hasGit, type Change, type TokenChange } from "../changes";
import { Chip, EmptyState } from "../components";
import "./changes-page.css";

// 고른 화면은 #/changes/<화면 id>. 없으면 전체
const readHash = () => {
  const seg = location.hash.split("?")[0].split("/")[2] ?? "";
  return screens.some((s) => s.meta.id === seg) ? seg : "";
};

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric" });
const weekday = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "long" });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });

const isColor = (v: unknown): v is string => typeof v === "string" && v.startsWith("#") && [4, 5, 7, 9].includes(v.length);

function Value({ v, side }: { v: unknown; side: "from" | "to" }) {
  const none = v === null || v === undefined;
  return (
    <span className="ch-val" data-side={side}>
      {isColor(v) && <i className="ch-swatch" style={{ background: v }} aria-hidden="true" />}
      <span>{none ? t.changes.none : String(v)}</span>
    </span>
  );
}

function Diff({ list }: { list: TokenChange[] }) {
  const h = t.changes;
  return (
    <dl className="ch-diff" aria-label={h.tokens}>
      {list.map((k) => (
        <div key={k.dial} className="ch-diff-row">
          <dt>{k.dial}</dt>
          <dd>
            <Value v={k.from} side="from" />
            <span className="ch-arrow" aria-label={h.to}>{"→"}</span>
            <Value v={k.to} side="to" />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Card({ c }: { c: Change }) {
  const [open, setOpen] = useState(false);
  const h = t.changes;
  const listId = `ch-files-${c.hash.slice(0, 7)}`;
  return (
    <li className="ch-item" data-tokens={c.tokens.length > 0 || undefined}>
      <article className="ch-card">
        <header className="ch-card-head">
          <h3 className="ch-subject">{c.subject}</h3>
          <code className="ch-hash">{c.hash.slice(0, 7)}</code>
        </header>
        <p className="ch-meta">
          <span className="ch-avatar" aria-hidden="true">{Array.from(c.author)[0]?.toUpperCase()}</span>
          <span>{c.author}</span>
          <span className="ch-time">{timeOf(c.date)}</span>
        </p>
        {c.tokens.length > 0 && <Diff list={c.tokens} />}
        <div className="ch-foot">
          {c.screens.map((sid) => (
            <a key={sid} className="ch-screen" href={`#/screens/${sid}`}>
              {screens.find((s) => s.meta.id === sid)?.meta.name ?? sid}
            </a>
          ))}
          <button type="button" className="ch-files-btn" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
            {h.filesCount(c.files.length)}
            <svg className="ch-chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
        {open && (
          <ul id={listId} className="ch-files" aria-label={h.files}>
            {c.files.map((f) => <li key={f}><code>{f}</code></li>)}
          </ul>
        )}
      </article>
    </li>
  );
}

export default function Changes() {
  const [id, setId] = useState(readHash);
  const [onlyTokens, setOnlyTokens] = useState(false);
  const h = t.changes;

  useEffect(() => {
    const on = () => setId(readHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const pick = (next: string) => {
    location.hash = next ? `/changes/${next}` : "/changes";
  };

  const shown = useMemo(
    () => changes.filter((c) => (!id || c.screens.includes(id)) && (!onlyTokens || c.tokens.length > 0)),
    [id, onlyTokens],
  );
  const days = useMemo(() => {
    const map = new Map<string, Change[]>();
    for (const c of shown) map.set(dayKey(c.date), [...(map.get(dayKey(c.date)) ?? []), c]);
    return [...map.values()];
  }, [shown]);
  const tokenTotal = changes.filter((c) => c.tokens.length > 0).length;
  const reset = () => {
    setOnlyTokens(false);
    pick("");
  };

  return (
    <div className="ch panel" data-scroll>
      <header className="ch-head">
        <div>
          <h1 className="ch-title">{h.title}</h1>
          <p className="lead ch-lead">{h.lead}</p>
        </div>
        {hasGit && changes.length > 0 && <p className="ch-count">{h.commits(changes.length)} · {h.tokenCount(tokenTotal)}</p>}
      </header>

      {!hasGit || changes.length === 0 ? (
        <div className="ch-empty">
          <EmptyState
            title={hasGit ? h.empty.title : h.noGit.title}
            description={hasGit ? h.empty.body : h.noGit.body}
            action={<pre className="code ch-setup" tabIndex={0} aria-label={h.setup}>{hasGit ? h.setupCommit : h.setupInit}</pre>}
          />
        </div>
      ) : (
        <>
          <div className="ch-bar">
            <div className="ch-chips" role="group" aria-label={h.filter}>
              <Chip selected={!id} onClick={() => pick("")}>{h.all}</Chip>
              {screens.map((s) => (
                <Chip key={s.meta.id} selected={s.meta.id === id} onClick={() => pick(s.meta.id)}>
                  {s.meta.name} <span className="ch-n">{changes.filter((c) => c.screens.includes(s.meta.id)).length}</span>
                </Chip>
              ))}
            </div>
            <Chip selected={onlyTokens} onClick={() => setOnlyTokens(!onlyTokens)}>
              <i className="ch-dot" aria-hidden="true" />
              {h.onlyTokens} <span className="ch-n">{tokenTotal}</span>
            </Chip>
          </div>

          {days.length ? (
            <div className="ch-timeline">
              {days.map((list) => (
                <section key={dayKey(list[0].date)} className="ch-day" aria-label={dayLabel(list[0].date)}>
                  <p className="ch-day-label">
                    <strong>{dayLabel(list[0].date)}</strong>
                    <span>{weekday(list[0].date)} · {h.commits(list.length)}</span>
                  </p>
                  <ol className="ch-items">
                    {list.map((c) => <Card key={c.hash} c={c} />)}
                  </ol>
                </section>
              ))}
            </div>
          ) : (
            <div className="ch-empty">
              <EmptyState
                title={h.noMatch.title}
                description={h.noMatch.body}
                action={<Chip onClick={reset}>{h.reset}</Chip>}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

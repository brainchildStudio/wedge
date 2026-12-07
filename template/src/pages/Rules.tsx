import { useEffect, useMemo, useState } from "react";
import { studioName, t } from "../copy";
import { Button } from "../components";
import lintResult from "../lint.result.json";
import toneResult from "../tone.result.json";
import { copyText } from "./rules/copyText";
import "./rules-page.css";

const u = t.rules.ui;
const docs = t.rules.docs;
type Doc = (typeof docs)[number];
type Lint = { total: number; byRule: Record<string, number>; ruleIds: string[]; items: { file: string; line: number; rule: string; text: string }[] };
const lint = lintResult as Lint;
type Tone = { na?: boolean; total: number; checked: number; byRule: Record<string, number>; ruleIds: string[]; items: { file: string; line: number; rule: string; hit: string; text: string }[] };
const tone = toneResult as Tone;
const showTone = !tone.na; // 한국어(ko) 생성물에서만 검사하고 보임

const OVERVIEW = "overview";
const order = [OVERVIEW, ...docs.map((d) => d.id)];

// 요약 문장은 items 와 같은 순서
const summaryOf = (d: Doc) => t.rules.items[docs.indexOf(d)] ?? "";

const aiText = () =>
  [
    `# ${studioName}`,
    "",
    u.aiHead,
    "",
    ...docs.map((d) => `- ${d.title}: ${summaryOf(d)}${d.lint.length ? ` (ds-lint: ${d.lint.join(", ")})` : ""}`),
    "",
    u.aiFoot,
  ].join("\n");

const ruleText = (d: Doc) =>
  [`## ${d.title}`, "", summaryOf(d), "", `${u.sWhy}: ${d.why}`, "", `${u.sGood}:`, "```css", d.good, "```", "", `${u.sBad}:`, "```css", d.bad, "```"].join("\n");

function CopyButton({ text, label, variant }: { text: () => string; label: string; variant: "primary" | "secondary" }) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const run = async () => {
    setState((await copyText(text())) ? "done" : "fail");
    window.setTimeout(() => setState("idle"), 2000);
  };
  return (
    <span className="rd-copy">
      <Button variant={variant} onClick={run}>{label}</Button>
      <span role="status" className="rd-copy-state">{state === "done" ? u.copied : state === "fail" ? u.failed : ""}</span>
    </span>
  );
}

function LintBadges({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <span className="rd-ids">
      {ids.map((id) => (
        <code key={id} className="rd-id" data-hit={lint.byRule[id] ? "" : undefined}>
          {id}
        </code>
      ))}
    </span>
  );
}

function LintPanel() {
  const clean = lint.total === 0;
  return (
    <section className="rd-lint" data-clean={clean ? "" : undefined} aria-labelledby="s-lint">
      <div className="rd-lint-top">
        <div>
          <h2 id="s-lint" className="rd-lint-h">{u.lintTitle}</h2>
          <p className="rd-lint-num" aria-live="polite">
            <span className="rd-dot" aria-hidden="true" />
            {clean ? u.lintClean : u.lintFound(lint.total)}
          </p>
          <p className="rd-muted">{clean ? u.lintHintClean : u.lintHintFound}</p>
        </div>
        <code className="rd-cmd">pnpm lint</code>
      </div>
      <dl className="rd-checks">
        <dt>{u.lintRules}</dt>
        <dd>
          {lint.ruleIds.map((id) => (
            <code key={id} className="rd-id" data-hit={lint.byRule[id] ? "" : undefined}>
              {id} <b>{lint.byRule[id] ?? 0}</b>
            </code>
          ))}
        </dd>
      </dl>
      {!clean && (
        <ul className="rd-viol">
          {lint.items.slice(0, 8).map((v, i) => (
            <li key={i}>
              <code>{v.file}:{v.line}</code>
              <span className="rd-viol-rule">{v.rule}</span>
              <span className="rd-viol-text">{v.text}</span>
            </li>
          ))}
          {lint.total > 8 && <li className="rd-muted">{u.lintMore(lint.total - 8)}</li>}
        </ul>
      )}
    </section>
  );
}

function TonePanel() {
  const clean = tone.total === 0;
  return (
    <section className="rd-lint" data-clean={clean ? "" : undefined} aria-labelledby="s-tone">
      <div className="rd-lint-top">
        <div>
          <h2 id="s-tone" className="rd-lint-h">{u.toneTitle}</h2>
          <p className="rd-lint-num" aria-live="polite">
            <span className="rd-dot" aria-hidden="true" />
            {clean ? u.toneClean : u.toneFound(tone.total)}
          </p>
          <p className="rd-muted">{clean ? u.toneHintClean : u.toneHintFound} ({u.toneChecked(tone.checked)})</p>
        </div>
        <code className="rd-cmd">pnpm tone</code>
      </div>
      {!clean && (
        <ul className="rd-viol">
          {tone.items.slice(0, 8).map((v, i) => (
            <li key={i}>
              <code>{v.file}:{v.line}</code>
              <span className="rd-viol-rule">{v.rule}</span>
              <span className="rd-viol-text">{v.text}</span>
            </li>
          ))}
          {tone.total > 8 && <li className="rd-muted">{u.toneMore(tone.total - 8)}</li>}
        </ul>
      )}
    </section>
  );
}

function Example({ kind, code }: { kind: "good" | "bad"; code: string }) {
  return (
    <figure className="rd-ex" data-kind={kind}>
      <figcaption>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {kind === "good" ? <path d="M3 8.5l3.2 3.2L13 4.8" /> : <path d="M4 4l8 8M12 4l-8 8" />}
        </svg>
        {kind === "good" ? u.tagGood : u.tagBad}
      </figcaption>
      <pre className="rd-pre"><code>{code}</code></pre>
    </figure>
  );
}

const readHash = () => {
  const seg = location.hash.split("?")[0].split("/")[2];
  return docs.some((d) => d.id === seg) ? seg : OVERVIEW;
};

export default function Rules() {
  const [cur, setCur] = useState(readHash);
  const [listOpen, setListOpen] = useState(false);
  const doc = docs.find((d) => d.id === cur);
  const toc = useMemo(
    () =>
      doc
        ? [{ id: "s-why", label: u.sWhy }, { id: "s-good", label: u.sGood }, { id: "s-bad", label: u.sBad }, { id: "s-check", label: u.sCheck }]
        : [{ id: "s-lint", label: u.lintTitle }, ...(showTone ? [{ id: "s-tone", label: u.toneTitle }] : []), { id: "s-ai", label: u.aiTitle }, { id: "s-all", label: u.all }],
    [doc],
  );
  const [on, setOn] = useState(toc[0].id);

  // 주소가 곧 상태: #/rules/<규칙 id>
  const go = (id: string) => {
    location.hash = id === OVERVIEW ? "/rules" : `/rules/${id}`;
  };
  useEffect(() => {
    const on = () => {
      setCur(readHash());
      setListOpen(false);
      window.scrollTo({ top: 0 });
      document.querySelector(".rd-main")?.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  // 지금 읽는 제목을 오른쪽 목차에 표시
  useEffect(() => {
    setOn(toc[0].id);
    const els = toc.map((x) => document.getElementById(x.id)).filter((e): e is HTMLElement => !!e);
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (en) => {
        const hit = en.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setOn(hit.target.id);
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [toc]);

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const i = order.indexOf(cur);
  const label = (id: string) => (id === OVERVIEW ? u.overview : docs.find((d) => d.id === id)?.title ?? "");
  const group = doc ? t.rules.groups.find((g) => g.id === doc.group)?.name : undefined;

  return (
    <div className="rd">
      <aside className="rd-side panel" data-scroll>
        <button type="button" className="rd-toggle" aria-expanded={listOpen} aria-controls="rd-nav" onClick={() => setListOpen(!listOpen)}>
          <span>{u.listToggle}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
        </button>
        <nav id="rd-nav" className="rd-nav" data-open={listOpen || undefined} aria-label={u.navLabel}>
          <ul>
            <li>
              <button type="button" aria-current={cur === OVERVIEW ? "page" : undefined} onClick={() => go(OVERVIEW)}>{u.overview}</button>
            </li>
          </ul>
          {t.rules.groups.map((g) => (
            <div key={g.id} className="rd-g">
              <p className="rd-g-h">{g.name}</p>
              <ul>
                {docs.filter((d) => d.group === g.id).map((d) => (
                  <li key={d.id}>
                    <button type="button" aria-current={cur === d.id ? "page" : undefined} onClick={() => go(d.id)}>
                      {d.title}
                      {d.lint.length > 0 && <i className="rd-mark" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <article className="rd-main panel" data-scroll>
        <div className="rd-main-body">
        <p className="rd-crumb">
          <button type="button" onClick={() => go(OVERVIEW)}>{u.crumb}</button>
          <span aria-hidden="true">/</span>
          {group && (<><span>{group}</span><span aria-hidden="true">/</span></>)}
          <span>{label(cur)}</span>
        </p>
        <h1 className="rd-h1">{doc ? doc.title : t.rules.title}</h1>
        <p className="rd-sum">{doc ? summaryOf(doc) : t.rules.lead}</p>

        {doc ? (
          <>
            <section className="rd-sec" aria-labelledby="s-why">
              <h2 id="s-why" className="rd-h2">{u.sWhy}</h2>
              <p className="rd-body">{doc.why}</p>
            </section>
            <section className="rd-sec" aria-labelledby="s-good">
              <h2 id="s-good" className="rd-h2">{u.sGood}</h2>
              <Example kind="good" code={doc.good} />
            </section>
            <section className="rd-sec" aria-labelledby="s-bad">
              <h2 id="s-bad" className="rd-h2">{u.sBad}</h2>
              <Example kind="bad" code={doc.bad} />
            </section>
            <section className="rd-sec" aria-labelledby="s-check">
              <h2 id="s-check" className="rd-h2">{u.sCheck}</h2>
              <p className="rd-body">{doc.lint.length ? u.byLint : u.byEye}</p>
              {"note" in doc && doc.note ? <p className="rd-muted">{doc.note}</p> : null}
              {doc.lint.length > 0 && (
                <p className="rd-body">
                  <LintBadges ids={doc.lint} />
                  <span className="rd-muted rd-count">{u.count} {doc.lint.reduce((n, id) => n + (lint.byRule[id] ?? 0), 0)}</span>
                </p>
              )}
            </section>
            <div className="rd-act"><CopyButton text={() => ruleText(doc)} label={u.copyRule} variant="secondary" /></div>
          </>
        ) : (
          <>
            <LintPanel />
            {showTone && <TonePanel />}
            <section className="rd-sec rd-ai" aria-labelledby="s-ai">
              <h2 id="s-ai" className="rd-h2">{u.aiTitle}</h2>
              <p className="rd-body">{u.aiDesc}</p>
              <pre className="rd-pre rd-ai-pre"><code>{aiText()}</code></pre>
              <CopyButton text={aiText} label={u.aiCopy} variant="primary" />
            </section>
            <section className="rd-sec" aria-labelledby="s-all">
              <h2 id="s-all" className="rd-h2">{u.all}</h2>
              <ol className="rd-all">
                {docs.map((d, n) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => go(d.id)}>
                      <span className="rd-n">{String(n + 1).padStart(2, "0")}</span>
                      <span className="rd-all-t">
                        <b>{d.title}</b>
                        <span>{summaryOf(d)}</span>
                      </span>
                      <LintBadges ids={d.lint} />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        <nav className="rd-pn" aria-label={u.prevNext}>
          {i > 0 && (
            <button type="button" className="rd-prev" onClick={() => go(order[i - 1])}>
              <span>{u.prev}</span>
              <b>{label(order[i - 1])}</b>
            </button>
          )}
          {i < order.length - 1 && (
            <button type="button" className="rd-next" onClick={() => go(order[i + 1])}>
              <span>{u.next}</span>
              <b>{label(order[i + 1])}</b>
            </button>
          )}
        </nav>
        </div>
      </article>

      <aside className="rd-toc panel" data-scroll aria-label={u.onPage}>
        <p>{u.onPage}</p>
        <ul>
          {toc.map((x) => (
            <li key={x.id}>
              <button type="button" aria-current={on === x.id ? "true" : undefined} onClick={() => jump(x.id)}>{x.label}</button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

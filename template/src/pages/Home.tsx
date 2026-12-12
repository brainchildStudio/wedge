import { useState } from "react";
import { t } from "../copy";
import { screens } from "../screens";
import { buildRequest } from "../request";
import { copyText } from "./screens/copyText";
import tokenIndex from "../tokens.index.json";
import lintResult from "../lint.result.json";
import toneResult from "../tone.result.json";
import { Button, Input, List, ListRow, Select } from "../components";
import { navIcon, type NavKey } from "../nav";

const go = (k: NavKey) => {
  location.hash = k === "home" ? "/" : `/${k}`;
};

export default function Home() {
  const [id, setId] = useState(screens[0]?.meta.id ?? "");
  const [ask, setAsk] = useState("");
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const file = screens.find((s) => s.meta.id === id)?.file ?? "";
  const request = buildRequest(id, ask);
  const h = t.home;

  const copy = async () => {
    setState((await copyText(request)) ? "done" : "fail");
    window.setTimeout(() => setState("idle"), 2000);
  };

  const u = t.rules.ui;
  const colorCount = tokenIndex.filter((x) => x.group === "color" || x.group === "ramp").length;
  // 숫자 옆 막대: 토큰은 하나가 한 눈금(색 계열은 노랑), 나머지는 항목 하나가 한 칸
  const stats: { key: "screens" | "tokens" | "components" | "rules"; value: number; lit: number; badge?: { text: string; ok: boolean } }[] = [
    { key: "screens", value: screens.length, lit: screens.length, badge: { text: toneResult.total === 0 ? u.toneClean : u.toneFound(toneResult.total), ok: toneResult.total === 0 } },
    { key: "tokens", value: tokenIndex.length, lit: colorCount },
    { key: "components", value: Object.keys(t.components.sections).length, lit: Object.keys(t.components.sections).length },
    { key: "rules", value: t.rules.items.length, lit: t.rules.items.length, badge: { text: lintResult.total === 0 ? u.lintClean : u.lintFound(lintResult.total), ok: lintResult.total === 0 } },
  ];

  return (
    <div className="home">
      <section className="panel kpis" aria-labelledby="stats-title">
        <h2 id="stats-title" className="sr-only">{h.stats.title}</h2>
        <ul className="kpi-list">
          {stats.map(({ key, value, lit, badge }) => (
            <li key={key} className="kpi" data-kind={key}>
              <div className="kpi-top">
                <span className="kpi-label">{h.stats[key].label}</span>
                {badge && <span className="kpi-badge" data-ok={badge.ok || undefined}>{badge.text}</span>}
              </div>
              <div className="kpi-mid">
                <span className="stat-num">{value}</span>
                <span className="ticks" aria-hidden="true">
                  {Array.from({ length: value }, (_, i) => <i key={i} data-on={i < lit || undefined} />)}
                </span>
              </div>
              <span className="hint kpi-note">{h.stats[key].note}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="home-main">
      <section className="hero panel" data-scroll aria-labelledby="hero-title">
        <div className="hero-body">
          <div className="hero-form">
            <h1 id="hero-title" className="hero-title">{h.title}</h1>
            <p className="hero-lead">{h.lead}</p>
            <Select
              id="ask-screen"
              label={h.screen}
              value={id}
              onChange={(e) => setId(e.target.value)}
              options={screens.length ? screens.map((s) => ({ value: s.meta.id, label: s.meta.name })) : [{ value: "", label: h.noScreen }]}
            />
            <Input label={h.ask} value={ask} placeholder={h.askPlaceholder} onChange={(e) => setAsk(e.target.value)} />
            <div className="hero-actions">
              <Button onClick={copy} disabled={!file}>{h.copy}</Button>
              <span className="hint" role="status">{state === "done" ? h.copied : state === "fail" ? h.copyFail : ""}</span>
            </div>
          </div>
          <div className="hero-out">
            <span className="ui-label">{h.preview}</span>
            <pre className="code hero-code" tabIndex={0}>{request}</pre>
          </div>
        </div>
      </section>

      <div className="home-side">
      <section className="panel home-screens" aria-labelledby="screens-title">
        <div className="panel-head"><h2 id="screens-title" className="panel-h home-h">{t.nav.screens}</h2><span className="hint">{screens.length}</span></div>
        <div className="panel-body">
          <List label={t.nav.screens}>
            {screens.map((sc) => (
              <ListRow
                key={sc.meta.id}
                title={sc.meta.name}
                description={<span className="mono">{sc.file}</span>}
                trailing={`${t.nav.tokens} ${sc.tokens.length}`}
                onClick={() => { location.hash = `/screens/${sc.meta.id}`; }}
              />
            ))}
          </List>
        </div>
      </section>
      <div className="home-cards">
        <section className="home-roles" aria-labelledby="roles-title">
          <h2 id="roles-title" className="sr-only">{h.roles.title}</h2>
          <ul className="roles">
            <li>
              <div className="panel role">
                <div className="role-head"><span className="ui-icon-chip" aria-hidden="true">{navIcon("screens")}</span><h3 className="ui-card-title">{h.roles.pm.role}</h3></div>
                <p className="role-desc">{h.roles.pm.desc}</p>
                <div className="role-actions"><Button variant="secondary" onClick={() => go("screens")}>{t.nav.screens}</Button><Button variant="secondary" onClick={() => go("flows")}>{t.nav.flows}</Button><Button variant="secondary" onClick={() => go("review")}>{t.nav.review}</Button></div>
              </div>
            </li>
            <li>
              <div className="panel role">
                <div className="role-head"><span className="ui-icon-chip" aria-hidden="true">{navIcon("tokens")}</span><h3 className="ui-card-title">{h.roles.designer.role}</h3></div>
                <p className="role-desc">{h.roles.designer.desc}</p>
                <div className="role-actions">
                  <Button variant="secondary" onClick={() => go("tokens")}>{t.nav.tokens}</Button>
                  <Button variant="secondary" onClick={() => go("components")}>{t.nav.components}</Button>
                </div>
              </div>
            </li>
            <li>
              <div className="panel role">
                <div className="role-head"><span className="ui-icon-chip" aria-hidden="true">{navIcon("rules")}</span><h3 className="ui-card-title">{h.roles.dev.role}</h3></div>
                <p className="role-desc">{h.roles.dev.desc}</p>
                <div className="role-actions">
                  <Button variant="secondary" onClick={() => go("rules")}>{t.nav.rules}</Button>
                  <Button variant="secondary" onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); document.getElementById("ask-screen")?.focus({ preventScroll: true }); }}>{h.roles.dev.ask}</Button>
                </div>
              </div>
            </li>
          </ul>
        </section>

      </div>
      </div>
      </div>

    </div>
  );
}

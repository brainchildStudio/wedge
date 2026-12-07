import { useState } from "react";
import { t } from "../copy";
import { screens } from "../screens";
import tokenIndex from "../tokens.index.json";
import { Button, Card, Input, Select } from "../components";
import { navIcon, type NavKey } from "../nav";

const go = (k: NavKey) => {
  location.hash = k === "home" ? "/" : `/${k}`;
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // http 같은 보안 없는 주소에서는 임시 입력칸으로 복사
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
};

export default function Home() {
  const [id, setId] = useState(screens[0]?.meta.id ?? "");
  const [ask, setAsk] = useState("");
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const file = screens.find((s) => s.meta.id === id)?.file ?? "";
  const request = t.home.template(file, ask);
  const h = t.home;

  const copy = async () => {
    setState((await copyText(request)) ? "done" : "fail");
    window.setTimeout(() => setState("idle"), 2000);
  };

  const stats: { key: "screens" | "tokens" | "components" | "rules"; value: number }[] = [
    { key: "screens", value: screens.length },
    { key: "tokens", value: tokenIndex.length },
    { key: "components", value: Object.keys(t.components.sections).length },
    { key: "rules", value: t.rules.items.length },
  ];

  return (
    <div className="home">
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
          </div>
          <div className="hero-out">
            <span className="ui-label">{h.preview}</span>
            <pre className="code hero-code" tabIndex={0}>{request}</pre>
            <div className="hero-actions">
              <Button onClick={copy} disabled={!file}>{h.copy}</Button>
              <span className="hint" role="status">{state === "done" ? h.copied : state === "fail" ? h.copyFail : ""}</span>
            </div>
          </div>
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

        <section className="panel" aria-labelledby="stats-title">
          <div className="panel-head"><h2 id="stats-title" className="panel-h home-h">{h.stats.title}</h2></div>
          <ul className="stats">
            {stats.map(({ key, value }) => (
              <li key={key}>
                <Card>
                  <span className="stat-num">{value}</span>
                  <span className="stat-label">{h.stats[key].label}</span>
                  <span className="hint">{h.stats[key].note}</span>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

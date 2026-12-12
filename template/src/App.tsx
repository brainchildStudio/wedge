import { useEffect, useState } from "react";
import { studioName, t } from "./copy";
import { Input, Switch } from "./components";
import { nav, navGroups, type NavKey } from "./nav";
import Home from "./pages/Home";
import Tokens from "./pages/Tokens";
import Components from "./pages/Components";
import Screens from "./pages/Screens";
import Flows from "./pages/Flows";
import Changes from "./pages/Changes";
import Review from "./pages/Review";
import Figma from "./pages/Figma";
import Rules from "./pages/Rules";
import { screens } from "./screens";
import tokenIndex from "./tokens.index.json";
import lintResult from "./lint.result.json";

// 메뉴 줄 오른쪽에 붙는 실제 개수
const counts: Partial<Record<NavKey, number>> = { tokens: tokenIndex.length, components: Object.keys(t.components.sections).length, screens: screens.length, rules: t.rules.items.length };

const pages: Record<NavKey, () => React.JSX.Element> = { home: Home, tokens: Tokens, components: Components, screens: Screens, flows: Flows, changes: Changes, review: Review, figma: Figma, rules: Rules };

// 주소는 #/<화면>/<하위 경로>. 첫 조각으로 화면을 정하고, 하위 경로는 각 화면이 읽음
const current = (): NavKey => {
  const k = location.hash.slice(2).split(/[/?]/)[0] as NavKey;
  return k in pages ? k : "home";
};

// #/frame/<화면 id>: 앱 틀 없이 화면 하나만 그림(pnpm shots 가 캡처할 때 씀)
const frameOf = (hash: string) => {
  const m = /^#\/frame\/([^/?]+)/.exec(hash);
  return m ? screens.find((s) => s.meta.id === m[1]) : undefined;
};

// 옛 주소(?component=, ?screen=, ?frame=)를 새 해시 주소로 바꿔 줌
const migrate = () => {
  if (!location.search) return;
  const q = new URLSearchParams(location.search);
  const comp = q.get("component");
  const screen = q.get("screen");
  let next = "";
  if (comp) next = `#/components/${comp}`;
  else if (screen) next = `#/screens/${screen}${q.get("frame") === "pc" ? "/pc" : ""}`;
  if (next) history.replaceState(null, "", `${location.pathname}${next}`);
};
migrate();

// 기본은 어둡게. 위 막대 전환으로 저장한 값이 있으면 그것을 따름
const initialDark = () => localStorage.getItem("theme") !== "light";

export default function App() {
  const [key, setKey] = useState<NavKey>(current);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(initialDark);
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const on = () => {
      setHash(location.hash);
      setKey(current());
      setOpen(false);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const framed = frameOf(hash);
  if (framed) {
    const Framed = framed.Component;
    return (
      <div className="frame-only" data-frame-ready>
        <Framed />
      </div>
    );
  }

  const Page = pages[key];
  return (
    <div className="shell">
      <aside className="rail" data-open={open || undefined} id="rail">
        <div className="rail-head">
          <span className="rail-title">{t.shell.navLabel}</span>
          <button type="button" className="rail-close" aria-label={t.shell.close} onClick={() => setOpen(false)}>
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <nav aria-label={t.shell.navLabel}>
          {navGroups.map((g, gi) => (
            <div className="rail-group" key={gi}>
              {g.label && <p className="rail-label">{t.shell.groups[g.label]}</p>}
              <ul className="rail-list">
                {g.keys.map((k) => {
                  const n = nav.find((x) => x.key === k)!;
                  const count = counts[k];
                  return (
                    <li key={k}>
                      <a className="rail-link" href={`#/${k === "home" ? "" : k}`} aria-current={k === key ? "page" : undefined}>
                        {n.icon}
                        <span className="rail-text">{t.nav[k]}</span>
                        {count !== undefined && <span className="rail-count">{count}</span>}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      {open && <button type="button" className="scrim" aria-label={t.shell.close} onClick={() => setOpen(false)} />}
      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-start">
            <button type="button" className="menu-btn" aria-label={t.shell.menu} aria-expanded={open} aria-controls="rail" onClick={() => setOpen(true)}>
              <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <a className="brand" href="#/">{studioName}</a>
            <span className="crumb" aria-hidden="true">/</span>
            <span className="crumb" aria-current="page">{t.nav[key]}</span>
          </div>
          <div className="topbar-search">
            <Input label={<span className="sr-only">{t.shell.search}</span>} placeholder={`${t.shell.search} (${t.shell.searchSoon})`} disabled />
          </div>
          <div className="topbar-end">
            <Switch checked={dark} onChange={setDark} className="theme-switch">
              <span className="theme-label">{t.shell.theme}</span>
            </Switch>
          </div>
        </header>
        <main className="page">
          <Page />
        </main>
        <footer className="statusbar">
          <span>{t.shell.status.tokens} {tokenIndex.length}</span>
          <span className="status-lint" data-clean={lintResult.total === 0 || undefined}><i aria-hidden="true" />{t.shell.status.lint} {lintResult.total}</span>
          <span className="status-end">{t.shell.status.mode} {dark ? t.shell.status.dark : t.shell.status.light}</span>
        </footer>
      </div>
    </div>
  );
}

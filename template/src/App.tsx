import { useEffect, useState } from "react";
import { studioName, t } from "./copy";
import Home from "./pages/Home";
import Tokens from "./pages/Tokens";
import Components from "./pages/Components";
import Screens from "./pages/Screens";
import Rules from "./pages/Rules";

const pages = { home: Home, tokens: Tokens, components: Components, screens: Screens, rules: Rules };
type Key = keyof typeof pages;

const current = (): Key => {
  const k = location.hash.slice(2) as Key;
  return k in pages ? k : "home";
};

export default function App() {
  const [key, setKey] = useState<Key>(current);
  useEffect(() => {
    const on = () => setKey(current());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const Page = pages[key];
  return (
    <div className="shell">
      <header className="top">
        <a className="brand" href="#/">{studioName}</a>
        <nav>
          {(Object.keys(pages) as Key[]).map((k) => (
            <a key={k} href={`#/${k === "home" ? "" : k}`} aria-current={k === key ? "page" : undefined}>
              {t.nav[k]}
            </a>
          ))}
        </nav>
      </header>
      <main className="page">
        <Page />
      </main>
    </div>
  );
}

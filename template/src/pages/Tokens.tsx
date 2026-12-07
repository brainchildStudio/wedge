import { useState } from "react";
import { t } from "../copy";
import index from "../tokens.index.json";
import { dials } from "../dials";

type Row = { name: string; group: string; light?: string; dark?: string; value?: string };
const rows = index as Row[];

export default function Tokens() {
  const [dark, setDark] = useState(false);
  const colors = rows.filter((r) => r.group === "color");
  const ramps = rows.filter((r) => r.group === "ramp");
  const others = rows.filter((r) => ["space", "text", "radius"].includes(r.group));
  return (
    <>
      <h1>{t.tokens.title}</h1>
      <p className="lead">{t.tokens.lead}</p>
      <p className="hint">{t.tokens.todo}</p>

      <h2>{t.tokens.dials}</h2>
      <pre className="code">{JSON.stringify(dials, null, 2)}</pre>

      <h2>{t.tokens.color}</h2>
      <label className="check">
        <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /> {t.tokens.theme}
      </label>
      <div className="swatches" data-theme={dark ? "dark" : undefined}>
        {colors.map((r) => (
          <div key={r.name} className="swatch">
            <i style={{ background: `var(--${r.name})` }} />
            <code>--{r.name}</code>
            <small>{r.light} / {r.dark}</small>
          </div>
        ))}
      </div>

      <h2>{t.tokens.ramp}</h2>
      <div className="ramp">
        {ramps.map((r) => (
          <div key={r.name} className="step" title={`${r.name} ${r.value}`}>
            <i style={{ background: r.value }} />
            <small>{r.name}</small>
          </div>
        ))}
      </div>

      <h2>{t.tokens.other}</h2>
      <table className="table">
        <tbody>
          {others.map((r) => (
            <tr key={r.name}><td><code>--{r.name}</code></td><td>{r.value}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

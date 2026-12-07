import { useState } from "react";
import { t } from "../copy";
import { screens } from "../screens";

export default function Home() {
  const [id, setId] = useState(screens[0]?.meta.id ?? "");
  const [ask, setAsk] = useState("");
  const file = screens.find((s) => s.meta.id === id)?.file ?? "";
  return (
    <>
      <h1>{t.home.title}</h1>
      <p className="lead">{t.home.lead}</p>
      <section className="card stack">
        <label className="field">
          <span>{t.home.screen}</span>
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {screens.length === 0 && <option value="">{t.home.noScreen}</option>}
            {screens.map((s) => (
              <option key={s.meta.id} value={s.meta.id}>{s.meta.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t.home.ask}</span>
          <input value={ask} placeholder={t.home.askPlaceholder} onChange={(e) => setAsk(e.target.value)} />
        </label>
        <div className="field">
          <span>{t.home.preview}</span>
          <pre className="code">{t.home.template(file, ask)}</pre>
        </div>
        <div>
          <button className="btn" disabled>{t.home.copy} ({t.home.soon})</button>
        </div>
      </section>
    </>
  );
}

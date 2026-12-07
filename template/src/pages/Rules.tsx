import { t } from "../copy";

export default function Rules() {
  return (
    <>
      <h1>{t.rules.title}</h1>
      <p className="lead">{t.rules.lead}</p>
      <ul className="rules">
        {t.rules.items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h2>{t.rules.lint}</h2>
      <section className="card empty">
        <span className="hint">{t.rules.lintEmpty}</span>
      </section>
    </>
  );
}

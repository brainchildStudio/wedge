import { t } from "../copy";

export default function Components() {
  return (
    <>
      <h1>{t.components.title}</h1>
      <p className="lead">{t.components.lead}</p>
      <section className="card empty">
        <strong>{t.components.empty}</strong>
        <span className="hint">{t.components.hint}</span>
      </section>
    </>
  );
}

import { useState } from "react";
import { t } from "../copy";
import { screens } from "../screens";

export default function Screens() {
  const [frame, setFrame] = useState<"phone" | "pc">("phone");
  return (
    <>
      <h1>{t.screens.title}</h1>
      <p className="lead">{t.screens.lead}</p>
      <div className="seg" role="group">
        {(["phone", "pc"] as const).map((f) => (
          <button key={f} className={f === frame ? "on" : ""} onClick={() => setFrame(f)}>
            {t.screens[f]}
          </button>
        ))}
      </div>
      <div className="gallery">
        {screens.map(({ file, meta, Component }) => (
          <figure key={meta.id}>
            <div className={`frame ${frame}`}>
              <Component />
            </div>
            <figcaption>
              <strong>{meta.name}</strong>
              <small>{t.screens.file}: <code>{file}</code></small>
              <small>{t.screens.next}: {meta.next.length ? meta.next.join(", ") : t.screens.none}</small>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

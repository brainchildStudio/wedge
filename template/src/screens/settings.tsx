import { useState } from "react";
import { t } from "../copy";
import { Button, Input, Select, Switch } from "../components";
import "./sample.css";

export const meta = {
  id: "settings",
  name: t.screens.samples.settings.name,
  next: [{ to: "list", when: t.screens.samples.settings.toList }],
};

export default function Settings() {
  const c = t.screens.samples.settings;
  const [push, setPush] = useState(true);
  const [sound, setSound] = useState(false);
  return (
    <div className="sx">
      <h2 className="sx-title">{c.title}</h2>
      <div className="sx-form">
        <Input label={c.nameLabel} placeholder={c.namePlaceholder} />
        <Select label={c.langLabel} options={c.langs} />
        <Switch checked={push} onChange={setPush}>{c.push}</Switch>
        <Switch checked={sound} onChange={setSound}>{c.sound}</Switch>
      </div>
      <div className="sx-actions">
        <Button>{c.save}</Button>
      </div>
    </div>
  );
}

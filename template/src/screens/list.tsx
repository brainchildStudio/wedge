import { useState } from "react";
import { t } from "../copy";
import { Button, Chip, List, ListRow } from "../components";
import "./sample.css";

export const meta = {
  id: "list",
  name: t.screens.samples.list.name,
  next: [{ to: "settings", when: t.screens.samples.list.toSettings }],
};

export default function ListScreen() {
  const c = t.screens.samples.list;
  const [filter, setFilter] = useState(0);
  return (
    <div className="sx">
      <h2 className="sx-title">{c.title}</h2>
      <div className="sx-chips" role="group" aria-label={c.title}>
        {c.chips.map((label, i) => (
          <Chip key={label} selected={i === filter} onClick={() => setFilter(i)}>{label}</Chip>
        ))}
      </div>
      <List label={c.title}>
        {c.rows.map((r) => (
          <ListRow key={r.title} title={r.title} description={r.description} trailing={r.trailing} onClick={() => {}} />
        ))}
      </List>
      <div className="sx-actions">
        <Button variant="secondary">{c.action}</Button>
      </div>
    </div>
  );
}

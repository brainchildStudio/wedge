import { useEffect, useState, type ReactNode } from "react";
import { buildTokens, type Dials } from "../../scripts/tokens-engine.mjs";
import { t } from "../copy";
import { dials as initial } from "../dials";
import {
  Button, Card, Chip, Dialog, DialogStatic, EmptyState, Input, List, ListRow, Select, Switch, Table, Tabs, Toast, ToastRegion,
} from "../components";

const c = t.components;
const s = c.sample;
const STATES = ["default", "hover", "focus", "pressed"] as const;
const mark = (st: string) => (st === "default" ? undefined : st);

function Spec({ id, children }: { id: keyof typeof c.sections; children: ReactNode }) {
  return (
    <section className="spec">
      <h2>{c.sections[id].name}</h2>
      <p className="hint">{c.sections[id].note}</p>
      <div className="spec-grid">{children}</div>
    </section>
  );
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="spec-cell">
      <small>{label}</small>
      {children}
    </div>
  );
}

const range = (label: string, value: number, min: number, max: number, step: number, on: (v: number) => void) => (
  <label className="ui-field">
    <span className="ui-label">{label} {value}</span>
    <input className="dial-range" type="range" min={min} max={max} step={step} value={value} onChange={(e) => on(Number(e.target.value))} />
  </label>
);

export default function Components() {
  const [d, setD] = useState<Dials>(initial);
  const [dark, setDark] = useState(false);
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState(0);
  const [tab, setTab] = useState("overview");
  const [row, setRow] = useState(0);
  const [pick, setPick] = useState(false);
  const [rowId, setRowId] = useState("b");
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<"default" | "danger" | null>(null);

  // 다이얼 미리보기: 토큰 CSS 를 하나 더 얹고, 페이지를 떠나면 걷어냄
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = buildTokens(d).css;
    document.head.append(el);
    return () => el.remove();
  }, [d]);

  const set = <K extends keyof Dials>(k: K, v: Dials[K]) => setD((p) => ({ ...p, [k]: v }));
  const cols = s.columns;

  return (
    <>
      <h1>{c.title}</h1>
      <p className="lead">{c.lead}</p>
      <div className="preview" data-theme={dark ? "dark" : undefined}>
        <div className="dial-bar" role="group" aria-label={c.dials.title}>
          <label className="ui-field">
            <span className="ui-label">{c.dials.brand}</span>
            <input className="dial-color" type="color" value={d.brand} onChange={(e) => set("brand", e.target.value)} />
          </label>
          <Select label={c.dials.neutral} value={d.neutral} onChange={(e) => set("neutral", e.target.value)}
            options={Object.entries(c.neutral).map(([value, label]) => ({ value, label }))} />
          {range(c.dials.radius, d.radius, 0, 24, 2, (v) => set("radius", v))}
          {range(c.dials.scale, d.scale, 80, 130, 5, (v) => set("scale", v))}
          <Select label={c.dials.density} value={d.density} onChange={(e) => set("density", e.target.value)}
            options={Object.entries(c.density).map(([value, label]) => ({ value, label }))} />
          <Switch checked={dark} onChange={setDark}>{c.dials.dark}</Switch>
          <Button variant="ghost" onClick={() => { setD(initial); setDark(false); }}>{c.dials.reset}</Button>
        </div>
        <p className="hint">{c.previewNote}</p>

        <Spec id="button">
          {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
            <div key={v} className="spec-row">
              <span className="spec-name">{c.variant[v]}</span>
              {STATES.map((st) => (
                <Cell key={st} label={c.state[st]}>
                  <Button variant={v} data-state={mark(st)}>{s.save}</Button>
                </Cell>
              ))}
              <Cell label={c.state.disabled}><Button variant={v} disabled>{s.save}</Button></Cell>
            </div>
          ))}
        </Spec>

        <Spec id="input">
          {STATES.map((st) => (
            <Cell key={st} label={c.state[st]}>
              <Input label={s.name} placeholder={s.namePlaceholder} hint={s.nameHint} data-state={mark(st)} />
            </Cell>
          ))}
          <Cell label={c.state.error}><Input label={s.name} defaultValue="" error={s.nameError} /></Cell>
          <Cell label={c.state.disabled}><Input label={s.name} placeholder={s.namePlaceholder} disabled /></Cell>
        </Spec>

        <Spec id="select">
          {STATES.map((st) => (
            <Cell key={st} label={c.state[st]}>
              <Select label={s.sort} options={s.sortOptions} data-state={mark(st)} />
            </Cell>
          ))}
          <Cell label={c.state.error}><Select label={s.sort} options={s.sortOptions} error={s.nameError} /></Cell>
          <Cell label={c.state.disabled}><Select label={s.sort} options={s.sortOptions} disabled /></Cell>
        </Spec>

        <Spec id="switch">
          {STATES.map((st) => (
            <Cell key={st} label={c.state[st]}><Switch checked={false} onChange={() => {}} data-state={mark(st)}>{s.notify}</Switch></Cell>
          ))}
          <Cell label={c.state.selected}><Switch checked={on} onChange={setOn}>{s.notify}</Switch></Cell>
          <Cell label={`${c.state.selected} ${c.state.hover}`}><Switch checked onChange={() => {}} data-state="hover">{s.notify}</Switch></Cell>
          <Cell label={c.state.disabled}><Switch checked={false} onChange={() => {}} disabled>{s.notify}</Switch></Cell>
          <Cell label={`${c.state.selected} ${c.state.disabled}`}><Switch checked onChange={() => {}} disabled>{s.notify}</Switch></Cell>
        </Spec>

        <Spec id="chip">
          {STATES.map((st) => (
            <Cell key={st} label={c.state[st]}><Chip data-state={mark(st)}>{s.chips[0]}</Chip></Cell>
          ))}
          <Cell label={c.state.selected}>
            <div className="spec-inline">
              {s.chips.map((label, i) => (
                <Chip key={label} selected={i === chip} onClick={() => setChip(i)}>{label}</Chip>
              ))}
            </div>
          </Cell>
          <Cell label={`${c.state.selected} ${c.state.hover}`}><Chip selected data-state="hover">{s.chips[0]}</Chip></Cell>
          <Cell label={c.state.disabled}><Chip disabled>{s.chips[0]}</Chip></Cell>
        </Spec>

        <Spec id="card">
          <Cell label={c.state.default}><Card title={s.cardTitle}>{s.cardBody}</Card></Cell>
          {(["hover", "focus", "pressed"] as const).map((st) => (
            <Cell key={st} label={c.state[st]}><Card title={s.cardTitle} onClick={() => {}} data-state={st}>{s.cardBody}</Card></Cell>
          ))}
          <Cell label={c.state.selected}><Card title={s.cardTitle} selected={pick} onClick={() => setPick(!pick)}>{s.cardBody}</Card></Cell>
          <Cell label={c.state.disabled}><Card title={s.cardTitle} onClick={() => {}} disabled>{s.cardBody}</Card></Cell>
        </Spec>

        <Spec id="row">
          <Cell label={c.state.default}>
            <List label={c.sections.row.name}>
              {s.rows.map((r, i) => (
                <ListRow key={r.title} title={r.title} description={r.description} trailing={s.rowTrailing} selected={i === row} onClick={() => setRow(i)} />
              ))}
            </List>
          </Cell>
          <Cell label={`${c.state.hover} / ${c.state.focus} / ${c.state.pressed} / ${c.state.disabled}`}>
            <List label={c.sections.row.name}>
              <ListRow title={s.rows[0].title} description={s.rows[0].description} onClick={() => {}} data-state="hover" />
              <ListRow title={s.rows[1].title} description={s.rows[1].description} onClick={() => {}} data-state="focus" />
              <ListRow title={s.rows[2].title} description={s.rows[2].description} onClick={() => {}} data-state="pressed" />
              <ListRow title={s.rows[0].title} description={s.rows[0].description} onClick={() => {}} disabled />
            </List>
          </Cell>
        </Spec>

        <Spec id="tabs">
          <Cell label={c.state.default}>
            <Tabs
              label={c.sections.tabs.name}
              value={tab}
              onChange={setTab}
              items={[
                { id: "overview", label: s.tabs.overview },
                { id: "screens", label: s.tabs.screens },
                { id: "history", label: s.tabs.history },
                { id: "locked", label: s.tabs.locked, disabled: true },
              ]}
            >
              {s.tabPanel}
            </Tabs>
          </Cell>
          <Cell label={`${c.state.hover} / ${c.state.focus} / ${c.state.pressed}`}>
            <Tabs
              label={c.sections.tabs.name}
              value="overview"
              onChange={() => {}}
              items={[
                { id: "overview", label: s.tabs.overview },
                { id: "screens", label: s.tabs.screens, "data-state": "hover" },
                { id: "history", label: s.tabs.history, "data-state": "pressed" },
                { id: "focus", label: s.tabs.locked, "data-state": "focus" },
              ]}
            />
          </Cell>
        </Spec>

        <Spec id="dialog">
          <Cell label={c.state.default}>
            <DialogStatic
              title={s.dialogTitle}
              actions={<><Button variant="secondary">{s.cancel}</Button><Button variant="danger">{s.remove}</Button></>}
            >
              {s.dialogBody}
            </DialogStatic>
          </Cell>
          <Cell label={s.dialogOpen}>
            <Button variant="secondary" onClick={() => setOpen(true)}>{s.dialogOpen}</Button>
          </Cell>
        </Spec>
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title={s.dialogTitle}
          actions={<><Button variant="secondary" onClick={() => setOpen(false)}>{s.cancel}</Button><Button variant="danger" onClick={() => setOpen(false)}>{s.remove}</Button></>}
        >
          {s.dialogBody}
        </Dialog>

        <Spec id="toast">
          <Cell label={c.state.default}><Toast action={{ label: s.retry, onClick: () => {} }} onClose={() => {}} closeLabel={s.close}>{s.toastDone}</Toast></Cell>
          <Cell label={c.variant.danger}><Toast tone="danger" action={{ label: s.retry, onClick: () => {} }} onClose={() => {}} closeLabel={s.close}>{s.toastFail}</Toast></Cell>
          <Cell label={s.toastOpen}>
            <div className="spec-inline">
              <Button variant="secondary" onClick={() => setToast("default")}>{s.toastOpen}</Button>
              <Button variant="secondary" onClick={() => setToast("danger")}>{s.toastFail}</Button>
            </div>
          </Cell>
        </Spec>
        {toast && (
          <ToastRegion>
            <Toast tone={toast} onClose={() => setToast(null)} closeLabel={s.close}>{toast === "danger" ? s.toastFail : s.toastDone}</Toast>
          </ToastRegion>
        )}

        <Spec id="empty">
          <Cell label={c.state.default}>
            <EmptyState title={s.emptyTitle} description={s.emptyBody} action={<Button>{s.emptyAction}</Button>} />
          </Cell>
        </Spec>

        <Spec id="table">
          <Cell label={`${c.state.default} / ${c.state.hover} / ${c.state.selected}`}>
            <Table
              caption={s.tableCaption}
              selectedId={rowId}
              onRowClick={(r) => setRowId(r.id)}
              rowAttrs={(r) => ({ "data-state": r.id === "c" ? "hover" : undefined })}
              columns={[
                { key: "name", header: cols.name },
                { key: "status", header: cols.status },
                { key: "updated", header: cols.updated },
                { key: "count", header: cols.count, align: "end" },
              ]}
              rows={s.tableRows}
            />
          </Cell>
        </Spec>
      </div>
    </>
  );
}

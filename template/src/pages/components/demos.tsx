import { useState, type ReactNode } from "react";
import { t } from "../../copy";
import {
  Button, Card, Chip, Dialog, DialogStatic, EmptyState, Input, List, ListRow, Select, Switch, Table, Tabs, Toast, ToastRegion,
} from "../../components";
import type { CompId } from "./meta";

const c = t.components;
const s = c.sample;
const STATES = ["default", "hover", "focus", "pressed"] as const;
const mark = (st: string) => (st === "default" ? undefined : st);

function Cell({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className="cp-cell" data-wide={wide || undefined}>
      <small>{label}</small>
      {children}
    </div>
  );
}

const Grid = ({ children }: { children: ReactNode }) => <div className="cp-cells">{children}</div>;

function ButtonDemo() {
  return (
    <div className="cp-matrix" role="group" aria-label={c.sections.button.name}>
      <span />
      {[...STATES, "disabled" as const].map((st) => <small key={st} className="cp-col">{c.state[st]}</small>)}
      {(["primary", "secondary", "tonal", "ghost", "danger"] as const).map((v) => (
        <div key={v} className="cp-matrix-row">
          <span className="cp-rowhead">{c.variant[v]}</span>
          {STATES.map((st) => <Button key={st} variant={v} data-state={mark(st)}>{s.save}</Button>)}
          <Button variant={v} disabled>{s.save}</Button>
        </div>
      ))}
    </div>
  );
}

function InputDemo() {
  return (
    <Grid>
      {STATES.map((st) => (
        <Cell key={st} label={c.state[st]}><Input label={s.name} placeholder={s.namePlaceholder} hint={s.nameHint} data-state={mark(st)} /></Cell>
      ))}
      <Cell label={c.state.error}><Input label={s.name} defaultValue="" error={s.nameError} /></Cell>
      <Cell label={c.state.disabled}><Input label={s.name} placeholder={s.namePlaceholder} disabled /></Cell>
    </Grid>
  );
}

function SelectDemo() {
  return (
    <Grid>
      {STATES.map((st) => (
        <Cell key={st} label={c.state[st]}><Select label={s.sort} options={s.sortOptions} data-state={mark(st)} /></Cell>
      ))}
      <Cell label={c.state.error}><Select label={s.sort} options={s.sortOptions} error={s.nameError} /></Cell>
      <Cell label={c.state.disabled}><Select label={s.sort} options={s.sortOptions} disabled /></Cell>
    </Grid>
  );
}

function SwitchDemo() {
  const [on, setOn] = useState(true);
  return (
    <Grid>
      {STATES.map((st) => (
        <Cell key={st} label={c.state[st]}><Switch checked={false} onChange={() => {}} data-state={mark(st)}>{s.notify}</Switch></Cell>
      ))}
      <Cell label={c.state.selected}><Switch checked={on} onChange={setOn}>{s.notify}</Switch></Cell>
      <Cell label={`${c.state.selected} ${c.state.hover}`}><Switch checked onChange={() => {}} data-state="hover">{s.notify}</Switch></Cell>
      <Cell label={c.state.disabled}><Switch checked={false} onChange={() => {}} disabled>{s.notify}</Switch></Cell>
      <Cell label={`${c.state.selected} ${c.state.disabled}`}><Switch checked onChange={() => {}} disabled>{s.notify}</Switch></Cell>
    </Grid>
  );
}

function ChipDemo() {
  const [chip, setChip] = useState(0);
  return (
    <Grid>
      {STATES.map((st) => (
        <Cell key={st} label={c.state[st]}><Chip data-state={mark(st)}>{s.chips[0]}</Chip></Cell>
      ))}
      <Cell label={c.state.selected}>
        <div className="cp-inline">
          {s.chips.map((label, i) => <Chip key={label} selected={i === chip} onClick={() => setChip(i)}>{label}</Chip>)}
        </div>
      </Cell>
      <Cell label={`${c.state.selected} ${c.state.hover}`}><Chip selected data-state="hover">{s.chips[0]}</Chip></Cell>
      <Cell label={c.state.disabled}><Chip disabled>{s.chips[0]}</Chip></Cell>
    </Grid>
  );
}

function CardDemo() {
  const [pick, setPick] = useState(false);
  return (
    <Grid>
      <Cell label={c.state.default}><Card title={s.cardTitle}>{s.cardBody}</Card></Cell>
      {(["hover", "focus", "pressed"] as const).map((st) => (
        <Cell key={st} label={c.state[st]}><Card title={s.cardTitle} onClick={() => {}} data-state={st}>{s.cardBody}</Card></Cell>
      ))}
      <Cell label={c.state.selected}><Card title={s.cardTitle} selected={pick} onClick={() => setPick(!pick)}>{s.cardBody}</Card></Cell>
      <Cell label={c.state.disabled}><Card title={s.cardTitle} onClick={() => {}} disabled>{s.cardBody}</Card></Cell>
    </Grid>
  );
}

function RowDemo() {
  const [row, setRow] = useState(0);
  const r = s.rows;
  return (
    <Grid>
      <Cell label={`${c.state.default} / ${c.state.selected}`}>
        <List label={c.sections.row.name}>
          {r.map((x, i) => <ListRow key={x.title} title={x.title} description={x.description} trailing={s.rowTrailing} selected={i === row} onClick={() => setRow(i)} />)}
        </List>
      </Cell>
      <Cell label={`${c.state.hover} / ${c.state.focus} / ${c.state.pressed} / ${c.state.disabled}`}>
        <List label={c.sections.row.name}>
          <ListRow title={r[0].title} description={r[0].description} onClick={() => {}} data-state="hover" />
          <ListRow title={r[1].title} description={r[1].description} onClick={() => {}} data-state="focus" />
          <ListRow title={r[2].title} description={r[2].description} onClick={() => {}} data-state="pressed" />
          <ListRow title={r[0].title} description={r[0].description} onClick={() => {}} disabled />
        </List>
      </Cell>
    </Grid>
  );
}

function TabsDemo() {
  const [tab, setTab] = useState("overview");
  const name = c.sections.tabs.name;
  return (
    <Grid>
      <Cell wide label={c.state.default}>
        <Tabs
          label={name}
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
      <Cell wide label={`${c.state.hover} / ${c.state.pressed} / ${c.state.focus}`}>
        <Tabs
          label={name}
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
    </Grid>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Grid>
      <Cell label={c.state.default}>
        <DialogStatic title={s.dialogTitle} actions={<><Button variant="secondary">{s.cancel}</Button><Button variant="danger">{s.remove}</Button></>}>
          {s.dialogBody}
        </DialogStatic>
      </Cell>
      <Cell label={s.dialogOpen}>
        <Button variant="secondary" onClick={() => setOpen(true)}>{s.dialogOpen}</Button>
      </Cell>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={s.dialogTitle}
        actions={<><Button variant="secondary" onClick={() => setOpen(false)}>{s.cancel}</Button><Button variant="danger" onClick={() => setOpen(false)}>{s.remove}</Button></>}
      >
        {s.dialogBody}
      </Dialog>
    </Grid>
  );
}

function ToastDemo() {
  const [toast, setToast] = useState<"default" | "danger" | null>(null);
  return (
    <Grid>
      <Cell label={c.state.default}><Toast action={{ label: s.retry, onClick: () => {} }} onClose={() => {}} closeLabel={s.close}>{s.toastDone}</Toast></Cell>
      <Cell label={c.variant.danger}><Toast tone="danger" action={{ label: s.retry, onClick: () => {} }} onClose={() => {}} closeLabel={s.close}>{s.toastFail}</Toast></Cell>
      <Cell label={s.toastOpen}>
        <div className="cp-inline">
          <Button variant="secondary" onClick={() => setToast("default")}>{s.toastOpen}</Button>
          <Button variant="secondary" onClick={() => setToast("danger")}>{s.toastFail}</Button>
        </div>
      </Cell>
      {toast && (
        <ToastRegion>
          <Toast tone={toast} onClose={() => setToast(null)} closeLabel={s.close}>{toast === "danger" ? s.toastFail : s.toastDone}</Toast>
        </ToastRegion>
      )}
    </Grid>
  );
}

function EmptyDemo() {
  return (
    <Grid>
      <Cell wide label={c.state.default}>
        <EmptyState title={s.emptyTitle} description={s.emptyBody} action={<Button>{s.emptyAction}</Button>} />
      </Cell>
    </Grid>
  );
}

function TableDemo() {
  const [rowId, setRowId] = useState("b");
  const cols = s.columns;
  return (
    <Grid>
      <Cell wide label={`${c.state.default} / ${c.state.hover} / ${c.state.selected}`}>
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
    </Grid>
  );
}

export const DEMOS: Record<CompId, () => React.JSX.Element> = {
  button: ButtonDemo, input: InputDemo, select: SelectDemo, switch: SwitchDemo, chip: ChipDemo, card: CardDemo,
  row: RowDemo, tabs: TabsDemo, dialog: DialogDemo, toast: ToastDemo, empty: EmptyDemo, table: TableDemo,
};

// 전체 보기 카드의 작은 미리보기. 누르는 동작은 없고 보기만 함
const noop = () => {};
export const MINIS: Record<CompId, () => React.JSX.Element> = {
  button: () => <div className="cp-inline"><Button>{s.save}</Button><Button variant="tonal">{s.save}</Button><Button variant="secondary">{s.cancel}</Button></div>,
  input: () => <Input label={s.name} placeholder={s.namePlaceholder} />,
  select: () => <Select label={s.sort} options={s.sortOptions} />,
  switch: () => <div className="cp-mini-col"><Switch checked onChange={noop}>{s.notify}</Switch><Switch checked={false} onChange={noop}>{s.notify}</Switch></div>,
  chip: () => <div className="cp-inline">{s.chips.map((l, i) => <Chip key={l} selected={i === 0}>{l}</Chip>)}</div>,
  card: () => <Card title={s.cardTitle}>{s.cardBody}</Card>,
  row: () => <List label={c.sections.row.name}>{s.rows.slice(0, 2).map((x, i) => <ListRow key={x.title} title={x.title} description={x.description} selected={i === 0} onClick={noop} />)}</List>,
  tabs: () => <Tabs label={c.sections.tabs.name} value="overview" onChange={noop} items={[{ id: "overview", label: s.tabs.overview }, { id: "screens", label: s.tabs.screens }, { id: "history", label: s.tabs.history }]} />,
  dialog: () => <DialogStatic title={s.dialogTitle}>{s.dialogBody}</DialogStatic>,
  toast: () => <Toast onClose={noop} closeLabel={s.close}>{s.toastDone}</Toast>,
  empty: () => <EmptyState title={s.emptyTitle} />,
  table: () => <Table columns={[{ key: "name", header: s.columns.name }, { key: "status", header: s.columns.status }]} rows={s.tableRows.slice(0, 2)} />,
};

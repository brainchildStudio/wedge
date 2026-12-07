import css from "../../components/components.css?raw";

export const IDS = ["button", "input", "select", "switch", "chip", "card", "row", "tabs", "dialog", "toast", "empty", "table"] as const;
export type CompId = (typeof IDS)[number];

// 컴포넌트가 쓰는 CSS 클래스 접두. 토큰 목록은 components.css 에서 읽어 와 항상 실제 값과 같음
const PREFIX: Record<CompId, string[]> = {
  button: [".ui-btn"],
  input: [".ui-input", ".ui-field", ".ui-label", ".ui-msg"],
  select: [".ui-select"],
  switch: [".ui-switch"],
  chip: [".ui-chip"],
  card: [".ui-card"],
  row: [".ui-row", ".ui-list"],
  tabs: [".ui-tab"],
  dialog: [".ui-dialog"],
  toast: [".ui-toast"],
  empty: [".ui-empty"],
  table: [".ui-table"],
};

const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1], vars: [...m[2].matchAll(/var\((--[a-z0-9-]+)/g)].map((v) => v[1]) }));

export function tokensOf(id: CompId): string[] {
  const hit = new Set<string>();
  for (const r of rules) if (PREFIX[id].some((p) => r.sel.includes(p))) r.vars.forEach((v) => hit.add(v));
  return [...hit].sort();
}

export const GROUPS = ["color", "space", "radius", "text", "other"] as const;
export type Group = (typeof GROUPS)[number];
export const groupOf = (name: string): Group => {
  if (/^--(accent|secondary|danger|border|surface|overlay)(-|$)/.test(name) || /^--text-(default|muted)$/.test(name)) return "color";
  if (name.startsWith("--space-")) return "space";
  if (name.startsWith("--radius-")) return "radius";
  if (name.startsWith("--text-")) return "text";
  return "other";
};

export const USAGE: Record<CompId, string> = {
  button: `import { Button } from "./components";

<Button variant="primary" onClick={save}>저장</Button>
<Button variant="secondary">취소</Button>
<Button variant="tonal">보조 색 톤</Button>
<Button variant="danger" disabled>삭제</Button>`,
  input: `import { Input } from "./components";

<Input
  label="이름"
  placeholder="이름 입력"
  hint="화면에 표시되는 이름"
  error={error}
/>`,
  select: `import { Select } from "./components";

<Select
  label="정렬"
  options={[{ value: "new", label: "최신순" }, { value: "name", label: "이름순" }]}
  onChange={(e) => setSort(e.target.value)}
/>`,
  switch: `import { Switch } from "./components";

<Switch checked={on} onChange={setOn}>알림 받기</Switch>`,
  chip: `import { Chip } from "./components";

<Chip selected={filter === "all"} onClick={() => setFilter("all")}>전체</Chip>`,
  card: `import { Card } from "./components";

<Card title="이번 주 요약">새 화면 3개, 수정 2개</Card>
<Card title="이번 주 요약" selected={picked} onClick={pick}>눌러서 선택</Card>`,
  row: `import { List, ListRow } from "./components";

<List label="설정">
  <ListRow title="프로필" description="이름과 연락처 확인" trailing="3개" onClick={open} />
</List>`,
  tabs: `import { Tabs } from "./components";

<Tabs
  label="화면 보기"
  value={tab}
  onChange={setTab}
  items={[{ id: "overview", label: "개요" }, { id: "history", label: "기록" }]}
>
  {panel}
</Tabs>`,
  dialog: `import { Dialog, Button } from "./components";

<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="화면 삭제"
  actions={<Button variant="danger" onClick={remove}>삭제</Button>}
>
  삭제하면 되돌릴 수 없음
</Dialog>`,
  toast: `import { Toast, ToastRegion } from "./components";

<ToastRegion>
  <Toast tone="danger" onClose={close} closeLabel="닫기">저장 실패</Toast>
</ToastRegion>`,
  empty: `import { EmptyState, Button } from "./components";

<EmptyState
  title="화면 없음"
  description="첫 화면을 추가하면 이곳에 표시"
  action={<Button>화면 추가</Button>}
/>`,
  table: `import { Table } from "./components";

<Table
  caption="최근 수정한 화면"
  columns={[{ key: "name", header: "화면" }, { key: "count", header: "요소", align: "end" }]}
  rows={rows}
  onRowClick={(row) => select(row.id)}
/>`,
};

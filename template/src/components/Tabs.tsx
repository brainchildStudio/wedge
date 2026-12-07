import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export type TabItem = { id: string; label: ReactNode; disabled?: boolean; "data-state"?: string };
export type TabsProps = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  children?: ReactNode;
};

export function Tabs({ items, value, onChange, label, children }: TabsProps) {
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);

  const onKeyDown = (e: KeyboardEvent) => {
    const at = enabled.indexOf(items.findIndex((it) => it.id === value));
    let next = -1;
    if (e.key === "ArrowRight") next = enabled[(at + 1) % enabled.length];
    else if (e.key === "ArrowLeft") next = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (e.key === "Home") next = enabled[0];
    else if (e.key === "End") next = enabled[enabled.length - 1];
    if (next < 0) return;
    e.preventDefault();
    onChange(items[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div className="ui-tabs">
      <div role="tablist" aria-label={label} className="ui-tablist" onKeyDown={onKeyDown}>
        {items.map((it, i) => (
          <button
            key={it.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="tab"
            id={`${uid}-tab-${it.id}`}
            aria-selected={it.id === value}
            aria-controls={`${uid}-panel`}
            tabIndex={it.id === value ? 0 : -1}
            disabled={it.disabled}
            data-state={it["data-state"]}
            className="ui-tab"
            onClick={() => onChange(it.id)}
          >
            {it.label}
          </button>
        ))}
      </div>
      {children !== undefined && (
        <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${value}`} className="ui-tabpanel">
          {children}
        </div>
      )}
    </div>
  );
}

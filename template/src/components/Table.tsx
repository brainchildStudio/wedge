import type { KeyboardEvent, ReactNode } from "react";

export type Column<T> = { key: string; header: ReactNode; align?: "end"; render?: (row: T) => ReactNode };
export type TableProps<T extends { id: string }> = {
  columns: Column<T>[];
  rows: T[];
  caption?: ReactNode;
  selectedId?: string;
  onRowClick?: (row: T) => void;
  rowAttrs?: (row: T) => Record<string, string | undefined>;
};

export function Table<T extends { id: string }>({ columns, rows, caption, selectedId, onRowClick, rowAttrs }: TableProps<T>) {
  const onKey = (e: KeyboardEvent, row: T) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick?.(row);
    }
  };
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              data-selected={row.id === selectedId ? "true" : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={onRowClick ? "ui-table-action" : undefined}
              onClick={onRowClick && (() => onRowClick(row))}
              onKeyDown={onRowClick && ((e) => onKey(e, row))}
              {...rowAttrs?.(row)}
            >
              {columns.map((c) => (
                <td key={c.key} data-align={c.align}>{c.render ? c.render(row) : (row as Record<string, ReactNode>)[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

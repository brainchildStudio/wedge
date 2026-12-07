import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export function List({ children, label }: { children: ReactNode; label?: string }) {
  return <ul className="ui-list" aria-label={label}>{children}</ul>;
}

export type ListRowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
};

// onClick 이 있으면 누를 수 있는 줄, 없으면 정보 줄
export function ListRow({ title, description, trailing, selected, onClick, className, ...rest }: ListRowProps) {
  const inner = (
    <>
      <span className="ui-row-main">
        <span className="ui-row-title">{title}</span>
        {description && <span className="ui-row-desc">{description}</span>}
      </span>
      {trailing && <span className="ui-row-trailing">{trailing}</span>}
    </>
  );
  return (
    <li>
      {onClick ? (
        <button type="button" className={cx("ui-row", "ui-row-action", className)} aria-current={selected ? "true" : undefined} onClick={onClick} {...rest}>
          {inner}
        </button>
      ) : (
        <div className={cx("ui-row", className)} aria-current={selected ? "true" : undefined}>{inner}</div>
      )}
    </li>
  );
}

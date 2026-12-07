import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
};

// onClick 이 있으면 버튼, 없으면 정적 카드
export function Card({ title, selected, disabled, onClick, className, children, ...rest }: CardProps) {
  const body = (
    <>
      {title && <h3 className="ui-card-title">{title}</h3>}
      {children}
    </>
  );
  if (!onClick) return <div className={cx("ui-card", className)} {...rest}>{body}</div>;
  return (
    <button
      type="button"
      className={cx("ui-card", "ui-card-action", className)}
      aria-pressed={selected === undefined ? undefined : selected}
      disabled={disabled}
      onClick={onClick as ButtonHTMLAttributes<HTMLButtonElement>["onClick"]}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {body}
    </button>
  );
}

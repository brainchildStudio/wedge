import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

export type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean };

export function Chip({ selected = false, type = "button", className, ...rest }: ChipProps) {
  return <button type={type} aria-pressed={selected} className={cx("ui-chip", className)} {...rest} />;
}

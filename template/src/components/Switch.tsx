import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role" | "children"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
};

export function Switch({ checked, onChange, children, className, ...rest }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={cx("ui-switch", className)} onClick={() => onChange(!checked)} {...rest}>
      <span className="ui-switch-track"><span className="ui-switch-thumb" /></span>
      <span>{children}</span>
    </button>
  );
}

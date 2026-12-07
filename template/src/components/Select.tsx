import type { ReactNode, SelectHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options: { value: string; label: string }[];
};

export function Select({ label, hint, error, id, className, options, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <span className="ui-select">
          <select className={cx("ui-select-el", className)} {...control} {...rest}>
            {options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </span>
      )}
    </Field>
  );
}

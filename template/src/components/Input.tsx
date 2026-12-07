import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import { Field } from "./Field";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode };

export function Input({ label, hint, error, id, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => <input className={cx("ui-input", className)} {...control} {...rest} />}
    </Field>
  );
}

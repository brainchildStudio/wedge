import { useId, type ReactNode } from "react";
import { cx } from "./cx";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };
type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  id?: string;
  children: (control: ControlProps) => ReactNode;
};

// 입력과 선택이 함께 쓰는 라벨, 도움말, 오류 문구 묶음
export function Field({ label, hint, error, id, children }: FieldProps) {
  const uid = useId();
  const cid = id ?? uid;
  const msg = error ?? hint;
  const mid = `${cid}-msg`;
  return (
    <div className="ui-field">
      <label htmlFor={cid} className="ui-label">{label}</label>
      {children({ id: cid, "aria-invalid": error ? true : undefined, "aria-describedby": msg ? mid : undefined })}
      {msg && <span id={mid} className={cx("ui-msg", error ? "ui-msg-error" : undefined)}>{msg}</span>}
    </div>
  );
}

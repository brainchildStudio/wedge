import type { ReactNode } from "react";
import { cx } from "./cx";

export type ToastProps = {
  tone?: "default" | "danger";
  children: ReactNode;
  action?: { label: string; onClick: () => void };
  onClose?: () => void;
  closeLabel?: string;
};

export function Toast({ tone = "default", children, action, onClose, closeLabel }: ToastProps) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("ui-toast", tone === "danger" && "ui-toast-danger")}>
      <span className="ui-toast-msg">{children}</span>
      {action && <button type="button" className="ui-toast-btn" onClick={action.onClick}>{action.label}</button>}
      {onClose && <button type="button" className="ui-toast-btn ui-toast-close" aria-label={closeLabel} onClick={onClose}>{"×"}</button>}
    </div>
  );
}

// 화면 아래 가운데에 토스트를 쌓는 자리
export function ToastRegion({ children }: { children: ReactNode }) {
  return <div className="ui-toast-region">{children}</div>;
}

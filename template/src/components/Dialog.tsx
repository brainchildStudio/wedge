import { useEffect, useId, useRef, type ReactNode } from "react";

type BodyProps = { title: ReactNode; titleId: string; children?: ReactNode; actions?: ReactNode };

function DialogBody({ title, titleId, children, actions }: BodyProps) {
  return (
    <div className="ui-dialog-body">
      <h2 id={titleId} className="ui-dialog-title">{title}</h2>
      {children && <div className="ui-dialog-text">{children}</div>}
      {actions && <div className="ui-dialog-actions">{actions}</div>}
    </div>
  );
}

export type DialogProps = { open: boolean; onClose: () => void; title: ReactNode; children?: ReactNode; actions?: ReactNode };

// 기본 dialog 요소 사용: 포커스 가두기와 Esc 닫기는 브라우저가 처리. 바깥 클릭도 닫음
export function Dialog({ open, onClose, title, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="ui-dialog" aria-labelledby={titleId} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <DialogBody title={title} titleId={titleId} actions={actions}>{children}</DialogBody>
    </dialog>
  );
}

// 견본용: 띄우지 않고 면만 보여 줌
export function DialogStatic({ title, children, actions }: Omit<BodyProps, "titleId">) {
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} className="ui-dialog-static">
      <DialogBody title={title} titleId={titleId} actions={actions}>{children}</DialogBody>
    </div>
  );
}

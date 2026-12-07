import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type FrameKind = "phone" | "pc";
// 실제 화면 크기. 보이는 크기는 칸에 맞춰 줄임
export const FRAME_SIZE = { phone: { w: 390, h: 844 }, pc: { w: 1280, h: 800 } } as const;

// 칸(.sp-box)의 크기는 CSS 가 정하고, 안의 화면은 칸에 맞는 비율로 줄여 가운데에 놓음
export function ScaledFrame({ kind, children, inert, onScale }: { kind: FrameKind; children: ReactNode; inert?: boolean; onScale?: (scale: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = FRAME_SIZE[kind];
  const [fit, setFit] = useState({ scale: 0, ox: 0, oy: 0 });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const scale = Math.min(el.clientWidth / w, el.clientHeight / h);
      setFit({ scale, ox: (el.clientWidth - w * scale) / 2, oy: (el.clientHeight - h * scale) / 2 });
      onScale?.(scale);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);

  return (
    <div ref={box} className="sp-box" data-kind={kind}>
      <div
        className="sp-device"
        data-kind={kind}
        style={{ width: w * fit.scale, height: h * fit.scale, left: fit.ox, top: fit.oy, visibility: fit.scale ? "visible" : "hidden" }}
      >
        <div
          className="sp-screen"
          {...(inert ? { inert: true, "aria-hidden": true } : {})}
          style={{ width: w, height: h, transform: `scale(${fit.scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

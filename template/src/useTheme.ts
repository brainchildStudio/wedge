import { useSyncExternalStore } from "react";

// 위 막대 전환이 바꾸는 html 의 data-theme 을 읽음. 다이얼 미리보기 영역이 같은 모드로 시작하게 함
const subscribe = (on: () => void) => {
  const mo = new MutationObserver(on);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};

export const useTheme = (): "light" | "dark" =>
  useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === "light" ? "light" : "dark"));

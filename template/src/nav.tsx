import type { ReactNode } from "react";

export type NavKey = "home" | "tokens" | "components" | "screens" | "flows" | "changes" | "review" | "figma" | "rules";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

// 메뉴가 늘어나면 이 배열에 한 줄 추가 (페이지는 App.tsx 의 pages 에도 등록)
export const nav: { key: NavKey; icon: ReactNode }[] = [
  { key: "home", icon: <Icon><path d="M4 11l8-7 8 7" /><path d="M6 10v9h4v-5h4v5h4v-9" /></Icon> },
  { key: "tokens", icon: <Icon><circle cx="12" cy="12" r="8" /><circle cx="9" cy="10" r="1" /><circle cx="14" cy="9" r="1" /><circle cx="15" cy="14" r="1" /></Icon> },
  { key: "components", icon: <Icon><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></Icon> },
  { key: "screens", icon: <Icon><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></Icon> },
  { key: "flows", icon: <Icon><rect x="3" y="4" width="6" height="5" rx="1.5" /><rect x="15" y="4" width="6" height="5" rx="1.5" /><rect x="9" y="15" width="6" height="5" rx="1.5" /><path d="M6 9v2h12V9M12 11v4" /></Icon> },
  { key: "changes", icon: <Icon><circle cx="12" cy="12" r="3" /><path d="M3 12h6M15 12h6" /></Icon> },
  { key: "review", icon: <Icon><path d="M5 5h14v10H10l-5 4z" /></Icon> },
  { key: "figma", icon: <Icon><path d="M5 8h13l-3-3M19 16H6l3 3" /></Icon> },
  { key: "rules", icon: <Icon><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" /></Icon> },
];

export const navIcon = (key: NavKey) => nav.find((n) => n.key === key)?.icon;

// 왼쪽 메뉴의 묶음. 라벨이 없는 묶음은 맨 위에 붙음
export const navGroups: { label?: "design" | "record" | "base"; keys: NavKey[] }[] = [
  { keys: ["home"] },
  { label: "design", keys: ["tokens", "components", "screens", "flows"] },
  { label: "record", keys: ["changes", "review"] },
  { label: "base", keys: ["figma", "rules"] },
];

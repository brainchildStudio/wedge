import { t } from "./copy";
import { edges, screens } from "./screens";
import { reviewsOf } from "./reviews";

// 「AI 에게 맡기기」 요청문. 홈과 화면 모음이 같이 씀: 화면 파일, 읽을 것, 요청, 앞뒤 화면, 열린 리뷰 댓글, 지킬 것, 끝났을 때 확인
export const buildRequest = (id: string, ask: string): string => {
  const r = t.home.request;
  const unique = (ids: string[]) => [...new Set(ids)];
  const prev = unique(edges.filter((e) => e.to === id).map((e) => e.from));
  const next = unique(edges.filter((e) => e.from === id).map((e) => e.to));
  const open = reviewsOf(id).filter((c) => !c.resolved);
  return [
    `${r.file}: ${screens.find((s) => s.meta.id === id)?.file ?? ""}`,
    `${r.read}: DESIGN.md, llms.txt, src/tokens.css`,
    `${r.ask}: ${ask || r.askEmpty}`,
    ...(prev.length ? [`${r.prev}: ${prev.join(", ")}`] : []),
    ...(next.length ? [`${r.next}: ${next.join(", ")}`] : []),
    ...(open.length ? [`${r.reviews}:`, ...open.map((c) => `- (${r.frame[c.frame]}) ${c.text}`)] : []),
    `${r.rules}: ${r.rulesBody}`,
    `${r.done}: ${r.doneBody(id)}`,
  ].join("\n");
};

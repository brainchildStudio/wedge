# AGENTS.md

Wedge(create-wedge) 생성기. 의존성 없는 node 스크립트(`bin/create.mjs`)와 `template/`.

- 시험: `pnpm test` (생성기를 임시 폴더에 돌려 파일과 치환 확인)
- `template/` 안 파일 수정 후에는 생성, `pnpm install && pnpm build` 까지 확인
- 템플릿에 회사 내부 도구 이름, 개인 경로, 계정, 프로젝트 이름을 넣지 않음
- 하네스의 구입 키트 코드(widgets, ui, catalog)를 가져오지 않음
- 긴 줄표(em-dash)와 세리프 글꼴 금지. 화면 문구는 한국어 명사형(en 은 영어)
- M2 끝: 컴포넌트 12종(template/src/components), ds-lint(template/scripts/ds-lint.mjs)
- M3 공통 기반: 흐름도(meta.next 정규화), 변경 기록(scripts/changes.mjs), 리뷰(reviews/, scripts/reviews-plugin.mjs)
- M3.5 피그마 토큰 왕복 기반: template/scripts/figma-engine.mjs, figma.mjs, 앱 「피그마」 메뉴. 12-07 실제 Figma 파일에서 push → 값 수정 → pull → read 왕복 확인(브랜드·반경 하나만 고쳐도 돌아옴). 컴포넌트 캡처는 pnpm figma capture <captureId>(12-07 실제 Figma 파일에 12종 들어감 확인)
- M4 연결: `pnpm measure`(참고 사이트 실측 -> 다이얼, `--from` 이 reference 기록), `pnpm tone`(ko 문구 말투 검사, en 은 꺼짐), 스튜디오 스킬 여섯(.claude, .agents), `pnpm shots`(폰 390, PC 1440 캡처와 넘침, 44px, 대비 검사), 요청문 강화(template/src/request.ts)
- 아직 안 한 것: 랜딩(wedge.brainchild.studio), M5 공개

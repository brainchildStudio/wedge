# AGENTS.md

Wedge(create-wedge) 생성기. 의존성 없는 node 스크립트(`bin/create.mjs`)와 `template/`.

- 시험: `pnpm test` (생성기를 임시 폴더에 돌려 파일과 치환 확인)
- `template/` 안 파일 수정 후에는 생성, `pnpm install && pnpm build` 까지 확인
- 템플릿에 회사 내부 도구 이름, 개인 경로, 계정, 프로젝트 이름을 넣지 않음
- 하네스의 구입 키트 코드(widgets, ui, catalog)를 가져오지 않음
- 긴 줄표(em-dash)와 세리프 글꼴 금지. 화면 문구는 한국어 명사형(en 은 영어)
- M2 끝: 컴포넌트 12종(template/src/components), ds-lint(template/scripts/ds-lint.mjs)
- M3 공통 기반: 흐름도(meta.next 정규화), 변경 기록(scripts/changes.mjs), 리뷰(reviews/, scripts/reviews-plugin.mjs)
- 아직 안 한 것: 피그마, Measure, 헤드리스 확인

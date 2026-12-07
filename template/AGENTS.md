# AGENTS.md

__NAME__ 디자인 작업 웹. Vite + React + TypeScript, 패키지 매니저는 pnpm.

## 명령

- `pnpm dev`: 토큰을 만들고 개발 서버 시작
- `pnpm build`: 토큰 생성, 타입 검사, 빌드
- `pnpm lint`: src 의 CSS, TSX 에서 토큰 밖 값(hex, rgb, px 등) 검사. 0 이어야 함
- `pnpm tokens`: `tokens/tokens.json` 에서 `src/tokens.css` 만 다시 생성
- `pnpm measure <주소|파일> [--write]`: 참고 사이트에서 다이얼 5개를 실측해 표로 출력, `--write` 면 `tokens/tokens.json` 에 반영(Chrome 필요)
- `pnpm tone`: 한국어 문구(`src/copy.ts`, `src/screens/*.tsx`)를 말투 규칙으로 검사, 0 이어야 함. dev, build 에서는 경고만
- `pnpm shots [화면 id]`: 폰 390, PC 1440 으로 캡처해 `shots/` 에 저장하고 가로 넘침, 44px 미만 터치, 글자 대비 4.5 미만을 `shots/report.json` 에 기록. 문제가 있으면 종료 코드 1
- `pnpm figma push | pull | read <받은.json> [--write]`: Figma 변수 왕복용 스크립트와 해석(`figma/` 는 생성물)
- `pnpm figma capture <captureId>`: 컴포넌트 전체 보기를 Figma 파일로 캡처(captureId 는 Figma MCP 의 generate_figma_design)

## 지킬 것

- 규칙 전문은 `DESIGN.md`, 요약은 `llms.txt`
- 색, 간격, 글자 크기는 토큰만 사용. `src/tokens.css` 는 생성물이라 고치지 않음
- 값을 바꾸려면 `tokens/tokens.json` 의 다이얼을 변경
- 화면 하나는 `src/screens/` 의 파일 하나, `meta` 를 함께 내보냄
- 스킬은 `.claude/skills/`, `.agents/skills/` 에 있음(실측값 그대로, 헤드리스 확인, 먼저 보기, 화면 하나는 에이전트 하나, 샘플 먼저, 한국어 화면 문구)
- 화면을 고친 뒤 `pnpm lint`, `pnpm tone`, `pnpm shots <화면 id>` 통과
- 긴 줄표(em-dash)와 세리프 글꼴 사용 금지

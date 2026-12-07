# AGENTS.md

__NAME__ 디자인 작업 웹. Vite + React + TypeScript, 패키지 매니저는 pnpm.

## 명령

- `pnpm dev`: 토큰을 만들고 개발 서버 시작
- `pnpm build`: 토큰 생성, 타입 검사, 빌드
- `pnpm lint`: src 의 CSS, TSX 에서 토큰 밖 값(hex, rgb, px 등) 검사. 0 이어야 함
- `pnpm tokens`: `tokens/tokens.json` 에서 `src/tokens.css` 만 다시 생성
- `pnpm figma push | pull | read <받은.json> [--write]`: Figma 변수 왕복용 스크립트와 해석(`figma/` 는 생성물)

## 지킬 것

- 규칙 전문은 `DESIGN.md`, 요약은 `llms.txt`
- 색, 간격, 글자 크기는 토큰만 사용. `src/tokens.css` 는 생성물이라 고치지 않음
- 값을 바꾸려면 `tokens/tokens.json` 의 다이얼을 변경
- 화면 하나는 `src/screens/` 의 파일 하나, `meta` 를 함께 내보냄
- 긴 줄표(em-dash)와 세리프 글꼴 사용 금지

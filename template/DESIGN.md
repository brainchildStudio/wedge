# DESIGN.md

__NAME__ 의 디자인 규칙. 화면을 만들거나 고치는 사람과 AI 는 이 문서의 토큰만 사용.

- 브랜드 색: `__COLOR__` (다이얼은 `tokens/tokens.json`)
- 토큰 CSS 는 `pnpm tokens` 로 `src/tokens.css` 에 생성. 직접 고치지 않음

## 1. 토큰 사용 규칙

1. 색은 `var(--surface-*)`, `var(--text-*)`, `var(--accent-*)`, `var(--border-*)` 만 사용. hex, rgb 값을 코드에 직접 쓰지 않음
2. 간격은 `--space-1` ~ `--space-8` (4, 8, 12, 16, 24, 32, 48, 64px) 에서 선택. 중간 값 금지
3. 글자 크기는 `--text-xs` ~ `--text-3xl` 에서 선택
4. 모서리는 `--radius-1` ~ `--radius-4`, 원형은 `--radius-full`
5. 누르는 것의 높이는 `--control-h` 이상(최소 44px 권장)
6. 값을 바꾸고 싶으면 코드가 아니라 `tokens/tokens.json` 의 다이얼을 변경

## 2. 색

| 역할 | 토큰 |
|---|---|
| 바닥(패널 뒤) | `--surface-floor` |
| 패널 면 | `--surface-canvas` |
| 카드 | `--surface-raised` |
| 눌린 바탕 | `--surface-sunken` |
| 선 | `--border-default` |
| 글자 | `--text-default` |
| 보조 글자 | `--text-muted` |
| 브랜드 | `--accent-default` |
| 브랜드 위 글자 | `--accent-on` |
| 브랜드 연한 바탕 | `--accent-soft` |
| 브랜드 글자 | `--accent-text` |

- 어두운 모드는 `data-theme="dark"` 를 붙여 전환
- 글자 색은 바탕 위에서 4.5:1 이상. 부족하면 엔진이 밝기를 밀어 맞춤

## 3. 글자

- 글꼴은 고딕 계열만 사용. 세리프(명조) 글꼴 금지
- 숫자가 바뀌는 곳은 `font-variant-numeric: tabular-nums`

## 4. 화면 파일

- 화면 하나는 `src/screens/` 의 파일 하나
- 파일마다 `meta` 를 내보냄: `id`, `name`, `next`(이어지는 화면 id 목록)
- 새 화면은 `src/screens/example.tsx` 를 복사해서 시작

## 5. 문구

- 버튼, 탭, 라벨은 명사형으로 작성 (예: `송금`, `내보내기`)
- 한 화면 안에서 말투를 섞지 않음
- 긴 줄표(em-dash)는 코드, 주석, 문서 어디에도 쓰지 않음. 쉼표, 하이픈, 괄호로 대체
- 가짜 숫자와 가짜 이름만 사용

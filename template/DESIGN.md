# DESIGN.md

__NAME__ 의 디자인 규칙. 화면을 만들거나 고치는 사람과 AI 는 이 문서의 토큰만 사용.

- 브랜드 색(주색): `__COLOR__`, 보조 색: `__SECONDARY__` (다이얼은 `tokens/tokens.json`. 보조 색이 브랜드 색과 같으면 한 색만 쓰는 모습)
- 토큰 CSS 는 `pnpm tokens` 로 `src/tokens.css` 에 생성. 직접 고치지 않음

## 1. 토큰 사용 규칙

1. 색은 `var(--surface-*)`, `var(--text-*)`, `var(--accent-*)`, `var(--secondary-*)`, `var(--border-*)` 만 사용. hex, rgb 값을 코드에 직접 쓰지 않음
2. 간격은 `--space-1` ~ `--space-8` (4, 8, 12, 16, 24, 32, 48, 64px) 에서 선택. 중간 값 금지
3. 글자 크기는 `--text-xs` ~ `--text-4xl` 에서 선택
4. 모서리는 `--radius-1` ~ `--radius-4`, 원형은 `--radius-full`. 화면 틀 패널은 `--panel-radius`, 패널 사이는 `--panel-gap`
5. 선 두께는 `--stroke-1`, `--stroke-2`
6. 누르는 것의 높이는 `--control-h` 이상(최소 44px 권장)
7. 값을 바꾸고 싶으면 코드가 아니라 `tokens/tokens.json` 의 다이얼을 변경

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
| 브랜드 선·눈금 | `--accent-mark` |
| 포커스 링 | `--focus-ring` |
| 보조 색 | `--secondary-default` |
| 보조 색 위 글자 | `--secondary-on` |
| 보조 색 연한 바탕 | `--secondary-soft` |
| 보조 색 글자 | `--secondary-text` |

- 두 색은 역할로 나누고 섞지 않음. 주색(`--accent-*`)은 주 버튼, 스위치 켜짐, 선택 표시. 밝게에서도 노랑 같은 밝은 브랜드 색은 면 채움 + `--accent-on` 글자로 쓰고, 글자로 쓸 때만 `--accent-text`. 선·막대 눈금은 `--accent-mark`, 포커스 외곽선은 `--focus-ring`. 보조 색(`--secondary-*`)은 버튼 `tonal`, 칩 선택, 탭 지시선, 링크 글자

- 기본은 어둡게(`<html data-theme="dark">`). 밝게는 `data-theme="light"`, 위 막대 전환이 바꾸고 기억함
- 기본 다이얼: 중성색 `warm`(따뜻한 어두운 바탕), 모서리 8, 글자 배율 100, 밀도 `regular`
- 글자 색은 바탕 위에서 4.5:1 이상. 부족하면 엔진이 밝기를 밀어 맞춤

## 3. 깊이와 빛

바닥 위에 둥근 패널이 떠 있는 구조. 깊이는 그림자보다 면 밝기 차와 위쪽 밝은 선으로 표현.

| 역할 | 토큰 | 쓰는 곳 |
|---|---|---|
| 위쪽 밝은 선 | `--edge-hi` | 패널, 카드, 알약 위쪽 안쪽 선 (`inset 0 var(--stroke-1) 0 var(--edge-hi)`). 밝게에서는 투명 |
| 입력 우물 | `--shadow-well` | 입력, 선택 상자처럼 한 단 꺼진 면의 안쪽 그림자 |
| 빛 | `--stage-light` | 무광 결이라 두 모드 모두 투명(호환용으로 남김) |
| 떠 있는 층 | `--shadow-1`, `--shadow-2` | 서랍, 대화상자, 알림처럼 위에 뜨는 것만 |

- 면은 무광. 1px 선과 면 밝기 차로 구분. 글로우, 그라데이션 장식 금지
- 유리(반투명, 흐림) 면은 쓰지 않음

## 4. 글자

- 글꼴은 `--font-sans`(Pretendard, `public/fonts` 에 내장, OFL). 고딕 계열만 사용. 세리프(명조) 글꼴 금지
- 소제목, 경로, 숫자 표기는 `--font-mono`
- 숫자가 바뀌는 곳은 `font-variant-numeric: tabular-nums`

## 5. 화면 파일

- 화면 하나는 `src/screens/` 의 파일 하나
- 파일마다 `meta` 를 내보냄: `id`, `name`, `next`(이어지는 화면. `"id"` 또는 `{ to: "id", when: "조건 문구" }`, 흐름도가 읽음)
- 리뷰 댓글은 `reviews/<화면 id>/<시각>.json` 파일 하나씩(`pnpm dev` 에서는 리뷰 화면이 바로 씀)
- `src/changes.result.json` 은 `scripts/changes.mjs` 가 git log 에서 만드는 생성물(변경 기록 화면이 읽음, 직접 고치지 않음)
- 새 화면은 `src/screens/example.tsx` 를 복사해서 시작

## 6. 문구

- 버튼, 탭, 라벨은 명사형으로 작성 (예: `송금`, `내보내기`)
- 한 화면 안에서 말투를 섞지 않음
- 긴 줄표(em-dash)는 코드, 주석, 문서 어디에도 쓰지 않음. 쉼표, 하이픈, 괄호로 대체
- 가짜 숫자와 가짜 이름만 사용

- `pnpm tone` 이 한국어 문구를 규칙으로 검사. 템플릿 기본 문구는 0건

## 7. 피그마

다이얼을 Figma 변수로 보내고, Figma 에서 고친 값을 다이얼로 되돌림. 웨지는 실행할 스크립트와 결과 해석만 만들고, Figma 쪽 실행은 사람이 Figma MCP 의 `use_figma` 로 함.

- 순서: (1) Figma MCP 연결, 대상 파일 열기 (2) `pnpm figma push` 로 만든 `figma/push.js` 를 `use_figma` 에 붙여 실행(같은 이름이 있으면 값만 갱신) (3) Figma 에서 변수 값 수정 (4) `pnpm figma pull` 의 `figma/pull.js` 를 실행해 받은 JSON 을 `figma/received.json` 으로 저장 (5) `pnpm figma read figma/received.json --write`. 앱의 피그마 메뉴도 같은 일
- 컬렉션 셋(무료 플랜은 모드가 하나라 밝게와 어둡게를 나눔): `<이름> 원시`(색 램프 `color/accent/50..900`, `color/neutral/*`, `size/space/*`, `size/radius/*`, `size/text/*`, `size/control-h`), `<이름> 밝게`와 `<이름> 어둡게`(시맨틱 색 `surface/*`, `text/*`, `border/*`, `accent/*`, `danger/*`. 램프와 같은 값이면 별칭). 변수마다 코드 구문에 css 이름(`var(--accent-default)`)
- 되돌리는 규칙: brand 는 첫 번째로 바뀐 것을 채택(원시 `color/accent/500`, 시맨틱 `accent/default` 밝게, 어둡게 순. 시맨틱 색만 고쳐도 brand 로 받음). radius, scale, density, neutral 은 그 다이얼이 만드는 변수들을 후보 값으로 엔진에 돌려 가장 가까운 것. 램프의 다른 단계, `accent/soft` 같은 파생 색만 고친 것은 무시(다이얼로 표현되지 않음)
- 되돌린 값도 저장은 `tokens/tokens.json` 의 다이얼로만. 색을 코드에 직접 쓰지 않음
- Figma 에 Pretendard 가 없을 수 있음. 글꼴은 변수로 보내지 않고 코드(`--font-sans`)가 정함
- 컴포넌트 캡처: Figma MCP 의 `generate_figma_design` 을 대상 fileKey 로 불러 captureId 를 받고 `pnpm figma capture <captureId> [--theme light]` 실행(헤드리스 Chrome 이 컴포넌트 전체 보기 12종을 보냄, 창 없음). 같은 도구에 captureId 를 넘겨 completed 확인. 캡처는 변수와 묶이지 않은 그림 틀

## 8. 실측과 확인

- `pnpm measure` 의 추정 규칙: brand 는 버튼과 링크의 채도 높은 색(면적 가중), neutral 은 낮은 채도 배경의 r-b 가중 평균(+2 이상 warm, -2 이하 cool), radius 는 컨트롤과 카드 반경의 중앙값(0 에서 24, 짝수), scale 은 본문 글자 px 중앙값을 16 으로 나눈 비율(80 에서 130), density 는 버튼과 입력 높이의 중앙값(48 이상 airy, 그 아래 regular. compact 는 44px 규칙과 부딪혀 제안하지 않음)
- 측정값도 저장은 `tokens/tokens.json` 의 다이얼로만
- `pnpm shots` 는 폰 390, PC 1440 에서 가로 넘침, 44px 미만 터치, 글자 대비 4.5 미만을 검사. 한 건이라도 있으면 실패

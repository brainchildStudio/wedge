# __NAME__

팀이 AI 와 함께 쓰는 디자인 작업 웹.

```bash
pnpm install
pnpm dev
```

- 토큰: `tokens/tokens.json` 의 다이얼 수정 후 `pnpm tokens`(dev, build 에서는 자동)
- 화면: `src/screens/` 에 파일 하나씩 추가
- 흐름도: 화면 `meta.next` 에서 생성. 변경 기록: `pnpm dev`, `pnpm build` 가 git log 에서 `src/changes.result.json` 생성
- 리뷰: 댓글은 `reviews/<화면 id>/<시각>.json` 파일 하나씩(`pnpm dev` 에서는 바로 저장, 배포본은 GitHub 새 파일 화면으로 PR)
- 규칙: `DESIGN.md`, `llms.txt`, `AGENTS.md`
- 피그마: `pnpm figma push` 가 `figma/push.js`, `pnpm figma pull` 이 `figma/pull.js` 를 만듦. 사람이 Figma MCP 의 `use_figma` 에 붙여 실행하고, 받은 JSON 을 `figma/received.json` 에 저장해 `pnpm figma read figma/received.json --write` 로 다이얼에 반영(앱의 피그마 메뉴에서도 가능). 컬렉션 셋은 `<이름> 원시`, `<이름> 밝게`, `<이름> 어둡게`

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

# Wedge (웨지)

`npm create wedge my-design` 한 줄로, 팀이 AI 와 함께 쓰는 디자인 작업 웹(토큰, 컴포넌트, 화면 모음, 규칙)을 세우는 생성기. 현재 M4(실측, 말투 검사, 스킬, 헤드리스 확인 연결)까지.

```bash
npm create wedge my-design            # 이름, 색, 언어를 물음
node bin/create.mjs my-design --yes --name "My Design" --color "#4f46e5" --lang ko
cd my-design && pnpm install && pnpm dev
```

- `template/`: 생성될 앱(Vite + React + TypeScript). `__NAME__ __SLUG__ __COLOR__ __LANG__ __REPO__ __REFERENCE__` 를 치환(`--from <주소>` 로 참고 사이트 기록, 끝에 `pnpm measure <주소> --write` 안내)
- `template/_en/`: 언어 en 일 때 덮어쓰는 영어 문서
- `tests/`: 생성기 시험 `pnpm test`
- 계획 정본: 스튜디오 조사 폴더의 starter-kit-plan.md

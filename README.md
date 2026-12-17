# Wedge

> Wedge is frozen at 0.2.0 and gets no new features. Token checks and PR checks for an existing repo continue in Fettle (`npx @brainchildstudio/fettle init`).
>
> 웨지는 새 기능을 더하지 않아요. 기존 레포의 토큰 검사와 PR 점검은 Fettle(`npx @brainchildstudio/fettle init`)에서 이어져요.

Scaffold a design workspace your team shares with AI agents, in one command.

```bash
npm create wedge@latest my-design
cd my-design && pnpm install && pnpm dev
```

The generator asks for a name, a brand color and a language (Korean or English). You get a Vite + React + TypeScript app with nine pages: home, tokens, components, screens, flows, changes, review, Figma and rules.

- **Tokens**: a few dials in `tokens/tokens.json` (brand, secondary, neutral temperature, radius, type scale, density) become 77 tokens for light and dark.
- **Components**: 12 basics that follow the dials. `pnpm lint` keeps screens on tokens.
- **Screens and flows**: one file per screen in `src/screens/`, flows drawn from each screen's `meta.next`.
- **Changes and review**: change log from `git log`, review comments saved as JSON files in the repo (no server).
- **Rules for agents**: `DESIGN.md`, `llms.txt`, `AGENTS.md` and six skills in `.claude/skills/` and `.agents/skills/`.
- **Measure**: `pnpm measure <url> --write` reads first tokens from a reference site (needs Chrome).
- **Check**: `pnpm shots` captures phone 390 and PC 1440 and flags overflow, small touch targets and low contrast.
- **Figma**: `pnpm figma push | pull | read` sends tokens to Figma variables and back.

Start from a reference site:

```bash
npm create wedge@latest my-design -- --from https://example.com
cd my-design && pnpm install && pnpm measure --write
```

Options: `--yes --name "My Design" --color "#4f46e5" --secondary "#ec4899" --lang en --repo owner/name --from <url>`.

Requires Node 20+ and pnpm.

- Site: https://wedge.brainchild.studio

## Develop

- `bin/create.mjs`: the generator, no dependencies
- `template/`: the generated app. `template/_en/` overrides docs when the language is English
- `landing/`: the landing page
- `pnpm test`: runs the generator into a temp folder and checks the output

## License

MIT. The bundled Pretendard font is under the SIL OFL 1.1 (`template/public/fonts/OFL.txt`).

---

# 웨지

팀이 AI 에이전트와 함께 쓰는 디자인 작업 웹을 명령 한 줄로 세워요.

```bash
npm create wedge@latest my-design
cd my-design && pnpm install && pnpm dev
```

이름, 브랜드 색, 언어(한국어·영어)를 묻고, 아홉 페이지(홈, 토큰, 컴포넌트, 화면, 흐름도, 변경 기록, 리뷰, 피그마, 규칙)를 가진 Vite + React + TypeScript 앱을 만들어요.

- **토큰**: `tokens/tokens.json` 의 다이얼 몇 개(브랜드, 보조색, 무채색 온도, 반경, 글자 크기 단계, 밀도)가 밝게·어둡게 토큰 77개가 돼요.
- **컴포넌트**: 다이얼을 따라가는 기본 12종이 들어 있어요. `pnpm lint` 가 화면이 토큰만 쓰는지 검사해요.
- **화면과 흐름도**: `src/screens/` 에 화면당 파일 하나, 각 화면의 `meta.next` 로 흐름도를 그려요.
- **변경 기록과 리뷰**: 변경 기록은 `git log` 에서, 리뷰 댓글은 레포 안 JSON 파일로 저장해요(서버 없음).
- **에이전트용 규칙**: `DESIGN.md`, `llms.txt`, `AGENTS.md` 와 `.claude/skills/`, `.agents/skills/` 의 스킬 여섯 개가 들어 있어요.
- **실측**: `pnpm measure <주소> --write` 로 참고 사이트에서 첫 토큰을 읽어요(Chrome 필요).
- **확인**: `pnpm shots` 가 폰 390·PC 1440 을 찍고 넘침, 작은 터치 영역, 낮은 대비를 잡아요.
- **피그마**: `pnpm figma push | pull | read` 로 토큰을 Figma 변수로 보냈다가 되돌려요.

Node 20 이상과 pnpm 이 필요해요. 라이선스는 MIT이고, 함께 든 Pretendard 글꼴은 SIL OFL 1.1이에요.

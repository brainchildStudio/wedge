# __NAME__

A design workspace the team uses together with AI.

```bash
pnpm install
pnpm dev
```

- Tokens: edit the dials in `tokens/tokens.json`, then `pnpm tokens` (automatic on dev and build)
- Screens: add one file per screen under `src/screens/`
- Flows: built from each screen `meta.next`. Changes: `pnpm dev` and `pnpm build` generate `src/changes.result.json` from git log
- Review: comments are one file each at `reviews/<screen id>/<timestamp>.json` (saved directly in `pnpm dev`, opened as a GitHub new file for a PR in the deployed build)
- Rules: `DESIGN.md`, `llms.txt`, `AGENTS.md`

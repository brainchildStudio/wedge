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
- Measure: `pnpm measure <url|file> [--write]` reads brand color, neutral temperature, radius, type scale and density from a reference site as first tokens (uses `reference` when no argument is given after `--from`, needs Chrome)
- Check: `pnpm shots [screen id]` captures phone 390 and PC 1440 and checks horizontal overflow, touch targets and text contrast into `shots/`
- Skills: `.claude/skills/`, `.agents/skills/`
- Rules: `DESIGN.md`, `llms.txt`, `AGENTS.md`
- Figma: `pnpm figma push` writes `figma/push.js` and `pnpm figma pull` writes `figma/pull.js`. A person pastes them into `use_figma` of the Figma MCP, saves the returned JSON as `figma/received.json`, and applies it with `pnpm figma read figma/received.json --write` (the Figma menu in the app does the same). The collection set is `<name> Primitives`, `<name> Light`, `<name> Dark`

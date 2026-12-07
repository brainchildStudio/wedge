# AGENTS.md

__NAME__ design workspace. Vite + React + TypeScript, pnpm.

## Commands

- `pnpm dev`: generate tokens and start the dev server
- `pnpm build`: generate tokens, type-check, build
- `pnpm tokens`: regenerate only `src/tokens.css` from `tokens/tokens.json`
- `pnpm measure <url|file> [--write]`: measure the 5 dials from a reference site and print a table, `--write` saves them to `tokens/tokens.json` (needs Chrome)
- `pnpm shots [screen id]`: capture phone 390 and PC 1440 into `shots/` and record horizontal overflow, touch targets under 44px and text contrast under 4.5 in `shots/report.json`. Exit code 1 on any problem
- `pnpm figma push | pull | read <received.json> [--write]`: scripts and parsing for the Figma variable round trip (`figma/` is generated)
- `pnpm figma capture <captureId>`: capture the component overview into a Figma file (captureId from generate_figma_design in the Figma MCP)

## Rules

- Full rules in `DESIGN.md`, summary in `llms.txt`
- Use tokens only for color, spacing and type size. `src/tokens.css` is generated, do not edit
- To change values, change the dials in `tokens/tokens.json`
- One screen is one file in `src/screens/`, exporting `meta`
- Skills live in `.claude/skills/` and `.agents/skills/` (copy measured values, headless check, look first, one screen one agent, samples first)
- After editing a screen, `pnpm lint` and `pnpm shots <screen id>` must pass
- No em-dashes and no serif fonts

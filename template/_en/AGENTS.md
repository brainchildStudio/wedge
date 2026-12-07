# AGENTS.md

__NAME__ design workspace. Vite + React + TypeScript, pnpm.

## Commands

- `pnpm dev`: generate tokens and start the dev server
- `pnpm build`: generate tokens, type-check, build
- `pnpm tokens`: regenerate only `src/tokens.css` from `tokens/tokens.json`
- `pnpm figma push | pull | read <received.json> [--write]`: scripts and parsing for the Figma variable round trip (`figma/` is generated)

## Rules

- Full rules in `DESIGN.md`, summary in `llms.txt`
- Use tokens only for color, spacing and type size. `src/tokens.css` is generated, do not edit
- To change values, change the dials in `tokens/tokens.json`
- One screen is one file in `src/screens/`, exporting `meta`
- No em-dashes and no serif fonts

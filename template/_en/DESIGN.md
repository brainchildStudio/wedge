# DESIGN.md

Design rules for __NAME__. People and AI that build or edit screens use only the tokens in this document.

- Brand color: `__COLOR__` (dials live in `tokens/tokens.json`)
- Token CSS is generated into `src/tokens.css` by `pnpm tokens`. Do not edit it by hand

## 1. Token rules

1. Color comes only from `var(--surface-*)`, `var(--text-*)`, `var(--accent-*)`, `var(--border-*)`. No hex or rgb values in code
2. Spacing uses `--space-1` to `--space-8` (4, 8, 12, 16, 24, 32, 48, 64px). No in-between values
3. Type size uses `--text-xs` to `--text-3xl`
4. Corners use `--radius-1` to `--radius-4`, circles use `--radius-full`
5. Touch targets are at least `--control-h` tall (44px minimum recommended)
6. To change a value, change a dial in `tokens/tokens.json`, not the code

## 2. Color

| Role | Token |
|---|---|
| Floor (behind panels) | `--surface-floor` |
| Panel face | `--surface-canvas` |
| Card | `--surface-raised` |
| Sunken background | `--surface-sunken` |
| Line | `--border-default` |
| Text | `--text-default` |
| Muted text | `--text-muted` |
| Brand | `--accent-default` |
| Text on brand | `--accent-on` |
| Soft brand background | `--accent-soft` |
| Brand text | `--accent-text` |

- Dark mode switches with `data-theme="dark"`
- Text contrast is at least 4.5:1 on its background. The engine nudges lightness when it falls short

## 3. Type

- Sans-serif families only. No serif fonts
- Numbers that change use `font-variant-numeric: tabular-nums`

## 4. Screen files

- One screen is one file in `src/screens/`
- Each file exports `meta`: `id`, `name`, `next` (ids of the following screens)
- Start a new screen by copying `src/screens/example.tsx`

## 5. Copy

- Buttons, tabs and labels are short and action-first
- Keep one voice within a screen
- No em-dashes in code, comments or docs. Use commas, hyphens or parentheses
- Use fake numbers and fake names only

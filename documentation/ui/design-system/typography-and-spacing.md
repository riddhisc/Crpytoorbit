# Typography, shape and spacing

Values below come from `web/src/theme.css`.

## Typeface

| Token | Value |
| --- | --- |
| `--font` | `"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif` |

Inter is bundled through `@fontsource/inter`, so the app does not load fonts from another site. Money amounts and quantities are right-aligned in tables.

## Shape

| Token or use | Value |
| --- | --- |
| `--r` (cards and panels) | 20px |
| Pills, buttons and chips | 99px (fully rounded) |
| Inner cards | 16px, 12px |
| Small blocks and bars | 6px |

## Spacing and layout

| Token | Value | Use |
| --- | --- | --- |
| `--shell-pad` | `clamp(20px, 3vw, 48px)` | Side padding of the page, so content uses the full width on large screens and keeps a small gutter on phones |
| `--page-pad` | 0 | Extra page padding hook |
| `--card-shadow` | `0 14px 34px -22px rgba(17, 17, 17, 0.25)` | Card elevation |

## Accessibility

- Text colours meet WCAG 2.1 AA at normal size (see [colours](colors.md)).
- Toggles use `aria-pressed` or `aria-expanded`; charts have text labels; headings are real headings, with some visually hidden (`sr-only`) where the design shows none.
- Focus is always visible, and menus, panels, the tour and the command palette work from the keyboard.

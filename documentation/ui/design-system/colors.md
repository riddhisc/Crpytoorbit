# Colours

Orbit Ledger uses one light theme. Every colour that components use is a CSS variable at the top of `web/src/theme.css`, so a dark theme can be added later by redefining the variables under `:root[data-theme="dark"]` without touching component styles.

![Colour palette](palette.svg)

Contrast ratios below follow WCAG 2.1 and were calculated from the hex values (text colour against the surface named).

## Surfaces

| Variable | Hex | Role | Notes |
| --- | --- | --- | --- |
| `--bg` | `#f6f7f9` | Application background |  |
| `--card` | `#ffffff` | Cards, panels, dialogs, inputs |  |
| `--chip-bg` | `#f0f1f4` | Chips, table header rows, skeleton blocks |  |
| `--line` | `#e9ebef` | Hairline dividers and card borders |  |
| `--page` | `#000000` | Backdrop behind the page shell |  |

## Text and borders

| Variable | Hex | Role | Contrast |
| --- | --- | --- | --- |
| `--ink` | `#111111` | Primary text, headings, primary buttons | 18.88 on white, 17.62 on background, 16.72 on chip |
| `--muted` | `#5f646c` | Secondary text and captions (normal size) | 5.96 on white, 5.56 on background, 5.27 on chip |
| `--faded` | `#7a7f87` | Large text only, such as the big stepper words | 4.03 on white, 3.76 on background, 3.57 on chip |
| `--soft` | `#b3b7be` | Decorative strokes; never used for text | 2.01 on white, 1.88 on background, 1.78 on chip |
| `--control-border` | `#7a7f87` | Borders of inputs and the drop zone | 4.03 on white, 3.76 on background, 3.57 on chip |

`--faded` and `--control-border` reach 3:1, which suits large text and non-text borders but not body text.

## Status colours

Each status has a fill colour for decoration, a darker ink for text, and a pale background tint.

| Status | Fill | Text ink | Background tint | Text contrast on tint |
| --- | --- | --- | --- | --- |
| Danger | `#c0392b` | `#a93226` | `#fbe4e1` | 5.45 |
| Warning | `#b7791f` | `#8a5a00` | `#fdf0d5` | 5.25 |
| OK | `#2f855a` | `#256b47` | `#e2f3ea` | 5.57 |

Variables: `--danger`, `--warn`, `--ok`, `--danger-ink`, `--warn-ink`, `--ok-ink`, `--danger-bg`, `--warn-bg`, `--ok-bg`.

## Overlay and glow

| Variable | Value | Role |
| --- | --- | --- |
| `--scrim` | `rgba(0, 0, 0, 0.35)` | Dimmed layer behind dialogs, the tour and side panels |
| `--glow-blue` | `rgba(191, 224, 251, 0.95)` | Soft background glow, bottom right |
| `--glow-pink` | `rgba(211, 111, 168, 0.7)` | Soft background glow |
| `--glow-lilac` | `rgba(201, 182, 236, 0.65)` | Soft background glow |
| `--card-shadow` | `0 14px 34px -22px rgba(17, 17, 17, 0.25)` | Card elevation |

## Fixed colours outside the variables

These appear directly in `theme.css` rules rather than as variables.

| Hex | Where | Notes |
| --- | --- | --- |
| `#b9a4f2` | `.tone-lilac`, the progress ring stroke, end of the bar gradient | Lilac accent |
| `#d98ab5` | `.tone-rose`, start of the bar gradient | Rose accent |
| `#efe39b` | `.tone-sun` | Yellow accent |
| `#3c4a63` | `.tone-sky` | Dark blue accent |
| `#2a2838` | `.tone-mist` | Dark violet accent |
| `#14121c` | Dark art panel | Near-black panel background |
| `#eceef1` | Loading shimmer | Gradient edge, with `--bg` in the middle |
| `#2f9e62` | Small status dot | Green |
| `#dff3e7` / `#1c6b41` | Tax guide badge: official | Background / text, 5.61:1 |
| `#fdf0d2` / `#7a5200` | Tax guide badge: partial | Background / text, 6.12:1 |

## Usage rules

- Use `--ink` for primary actions and the one highlighted item on a screen. Use accents sparingly.
- Put text on `--card`, `--bg` or `--chip-bg` only with `--ink` or `--muted`.
- Use the `-ink` status colours for text and the plain status colours for fills and dots.
- Never rely on colour alone: status badges always carry a word.
- Add a new colour as a variable in `theme.css` and list it here.

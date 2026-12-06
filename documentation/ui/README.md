# UI design

The interface was designed in two passes. Low-fidelity wireframes fixed the structure of each screen. A high-fidelity prototype then set colour, type, spacing and states. The React app implements that prototype in one light theme.

| Topic | File |
| --- | --- |
| Wireframes, low fidelity | [wireframes/README.md](wireframes/README.md) |
| High-fidelity design | [hi-fi/README.md](hi-fi/README.md) |
| Colours | [design-system/colors.md](design-system/colors.md) |
| Typography, shape and spacing | [design-system/typography-and-spacing.md](design-system/typography-and-spacing.md) |

## Design principles

- **One light theme.** Calm and high-contrast. No dark mode yet.
- **Plain language.** Every exception, empty state and error says what happened and what to do next.
- **Honest labels.** The tax figure is marked ESTIMATE, and a resolution choice says whether it changes the ledger.
- **One next step.** The Dashboard shows a single primary button, either Review exceptions or Open tax report.
- **Privacy by default.** One Hide amounts switch blurs every amount on every page.
- **Full-width layouts.** Content uses the whole page width, with cards and two-pane layouts where there is a lot to read (Help, Profile, Tax guide), not a narrow centred column.
- **Accessible.** Labelled controls, keyboard operation, text labels for charts, visible focus.
- **Phone-ready.** On a narrow screen the main links collapse behind a Menu button and tables scroll.

[Back to the documentation index](../README.md)

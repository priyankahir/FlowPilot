# Design system

How the interface stays consistent. The reasons behind it are in [DECISIONS.md](../DECISIONS.md#frontend-design-built).

## Where things are

| Part | Place |
| --- | --- |
| Colours, shadows, sizes and durations of both themes | [variables.css](../frontend/src/styles/variables.css) |
| Type scale and the `dark:` and `rail:` variants | [globals.css](../frontend/src/app/globals.css) |
| Focus ring, midnight panel, glass and skeletons | [common.css](../frontend/src/styles/common.css) |
| Animations | [motion.css](../frontend/src/styles/motion.css) |
| Primitives: button, card, field, table, badge, meter, score | [components/ui](../frontend/src/components/ui) |
| Patterns: page heading, two-column page, empty card, load error, dialog | [components/common](../frontend/src/components/common) |

## Colour

Components use the name of a token and never a value: `bg-(--bg-surface)`. Each colour has one meaning.

| Colour | Light | Dark | Meaning |
| --- | --- | --- | --- |
| Electric blue | `#2457D6` | `#4D7CFE` | Can be clicked, or is selected |
| Cyan | `#0E9FBA` | `#22C3DC` | Information |
| Green, amber, red | | | Success, warning, danger. Never decoration |
| Page background | `#F4F7FB` | `#0B1220` | |
| Card | `#FFFFFF` | `#151F30` | |

The midnight panel is the signature of the brand. It is dark in both themes. The home page opens and closes with `dark hero-panel`. Every other page has at most one `dark midnight-panel`.

A score is green from 90, amber from 50 and red below. `components/ui/score.tsx` is the only place that knows these limits.

Charts fill their bars with `--chart-fill`, the cyan for information in a tone that is calm enough for large areas in both themes. Every chart also offers its numbers as a table.

## Type and space

Inter in the weights 400, 500 and 600. The sizes are 13, 14, 15, 18, 24, 30, 40 and 56 px. Distances are multiples of 4 px, mostly 16 between fields and 24 between cards.

## Layout

- There is one sidebar for everybody. Admins see a group of their own below the normal sections. Its lists are named "All websites" and so on, so that they are not mistaken for the admin's own.
- The dashboard fills the space next to the sidebar, up to 1920 px. Public pages share `PublicFrame`, with a content width of 1152 px and a footer.
- Dashboard pages follow the width of `main` with container queries such as `@4xl/main:`, because the sidebar can be collapsed. Public pages use normal breakpoints.
- Where there is little room, a table becomes a list with two lines per row. Nothing scrolls sideways from 375 px upwards.
- A list with entries that open, such as the problems of a report, uses `DisclosureList`. It is at most 512 px or 70% of the window high and scrolls on its own, so the next card stays close. All entries start closed. On phones the page scrolls instead, because an area inside it would catch the finger.
- The Ask AI panel stands next to the page from 1280 px, and the page makes room for it with `--panel-space`. Below that it is a dialog above the page.
- Controls are 44 px high on touch layouts and 36 px high on desktops.

## Motion

Colours, menus and tooltips take 120 ms, dialogs and toasts 180 ms, the sidebar and the phone menu 260 ms. `prefers-reduced-motion` turns animations off.

## Fields

- Every field has a label above it and a placeholder with an example or a short instruction. `TextField` and `Select` require both, so a field without them does not compile.
- A placeholder disappears while typing. Rules, such as the length of a password, stay visible as a hint below the field.

## Messages

- A toast reports what has just happened: success, information or an error. It disappears, so whatever the user has to read stays on the page instead.
- A page that belongs to another role is never shown with an error. The user is led to a page of their own, and a toast gives the reason.

## Accessibility

- Text has a contrast of at least 4.5:1 in both themes.
- Everything that can have focus shows the same focus ring. Fields use their border and a halo instead.
- A state is always written out and never shown by colour alone.

## Adding a page

1. Start with `PageHeading`, then cards with `gap-6` between them. `PageColumns` puts facts next to a form.
2. Cover all states: a skeleton with the height of the content, `LoadError` with a retry, and `CardMessage` when there is nothing to list.
3. Use one primary button. Other actions are `outline` or `ghost`.
4. Look at it in both themes at 375, 768, 1280 and 1920 px, and with the sidebar collapsed.

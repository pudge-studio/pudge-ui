# Accessibility

Accessibility requirements for all pudge-ui components — color contrast ratios, focus management, screen reader support, and keyboard interaction patterns.

---

## Color Contrast

The ratios below are computed from the hex values in `tokens.md` with the WCAG 2.x formula. `npm run check:spec` recalculates them and fails if this table is wrong, so the numbers stay true when a colour changes.

How to read the table: normal text needs 4.5:1 to meet WCAG AA. Large text (24px, or about 19px bold) and interface parts such as icons, borders and indicator lights need 3:1.

- The text colours are a three-step scale: `--text-primary`, then `--text-secondary`, then `--text-muted`, each quieter than the one above it in both themes. All three pass 4.5:1 on every surface in both themes (the lowest is `--text-muted` on `--bg-surface` in the dark theme, 4.57:1, and on `--bg-inset` in the light theme, 4.65:1).
- Rule: only disabled text may fall below 4.5:1. Everything that is read must use one of the three text colours.
- Accent colours are mostly indicator lights, not body text. In the dark theme `--red-alert`, `--blue-info` and `--amber-dim` pass 3:1 but not 4.5:1 on `--bg-inset`; in the light theme `--amber`, `--green-on` and `--pink-action` do not reach 3:1 on `--bg-inset`.

| Text on surface | Theme | Ratio | Normal text (4.5:1) | Large text and icons (3:1) |
|---|---|---|---|---|
| `--text-primary` on `--bg-base` | Dark | 14.47:1 | Pass | Pass |
| `--text-primary` on `--bg-raised` | Dark | 13.43:1 | Pass | Pass |
| `--text-primary` on `--bg-surface` | Dark | 11.37:1 | Pass | Pass |
| `--text-primary` on `--bg-inset` | Dark | 15.11:1 | Pass | Pass |
| `--text-primary` on `--bg-panel` | Dark | 12.57:1 | Pass | Pass |
| `--text-secondary` on `--bg-base` | Dark | 9.45:1 | Pass | Pass |
| `--text-secondary` on `--bg-raised` | Dark | 8.78:1 | Pass | Pass |
| `--text-secondary` on `--bg-surface` | Dark | 7.43:1 | Pass | Pass |
| `--text-secondary` on `--bg-inset` | Dark | 9.87:1 | Pass | Pass |
| `--text-secondary` on `--bg-panel` | Dark | 8.21:1 | Pass | Pass |
| `--text-muted` on `--bg-base` | Dark | 5.82:1 | Pass | Pass |
| `--text-muted` on `--bg-raised` | Dark | 5.40:1 | Pass | Pass |
| `--text-muted` on `--bg-surface` | Dark | 4.57:1 | Pass | Pass |
| `--text-muted` on `--bg-inset` | Dark | 6.08:1 | Pass | Pass |
| `--text-muted` on `--bg-panel` | Dark | 5.05:1 | Pass | Pass |
| `--amber` on `--bg-inset` | Dark | 9.63:1 | Pass | Pass |
| `--green-on` on `--bg-inset` | Dark | 9.27:1 | Pass | Pass |
| `--red-alert` on `--bg-inset` | Dark | 3.53:1 | Fail | Pass |
| `--blue-info` on `--bg-inset` | Dark | 4.42:1 | Fail | Pass |
| `--pink-action` on `--bg-inset` | Dark | 6.41:1 | Pass | Pass |
| `--amber-dim` on `--bg-inset` | Dark | 3.88:1 | Fail | Pass |
| `--text-primary` on `--bg-base` | Light | 15.61:1 | Pass | Pass |
| `--text-primary` on `--bg-raised` | Light | 17.70:1 | Pass | Pass |
| `--text-primary` on `--bg-surface` | Light | 15.03:1 | Pass | Pass |
| `--text-primary` on `--bg-inset` | Light | 13.96:1 | Pass | Pass |
| `--text-primary` on `--bg-panel` | Light | 16.42:1 | Pass | Pass |
| `--text-secondary` on `--bg-base` | Light | 9.51:1 | Pass | Pass |
| `--text-secondary` on `--bg-raised` | Light | 10.79:1 | Pass | Pass |
| `--text-secondary` on `--bg-surface` | Light | 9.16:1 | Pass | Pass |
| `--text-secondary` on `--bg-inset` | Light | 8.51:1 | Pass | Pass |
| `--text-secondary` on `--bg-panel` | Light | 10.01:1 | Pass | Pass |
| `--text-muted` on `--bg-base` | Light | 5.19:1 | Pass | Pass |
| `--text-muted` on `--bg-raised` | Light | 5.89:1 | Pass | Pass |
| `--text-muted` on `--bg-surface` | Light | 5.00:1 | Pass | Pass |
| `--text-muted` on `--bg-inset` | Light | 4.65:1 | Pass | Pass |
| `--text-muted` on `--bg-panel` | Light | 5.46:1 | Pass | Pass |
| `--amber` on `--bg-inset` | Light | 1.60:1 | Fail | Fail |
| `--green-on` on `--bg-inset` | Light | 1.66:1 | Fail | Fail |
| `--red-alert` on `--bg-inset` | Light | 4.36:1 | Fail | Pass |
| `--blue-info` on `--bg-inset` | Light | 3.48:1 | Fail | Pass |
| `--pink-action` on `--bg-inset` | Light | 2.40:1 | Fail | Fail |
| `--amber-dim` on `--bg-inset` | Light | 3.97:1 | Fail | Pass |

## Focus Management

- Use native `<button>` elements for all interactive controls
- Browser default focus rings are preserved (not overridden)
- For custom controls (toggles, dials), add `tabindex="0"` and `role` attributes

## Screen Reader Text

```html
<span class="sr-only">Description for screen readers</span>
```
Uses the standard visually-hidden technique (1x1px, overflow hidden, clip rect).

## Keyboard Interaction Patterns

- **Buttons**: Enter/Space to activate
- **Toggles**: Space to toggle
- **Tabs**: Arrow keys to navigate, Enter to select
- **Steppers**: Arrow keys to increment/decrement
- **Accordion**: Enter/Space to expand/collapse

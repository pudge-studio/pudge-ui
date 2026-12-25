# Accessibility

Accessibility requirements for all pudge-ui components — color contrast ratios, focus management, screen reader support, and keyboard interaction patterns.

---

## Color Contrast

The ratios below are computed from the hex values in `tokens.md` with the WCAG 2.x formula. `npm run check:spec` recalculates them and fails if this table is wrong, so the numbers stay true when a colour changes.

How to read the table: normal text needs 4.5:1 to meet WCAG AA. Large text (24px, or 19px bold) and interface parts such as icons, borders and indicator lights need 3:1.

- `--text-primary` passes on every surface in both themes.
- `--text-secondary` passes on every surface in both themes, except `--bg-inset` in the light theme (4.49:1, just under the line).
- `--text-muted` is below 4.5:1 on every surface in both themes. This is a known limitation of the current palette.
- Accent colours are mostly indicator lights, not body text. In the light theme `--amber`, `--green-on` and `--pink-action` do not reach 3:1 on `--bg-inset`.

| Text on surface | Theme | Ratio | Normal text (4.5:1) | Large text and icons (3:1) |
|---|---|---|---|---|
| `--text-primary` on `--bg-base` | Dark | 12.64:1 | Pass | Pass |
| `--text-primary` on `--bg-raised` | Dark | 11.74:1 | Pass | Pass |
| `--text-primary` on `--bg-surface` | Dark | 9.94:1 | Pass | Pass |
| `--text-primary` on `--bg-inset` | Dark | 13.21:1 | Pass | Pass |
| `--text-primary` on `--bg-panel` | Dark | 10.99:1 | Pass | Pass |
| `--text-secondary` on `--bg-base` | Dark | 6.35:1 | Pass | Pass |
| `--text-secondary` on `--bg-raised` | Dark | 5.90:1 | Pass | Pass |
| `--text-secondary` on `--bg-surface` | Dark | 4.99:1 | Pass | Pass |
| `--text-secondary` on `--bg-inset` | Dark | 6.64:1 | Pass | Pass |
| `--text-secondary` on `--bg-panel` | Dark | 5.52:1 | Pass | Pass |
| `--text-muted` on `--bg-base` | Dark | 3.28:1 | Fail | Pass |
| `--text-muted` on `--bg-raised` | Dark | 3.05:1 | Fail | Pass |
| `--text-muted` on `--bg-surface` | Dark | 2.58:1 | Fail | Fail |
| `--text-muted` on `--bg-inset` | Dark | 3.43:1 | Fail | Pass |
| `--text-muted` on `--bg-panel` | Dark | 2.85:1 | Fail | Fail |
| `--amber` on `--bg-inset` | Dark | 9.63:1 | Pass | Pass |
| `--green-on` on `--bg-inset` | Dark | 9.27:1 | Pass | Pass |
| `--red-alert` on `--bg-inset` | Dark | 3.53:1 | Fail | Pass |
| `--blue-info` on `--bg-inset` | Dark | 4.42:1 | Fail | Pass |
| `--pink-action` on `--bg-inset` | Dark | 6.41:1 | Pass | Pass |
| `--amber-dim` on `--bg-inset` | Dark | 3.88:1 | Fail | Pass |
| `--text-primary` on `--bg-base` | Light | 12.95:1 | Pass | Pass |
| `--text-primary` on `--bg-raised` | Light | 14.69:1 | Pass | Pass |
| `--text-primary` on `--bg-surface` | Light | 12.46:1 | Pass | Pass |
| `--text-primary` on `--bg-inset` | Light | 11.58:1 | Pass | Pass |
| `--text-primary` on `--bg-panel` | Light | 13.62:1 | Pass | Pass |
| `--text-secondary` on `--bg-base` | Light | 5.02:1 | Pass | Pass |
| `--text-secondary` on `--bg-raised` | Light | 5.69:1 | Pass | Pass |
| `--text-secondary` on `--bg-surface` | Light | 4.83:1 | Pass | Pass |
| `--text-secondary` on `--bg-inset` | Light | 4.49:1 | Fail | Pass |
| `--text-secondary` on `--bg-panel` | Light | 5.28:1 | Pass | Pass |
| `--text-muted` on `--bg-base` | Light | 2.59:1 | Fail | Fail |
| `--text-muted` on `--bg-raised` | Light | 2.94:1 | Fail | Fail |
| `--text-muted` on `--bg-surface` | Light | 2.50:1 | Fail | Fail |
| `--text-muted` on `--bg-inset` | Light | 2.32:1 | Fail | Fail |
| `--text-muted` on `--bg-panel` | Light | 2.73:1 | Fail | Fail |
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

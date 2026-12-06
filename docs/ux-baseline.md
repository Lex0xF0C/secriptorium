# UX and accessibility baseline

Measured on the Phase 0 build, before the redesign, with Playwright and axe-core (WCAG 2.0/2.1/2.2 A and AA rules), at 1360 px, in light and dark mode. Screenshots are kept outside the repository.

## Findings before fixes

| Area | Finding | Severity |
|---|---|---|
| Advisory, CVD process | Form controls without an accessible name (label not associated) | critical |
| Advisory, VEX | Selects without an accessible name | critical |
| SBOM (light) | Hint text contrast 4.47:1 | serious |
| All screens (dark) | Badge contrast 3.88:1 | serious |
| Layout | CRA banner is 314 px tall on every screen; the first field starts at y = 610 to 927 px | usability |
| Layout | Ten flat tabs, no task grouping, no starting point for spreadsheet users | usability |
| Layout | Checks appear far below the input | usability |
| Text | Duplicated intro sentences (one removed in Phase 0) | usability |
| Responsive | No horizontal overflow at 390 px | pass |

## State after Phase 0 fixes

axe-core reports zero violations on all screens in light and dark mode. Fixes: accessible names on Advisory, VEX and CVD process controls; hint and badge colours moved to tokens with sufficient contrast.

## String inventory (English leaf strings per dictionary group)

ui 102, cvss 60, cvss4 86, vex 42, sbomUi 81, sbdAttestationItems 110, cvdProcessPhases 51, cvdProcessUi 28, craGuideUi 24, cvdPresets 27, cweText 36, presets 38, out 16, cvssUi 19.

Term counts that need one agreed spelling: VEX 13, SBOM 10, CVD 15, PSIRT 12, advisory 18, Generator 4, Tool 4, Guide 3.

## Open items for Phase 1

Task navigation, removal of the repeated banner, status summary above output, sticky Copy/Download bar, removal of the remaining gradient/shadow rules, keyboard-only walkthrough.

## Phase 1 result

Left task navigation (Start, Prepare, Inventory, Disclose, Reference), start page, CRA path page (no longer a banner on every screen), status summary above output, sticky Copy/Download bar, skip link, no gradients or shadows. axe-core: zero violations on all 10 pages at 1360 px and 390 px (light) and 1360 px (dark); no horizontal overflow at 390 px; keyboard-only tab order and Enter activation verified.

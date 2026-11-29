# Accessibility

Standard: WCAG 2.2 level AA. Method: axe-core in Playwright (Chromium) against the project's main page, run locally by the CLI or the Vet. The hosted site only shows saved results.

MVP (before axe is added): a static scan for `<img>` without `alt` in HTML/JSX/TSX files. It is labelled "basic image check" in the UI, not an accessibility audit.

## Checks we count
- Images without text alternatives (`image-alt`).
- Low colour contrast (`color-contrast`).
- Buttons, links and form fields without names or labels (`button-name`, `link-name`, `label`).
- Keyboard and screen reader reach: focusable controls, valid ARIA, page language, heading order, landmarks.

Severity comes from axe `impact` (critical, serious, moderate, minor) and feeds the Sight stat.

## Honesty rules
- Automated checks find only part of real issues. The UI says so: "Automated checks cover roughly a third of accessibility problems."
- A clean score is never described as "fully accessible".

## Fix rules for the Vet
- Fix the source code. No overlays or widgets.
- Alt text describes what the image shows and why it matters. Decorative images get `alt=""`.
- Contrast fixes use the nearest colour that reaches 4.5:1 (3:1 for large text) and keep the design intent.
- Re-run the check after each fix and show the before/after.
- Repo Ghoul's own UI must pass its own check.

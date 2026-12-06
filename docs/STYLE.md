# Secriptorium style guide

Status: draft for maintainer approval (gate G0). English first, Japanese summary at the end.

## 1. Purpose and tone

Secriptorium is a first step for people who still manage vulnerabilities, assets and versions in spreadsheets and need machine-readable output (CSAF, CycloneDX, SPDX, VEX), for example for CRA-driven PSIRT work. The interface should feel like a calm, classic desktop form: plain, predictable, and honest about limits.

## 2. Principles

1. Task first. Navigation is by what the person wants to do (Start, Prepare, Inventory, Disclose, Reference), not by file format.
2. Spreadsheet first. Every input mode accepts pasted cells from Excel before it offers a blank form.
3. Checks sit next to the input. A status summary (errors, warnings, notices) is shown above the output, not below it.
4. Be honest. Browser-only limits, specification ambiguities, and "current practice" versions are stated in the interface, once, where they matter.
5. Nothing is invented. Missing data stays missing and is flagged. Defaults are never presented as facts.
6. Nothing leaves the browser. No network calls, no storage beyond the current page. Saving means downloading a file.

## 3. Visual rules

- Fonts: system font stack only. No web fonts.
- Colour: neutral greys and one flat navy accent. Colours come only from `src/styles/tokens.css`; hex values elsewhere fail the tests.
- Severity colours use `--sev-*` and `--sev-*-ink` tokens and always appear with a text label.
- Shape: 2 px corners, 1 px borders. No shadows, gradients, pills, glassy panels, or decorative icons. Emoji are not allowed in code, strings, or documents.
- Spacing: the `--sp-1` to `--sp-6` scale. Type: the `--fs-*` scale.
- Dark mode follows the system setting and must meet the same contrast rules.
- No inline `style` attributes (the CSP forbids them).

| Token group | Names |
|---|---|
| Surface and text | `--bg --panel --ink --sub --line --field` |
| Accent | `--accent --accent-ink` |
| Controls | `--ctl --ctl-hi` |
| Warning | `--warn` |
| Severity | `--sev-critical/high/medium/low/none` and `-ink` |
| Type | `--fs-xs --fs-sm --fs-md --fs-base --fs-lg` |
| Space | `--sp-1 … --sp-6`, `--radius` |

## 4. Layout frame

- Left: task navigation. Top: one-line product header. No banner that repeats on every screen.
- Main area: input on the left; on the right a status summary, then the output with tabs, then a sticky bar with Copy and Download.
- A mode's explanation appears once, at the top of its input. Never repeat the same sentence in the intro, a hint and a tooltip.

## 5. Components

- Form field: a visible label, optional one-line hint, then the control. Every control has an accessible name.
- Buttons: one primary action per region; others are plain.
- Status summary: counts of errors, warnings and notices, each expandable; findings cite the specification test id where there is one.
- Notices about limits: a bordered block titled "Limits" or "Specification ambiguities", never red unless it blocks output.

## 6. Writing rules

- English is the primary language; Japanese is the secondary dictionary. Both dictionaries must stay in parity (tested).
- Sentence case for labels and headings. No exclamation marks, no emoji, no marketing words.
- One term per concept: PSIRT, CVD (coordinated vulnerability disclosure), SBOM, VEX, CSAF. Spell out on first use in each screen.
- Say "current-practice version" for CSAF 2.1 CS01; never call it a final standard.
- Do not give legal advice. CRA notes are preparation aids, not the ENISA reporting platform.

## 7. Accessibility (WCAG 2.2 AA)

- All controls are keyboard operable with a visible focus indicator.
- Text contrast at least 4.5:1 in light and dark mode.
- Every form control has a programmatic name; groups use `fieldset` and `legend`.
- Colour is never the only signal. Layout holds at 320 px width without horizontal scrolling.
- Checked with axe-core on every screen in light and dark mode before each gate.

## 8. Forbidden patterns (enforced in `tests/ui-rules.test.ts`)

Hex colours outside tokens, undefined `var(--x)`, emoji, inline styles, identical consecutive template lines, a sentence repeated inside one string, and more than 5 uses of gradient or shadow (to be reduced to zero in Phase 1).

## 9. Gate review checklist

1. Typecheck, tests and build pass in CI.
2. axe-core: zero violations on every screen, light and dark.
3. Keyboard-only walkthrough of each mode.
4. 390 px and 1360 px screenshots reviewed.
5. No new hard-coded colours, no new emoji, no duplicated text.
6. Both languages complete.

## 日本語要約

目的は、Excel で脆弱性・資産・バージョンを管理している担当者が、CRA 対応などで機械可読形式へ移る最初の一歩を支えることです。見た目は落ち着いた古典的な GUI とし、色は `tokens.css` の変数のみ、影・グラデーション・絵文字・装飾アイコンは使いません。ナビゲーションは作業単位（開始・準備・インベントリ・開示・参照）に再編し、検査結果は出力の上に表示します。ブラウザ内の制約と仕様の曖昧さは画面上で正直に示し、CSAF 2.1 は「最終版ではなくカレントプラクティス版」と明記します。アクセシビリティは WCAG 2.2 AA を目標に、axe-core で全画面を検査します。法的助言は行いません。

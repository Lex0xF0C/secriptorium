# AGENTS.md - AI Development Guidelines

This repository hosts **Secriptorium**, a browser-based, client-side tool that helps people publish and submit vulnerability information. Modes: security advisory authoring (Markdown), a CVSS v3.x / v4.0 calculator, SBOM / VEX authoring (CycloneDX JSON; SBOM also as SPDX 3.0.1 JSON-LD), CSAF 2.1 VEX authoring, `security.txt` (RFC 9116) generation, and CVD policy authoring. Further modes: CVD process tracking, Secure-by-Design evidence (SbD), a CRA guide panel, and GNA / BCP-06 support (**disabled in `App.vue` on purpose until quality is sufficient; do not enable without the maintainer's approval**). The advisory mode has an experimental CSAF 2.1 tab.

AI agents modifying this repository **MUST** follow the rules below.

---

## 1. Development Environment (Important)

- The maintainer has **no local development environment** and keeps operating through the GitHub web UI only. All changes are made through the GitHub.com web UI ("Add file" > "Create new file" / edit in browser) and built by **GitHub Actions**.
- Therefore: always provide **complete file contents** with the **exact repository path**, ready to paste. Avoid instructions that require running commands locally.
- Keep changes small and the build green. The first feedback loop is the Actions log; if a change may break the build, say so explicitly.
- Do not add dependencies lightly (see §2). There is no lockfile; `npm install` resolves ranges at build time.

## 2. Core Principles

- **Client-side only:** all input and processing stay in the user's browser. Never send data to any server. No `fetch`/XHR/WebSocket to external hosts.
- **Static hosting:** deployed to GitHub Pages. No backend, no database. No persistent storage (`localStorage` etc.) unless explicitly requested.
- **Minimal dependencies:** runtime dependency is `vue` only. Build tooling: `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc`, `@types/node`; tests: `vitest` (`npm test`, files in `tests/`; the maintainer approved adding it). Dev-only validators (maintainer-approved): `ajv`, `ajv-formats`, `@cyclonedx/cyclonedx-library` (schemas), `@secvisogram/csaf-validator-lib`, and Python `spdx-python-model` in CI; see `docs/OUTPUT-ASSURANCE.md`. A new output format needs a schema or model check there. Do not add other packages (UI kits, markdown renderers, state libraries, etc.) without explicit approval.
- **No JSON/file import** features that parse user-supplied files, unless explicitly requested (and then with strict validation).

## 3. Strict Security Rules

1. **No `v-html` and no `innerHTML`/`outerHTML`/`insertAdjacentHTML`.** Render user-controlled text only via `{{ }}`, `textContent`, or DOM APIs.
2. **Keep the CSP in `index.html` tight** (`default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `connect-src 'none'`). No `eval`, `new Function`, inline `<script>`, inline event handlers, or **any inline `style="…"` attribute in templates**. Use classes: global ones in `src/style.css`, component-specific ones in the component's `<style scoped>`.
3. **No external resources:** no CDN scripts, fonts, images, or stylesheets.

## 4. Structure

- `src/main.ts` – bootstrap. `src/App.vue` – shell and mode switching.
- `src/modes/` – one screen per mode (`AdvisoryMode.vue`, `CvssCalculatorMode.vue`, `SbomMode.vue`, `VexMode.vue`, `SecurityTxtMode.vue`, `CvdPolicyMode.vue`).
- `src/components/OutputPanel.vue` – shared output panel. Modes pass `OutputTab[]` (`src/lib/output.ts`); do not duplicate copy/save logic.
- `src/lib/` – pure TypeScript logic with **no Vue imports** (`cvss.ts`: CVSS v3.x calculation and metric texts; `cvss4.ts` / `cvss4-data.ts`: CVSS v4.0 base score (third-party port, see THIRD_PARTY_NOTICES.md); `advisory.ts`: form types and Markdown/CSAF generation (the CSAF code feeds the experimental CSAF tab); `i18n.ts` / `i18n-en.ts`: language switching and English texts; `cvd-process.ts`, `sbd-attestation.ts`, `gna.ts`: generators for those modes; `modes.ts`: shared `ModeKey`; `i18n-ja.ts`: Japanese texts, presets and CWE samples for advisory mode; `sbom.ts`: SBOM/VEX types, paste parsing, PURL, CycloneDX generation, checks, demo data; `spdx.ts`: SPDX 3.0.1 JSON-LD generation and notes; `csaf-check.ts`: CSAF structural self-checks; `vex.ts`: CSAF 2.1 VEX types, paste parsing, JSON generation, warnings; `security-txt.ts`: security.txt text generation; `cvd-policy.ts`: CVD policy Markdown generation; `output.ts`: output tab type). Keep it testable in isolation.
- `src/components/CvssPicker.vue` – metric picker bound to a vector string via `v-model`.
- `src/lib/table.ts` – shared reader for pasted Excel/CSV tables (delimiter detection, BOM, quotes). Use it for any new paste import, and show the column mapping preview (`ColumnMapper.vue`).
- `src/styles/tokens.css` – the only place for colours, type and spacing variables (light/dark). Hex colours elsewhere fail `tests/ui-rules.test.ts`.
- `src/style.css` – global styles that use the tokens.
- `docs/STYLE.md` – style guide (read before changing UI); `docs/ux-baseline.md` – accessibility baseline.
- `vite.config.ts` derives `base` from `GITHUB_REPOSITORY`; do not hard-code the repository name.

## 5. Input Handling & Output Policy

- User input is passed to Markdown as typed; Markdown syntax in free-text fields is **allowed** (documented in the README), not stripped.
- The title is single-line (`oneLine()`); table cells go through `esc()` (escapes `|`, line breaks to spaces).
- The on-screen preview is plain text (`<pre>{{ }}</pre>`); never render generated Markdown/JSON as HTML.
- **CVSS:** `src/lib/cvss.ts` computes the v3.0 / v3.1 base score from the vector (only the rounding function differs between the two). Do not alter the formulas without explicit instruction. After any change, verify known vectors for both versions (`AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` = 9.8; `S:C` with all High = 10.0; all `N` impacts = 0). **CVSS v4.0** (`src/lib/cvss4.ts`, data in `cvss4-data.ts`) is a TypeScript port of the FIRST.Org reference calculator (https://github.com/FIRSTdotorg/cvss-v4-calculator, BSD-2-Clause, Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors). Keep the copyright notice in both files, the full license text in `THIRD_PARTY_NOTICES.md` (a copy lives in `public/` so the deployed site carries it; a test keeps the two identical) and the attribution shown in the UI. Base metrics only: vectors with Threat, Environmental or Supplemental metrics are rejected, never scored as a base score. Do not hand-edit `cvss4-data.ts`; regenerate it from the reference files. After any change, compare against the reference JavaScript (the committed vectors in `tests/lib.test.ts` came from it). CVSS is owned by FIRST.Org, Inc.
- **CSAF 2.1 (advisory mode, in progress):** the output follows OASIS Committee Specification 01 (9 November 2026). Treat 2.1 as a **current-practice version, not a final OASIS Standard** (CSAF 2.0 is still the approved OASIS Standard), and keep saying so in the UI (`out.csafNote`) and the README. The reference text is not stored in this repository. The CSAF tab has publisher name / namespace (URL) inputs; the output is best-effort. `metrics[].content.cvss_v3` is emitted for v3.0/v3.1 vectors (with the matching `version`) and `cvss_v4` for CVSS 4.0 base vectors. `cwes` needs the CWE specification version, which the user must enter: never guess it (no version, no `cwes`). `distribution.tlp.label` comes from the form (default `CLEAR`). Required-but-missing items are surfaced via `csafWarnings()`. Never claim full conformance; the README tells users to validate with an official validator.

- **CSAF 2.1 VEX:** `src/lib/vex.ts` (screen: `VexMode.vue`) is the main CSAF 2.1 emitter (advisory mode has an experimental tab). Pasted TSV is untrusted input (plain text only, capped sizes). Output is best-effort; required-but-missing items are surfaced via `vexWarnings()`. **Never fabricate judgments:** new rows and unreadable pasted statuses start as `under_investigation`, and a justification is never pre-filled (the same rule as SBOM/VEX in §6).
- **CSAF self-checks:** `src/lib/csaf-check.ts` (`csafChecks(doc, lang)`) inspects the generated JSON and returns findings numbered after CSAF 2.1 CS01 section 6 tests (6.1.x mandatory, 6.2.x recommended). It is a small subset, not a validator and never a conformance claim. When adding a test, cite its number, keep messages localized in the `TEXT` map, and add a case in `tests/`. Do not add the specification text to the repository.
- **security.txt / CVD policy:** these are template-based text generators (`security-txt.ts`, `cvd-policy.ts`). security.txt follows RFC 9116 (`Contact` and `Expires` are the required fields).
- **No compliance claims:** never state that a generated document complies with, or is certified under, any standard, regulation or guideline (RFC 9116, CSAF, CycloneDX, ENISA guidelines, CRA, etc.). Use wording such as "based on" or "refers to", and keep the README's validation advice.

## 6. SBOM / VEX Rules

- Format: **CycloneDX JSON** (currently spec 1.6, `CDX_SPEC_VERSION` in `sbom.ts`). SBOM and VEX are **separate documents**; the VEX references SBOM components by bom-link (`urn:cdx:<serial>/1#<bom-ref>`). Both serial numbers and the timestamp live in `SbomForm`, so the same input always yields the same output. Never generate them inside the builders.
- **Never fabricate data.** Do not default a missing version, supplier or ecosystem (empty stays empty; `generic` is the neutral ecosystem). Surface gaps through `sbomChecks()`.
- VEX statements are a separate table from components: one statement = CVE × component × state (+ justification for `not_affected`). Internal state names are `not_affected | affected | under_investigation | fixed`; they are mapped to CycloneDX values only in `buildVex()` (`exploitable`, `in_triage`, `resolved`).
- Pasted text (TSV/CSV) is **untrusted input**: parse as plain text only, never as HTML; keep the limits in `LIMITS` (characters, rows, field length, statements).
- No JSON import. Persistence across sessions is by TSV export/paste of the component table only.
- Demo data is fictional and must stay marked as sample (`isDemo` adds a note property to the output). CVE details in the demo are examples; verify them against NVD before changing or relying on them.
- **CISA 2026 minimum elements:** `sbom-elements.ts` (hash / license / CPE / generation-context helpers) and `sbom-cisa.ts` (self-check `cisaChecks()`, ambiguity and limit notices). The element list follows the official CISA "2026 Minimum Elements for a Software Bill of Materials (SBOM)" v2.1 (29 July 2026; Appendix A names). The document uses "should" language and says it is not compliance advice, so the panel is a self-check aid and never a conformance claim. Do not add the official PDF to the repository; re-read it before changing the element list. Be honest about browser limits: no component discovery, no signing, no hash verification, only a small built-in SPDX subset. Dependency relationships are written only when stated: never emit an empty `dependsOn` (it would claim "no dependencies"). "Unknown" / "withheld" marks go to `secriptorium:unknown` / `secriptorium:withheld` properties.
- **SPDX 3.0.1:** `src/lib/spdx.ts` writes the same `SbomForm` as SPDX 3.0.1 JSON-LD (`@context` https://spdx.org/rdf/3.0.1/spdx-context.jsonld; `software_` / `simplelicensing_` prefixed names as defined by that context), based on the SPDX Specification 3.0.1 (https://spdx.github.io/spdx-spec/v3.0.1/). Same rules as CycloneDX: write only what the form states; never invent hashes, licenses, dependencies or `completeness`; never emit `NoneElement`; unverified license text is not turned into a license expression; `createdBy` falls back to the software agent, never to an invented person or organization. Element IDs derive from the SBOM serial number so output stays deterministic. The UI lists ambiguities and limits (`spdxAmbiguities()`, `spdxLimits()`); keep them in sync when changing the writer. No schema/SHACL validation in the browser and no conformance claim.
- Planned: a customer-facing explanation document; optional local file hashing (needs the maintainer's approval because of the no-file-import rule). (A CSAF VEX output already exists as the separate CSAF VEX mode.)

## 7. Instructions for AI Code Modifications

- Be surgical; preserve responsive layout (`@media (max-width: 860px)`) and dark mode.
- **Language policy:** English is the primary language and Japanese is secondary. The UI defaults to English. GitHub-facing documents (README, AGENTS.md, issues, PR text, commit messages) are written in English first; Japanese follows as a secondary section where it is kept (README). The audience is Europe, the US and Japan.
- **Product purpose:** help people who still manage vulnerabilities, software assets and versions in Excel move easily to machine-readable data (CycloneDX, CSAF 2.1 VEX, etc.). Favor features that accept pasted spreadsheet rows (TSV/CSV), explain gaps with clear checks, and never invent data.
- User-facing text lives in `src/lib/i18n-en.ts` and `i18n-ja.ts` (keep both; English is the reference) (a `"text|hint"` string is shown as a label plus a hint); do not add new inline `lang === 'en' ? … : …` strings. Generators in `src/lib/` accept a `lang` argument, but `gna.ts` still ignores it (GNA mode is disabled).
- **Tests:** CI runs `npm test`. When changing `src/lib/` (CVSS, PURL, generators) or the i18n dictionaries, add or update tests in `tests/`.
- **Type check is required:** CI fails on `npm run typecheck` errors. Do not hide type errors with `any` or casts.
- Component `tabs` passed to `OutputPanel` must be `OutputTab[]` (`id`, `label`, `content`, `ext`, `mime`); do not use other key names.
- After UI changes, confirm there are no console errors and that the Actions build passes.

# Output assurance

What the tool writes is checked in CI against sources that are not ours. All of these are dev-only; the shipped site still has `vue` as its only runtime dependency.

| Output | Checked with | What it covers | Limits |
|---|---|---|---|
| CycloneDX 1.6 SBOM and VEX | JSON Schema in `@cyclonedx/cyclonedx-library` (the CycloneDX project's schema files), run with `ajv` | Structure, types, required fields | Schema validity is not a statement about content quality or completeness |
| CSAF 2.1 advisory and VEX | `@secvisogram/csaf-validator-lib` (BSI), `csaf_2_1/basic.js`: strict schema and the mandatory tests except 6.1.8 (inside the schema) | Schema and mandatory tests 6.1.x | Its CSAF 2.1 support is marked experimental, and CSAF 2.1 is itself a Committee Specification, not an OASIS Standard. Recommended tests are not run |
| SPDX 3.0.1 JSON-LD | `spdx-python-model` 0.0.6 (the SPDX project's generated model), via `tests/validate_spdx.py` | Property types, enumerations, value formats; dangling references after linking | Not a full SHACL run and not a profile or minimum-elements conformance check |

Samples are written to `golden-out/` (git-ignored) by `tests/schema.test.ts`; the SPDX script reads them afterwards in CI. `tests/schema.test.ts` also checks that our own CSAF self-checks agree with the official mandatory tests on a known-bad document.

Run locally: `npm test`, then `pip install spdx-python-model==0.0.6 && python tests/validate_spdx.py golden-out/*.spdx3.json`.

# Third-party notices

Secriptorium includes the following third-party material. The license text is reproduced as the license requires.

## FIRST.Org CVSS v4.0 reference calculator

- Used in: `src/lib/cvss4.ts` (TypeScript port of the scoring algorithm, from `cvss_score.js`) and `src/lib/cvss4-data.ts` (the lookup and severity tables, converted verbatim from `cvss_lookup.js`, `max_composed.js` and `max_severity.js`).
- Source: https://github.com/FIRSTdotorg/cvss-v4-calculator
- License: BSD-2-Clause
- Note: CVSS is owned and managed by FIRST.Org, Inc. The CVSS v4.0 specification is at https://www.first.org/cvss/v4.0/specification-document

```
Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

Verification note: the port was compared with the reference JavaScript on all 104,976 combinations of the eleven base metrics, with identical scores in every case. The repository keeps a smaller set of fixed vectors as a regression test.

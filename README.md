<p align="center">
  <img src="public/Image_secriptorium.jpg" alt="Secriptorium Logo" width="500" height="500">
</p>

# Secriptorium

**Static. Client-side. Nothing leaves your browser.**

[Live Demo](https://lex0xf0c.github.io/secriptorium/) | [https://lex0xf0c.github.io/secriptorium/](https://lex0xf0c.github.io/secriptorium/)

[English](#english) | [日本語](#日本語) | [License](#license--ライセンス)

---

## English

**Purpose:** Secriptorium is a first step for PSIRTs and product teams (for example those preparing for the EU Cyber Resilience Act, CRA) that still manage vulnerabilities, software assets and versions by hand in Excel. It helps you move, with minimal effort, to machine-readable data: CycloneDX and SPDX SBOMs, CSAF 2.1 VEX and advisories, security.txt and a CVD policy. Paste your spreadsheet rows, map the columns, review the checks, and download the result.

It is a static web page on GitHub Pages. Everything you enter is processed locally in your browser and is never transmitted. There is no backend, no database and no storage beyond the current page; saving means downloading a file.

### Navigation

The left navigation is organised by task, not by file format:

| Group | Pages |
| --- | --- |
| Start | Start page, CRA path (a guide that points to the right page) |
| Prepare | security.txt generator, CVD policy generator, SbD minimum evidence |
| Inventory | SBOM / VEX (components and vulnerability statements) |
| Disclosure | Vulnerability advisory authoring, CSAF 2.1 VEX, CVD process tracking |
| Reference | CVSS calculator |

The interface is available in English and Japanese (switch at the top right).

### Features

- **Spreadsheet paste (SBOM and VEX only)**
  - Paste cells from Excel or CSV. Tab, semicolon and comma delimiters, a byte order mark and quoted fields are handled; the header row is read in English or Japanese.
  - A column mapping preview shows how each column was understood before anything is imported. Unreadable values are never guessed and are reported as warnings.
  - CSV templates are provided. Limits: 200,000 characters and 2,000 rows per paste.
  - Other pages (policy, advisory, security.txt) are forms; the CVD policy starts from a template.
- **SBOM**
  - Components with automatic PURL generation, output as **CycloneDX 1.6 JSON** (SBOM and VEX as separate documents) or **SPDX 3.0.1 JSON-LD** (SBOM).
  - Fields for the **CISA 2026 SBOM minimum elements** (SBOM version, generation context, license, hash value and algorithm, CPE, direct dependency and dependency relationships, plus explicit "unknown" / "withheld" marks). A self-check panel lists what is met, missing or not possible in a browser, and flags where the specification is ambiguous. It is a self-check aid, not a conformance test.
- **VEX and advisories (CSAF 2.1)**
  - Per-product status (not affected, affected, fixed, under investigation) with justification, exported as **CSAF 2.1 VEX JSON**. VEX rows pasted from a spreadsheet are matched to components by name and version.
  - Advisory authoring with form input, standard wording by situation, CWE selection and a CVSS picker. Output is Markdown for web publishing, plus a CSAF 2.1 (JSON) tab with warnings for missing items.
  - **CSAF 2.1 is a current-practice version, not a final OASIS Standard** (see the notes below).
- **CVSS calculator**
  - CVSS v3.0 / v3.1 and **v4.0 base metrics** with scenario presets; Markdown and JSON export. v4.0 threat, environmental and supplemental metrics are not supported.
  - The v4.0 scoring is a port of the FIRST.Org reference calculator (BSD-2-Clause); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **security.txt (RFC 9116)**: generate the file, copy it or download it as `.txt`.
- **CVD policy**: start from a template (referring to ISO/IEC 29147 and ENISA guidance) or write your own text. Export as Markdown or as a standalone HTML page.
- **CVD process tracking**: follow a case through its steps, then save a working copy as a file and open it again later. It is stored only in the file you download.
- **SbD minimum evidence**: a checklist for recording Secure-by-Design evidence.
- **Output checks in CI**: generated CycloneDX 1.6, CSAF 2.1 and SPDX 3.0.1 samples are validated against official schemas and models. See [docs/OUTPUT-ASSURANCE.md](docs/OUTPUT-ASSURANCE.md) for what this does and does not prove.
- **Style guide**: [docs/STYLE.md](docs/STYLE.md) describes the calm, classic interface rules (design tokens, no emoji, accessibility), checked by tests.

### Not yet supported

- File hashing in the browser (hash values can be entered and are checked for form, but the tool does not compute or verify them)
- CRA report drafts (for example early-warning notifications)
- CVSS v4.0 threat and environmental metrics
- Visual dependency graphs
- The GNA / BCP-06 mode is disabled until its quality is sufficient, out of respect for the GCVE community. It is not offered in the navigation.

### Notes on Output

**Markdown**

- Markdown syntax typed into form fields is passed through directly.
- Advisory IDs, product names, and versions are output as formatted tables; `|` is escaped automatically and line breaks become spaces, but other syntax still takes effect inside table cells.
- The title is a single-line field; line breaks are converted to spaces.
- HTML tags are output as typed; how they are displayed depends on the Markdown renderer of your publishing site. This tool's own screen does not interpret them as HTML.

**CSAF 2.1 (JSON)**

- Both CSAF outputs also show **structural self-checks** (`src/lib/csaf-check.ts`) modelled on selected CSAF 2.1 CS01 tests: undefined or duplicate product IDs, contradicting product status, duplicate CVE items, CWE and date-time formats, remediation/flag references, prohibited remediation combinations, and the VEX needs (an impact statement for not-affected products, a remediation for affected ones). This covers a small subset, does not validate the JSON schema, and is not a conformance claim.
- **CSAF 2.1 status:** the output follows OASIS Committee Specification 01 (9 November 2026). Treat CSAF 2.1 as a **current-practice version, not a final OASIS Standard**: details may still change, and CSAF 2.0 remains the approved OASIS Standard. Document-level fields: `$schema`, `distribution.tlp.label` (selectable, default CLEAR), `cwes` (only when you enter the CWE specification version; it is never guessed).
- CSAF 2.1 JSON is exported by the VEX mode and, experimentally, by the advisory mode. **Always validate the generated JSON using an official validator (e.g., Secvisogram) before official publication.**

**CVSS**

- CVSS v4.0 is supported for **base metrics only** (CVSS-B). Threat, Environmental and Supplemental metrics are not supported, and a vector that contains them is rejected rather than scored as a base score. In CSAF 2.1 output, a v4.0 vector is written to `metrics[].content.cvss_v4` and a v3.x vector to `cvss_v3`.
- The v4.0 scoring is a TypeScript port of the FIRST.Org reference calculator (https://github.com/FIRSTdotorg/cvss-v4-calculator, BSD-2-Clause, Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors). It was compared with the reference code on all 104,976 base-metric combinations with identical results. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the license text.

**SBOM / VEX (CycloneDX / CSAF)**

- Outputs CycloneDX 1.6 JSON (SBOM and VEX), **SPDX 3.0.1 JSON-LD** (SBOM) or CSAF 2.1 VEX JSON. Always validate with an official validator.
- SPDX 3.0.1 (`src/lib/spdx.ts`, based on the SPDX Specification 3.0.1) is written from the same component table. Only what you entered is written: no invented hashes, licenses or dependencies, and no relationship completeness. Not validated in the browser (no JSON schema or SHACL run); the screen lists where the specification is ambiguous (ID namespace, generation-context mapping, declared vs. concluded license, lifecycle scope) and what is out of scope (other profiles, SPDX 2.x, files and snippets, signatures).
- SBOM and VEX are maintained as distinct documents; the CycloneDX VEX links to SBOM components via `bom-link` (`urn:cdx:<serial>/1#<ref>`).
- PURLs are generated from the ecosystem and the name. Anything not from a package manager is `generic`; the tool never guesses the ecosystem. Enter Maven components as `groupId:artifactId`.
- Missing values (such as a version) are never filled in; they stay empty and are flagged by the checks.
- Pasted text is limited to 200,000 characters and 2,000 rows per paste.
- VEX judgments (e.g., "not affected") are the sole responsibility of the product supplier; the tool does not verify them.
- The demo is a fictional device. CVE details are examples; check them against NVD or similar before use.

**General**

- **Always check the rendered result on your publishing site, or the validator output, before publishing.**

### Disclaimer

CVSS is owned and managed by FIRST.Org, Inc., and is used subject to FIRST's terms.

This tool is designed to assist in drafting security documentation. The decision to publish, content accuracy, and CVSS scoring validity remain the sole responsibility of the user. Internal review (legal, PR, PSIRT) prior to publication is highly recommended.

### Development and Deployment

Built with Vite + Vue 3 + TypeScript. Automated deployment to GitHub Pages is handled via GitHub Actions (`.github/workflows/deploy.yml`).

1. Navigate to Settings → Pages and set Source to "GitHub Actions".
2. Push to the `main` branch to trigger the build and deployment workflow.

The `base` path in `vite.config.ts` is derived from the repository name, so renaming the repository requires no config change.

### Project Layout

| Path | Role |
| --- | --- |
| `index.html` | Entry point (includes a strict CSP) |
| `src/main.ts` | App bootstrap |
| `src/App.vue` | App layout and mode switching |
| `src/modes/AdvisoryMode.vue` | Advisory mode screen |
| `src/modes/CvssCalculatorMode.vue` | CVSS calculator mode screen (v3.x and v4.0) |
| `src/modes/SbomMode.vue` | SBOM / CycloneDX VEX mode screen |
| `src/modes/VexMode.vue` | Dedicated CSAF 2.1 VEX mode screen |
| `src/modes/SecurityTxtMode.vue` | security.txt (RFC 9116) mode screen |
| `src/modes/CvdPolicyMode.vue` | CVD policy mode screen |
| `src/modes/CvdProcessMode.vue` | CVD process tracking (save / open a working copy) |
| `src/modes/SbdAttestationMode.vue` | SbD minimum evidence |
| `src/modes/GnaMode.vue` | GNA / BCP-06 mode (disabled, not in the navigation) |
| `src/components/StartPage.vue`, `CraGuide.vue` | Start page and CRA path |
| `src/components/ColumnMapper.vue` | Column mapping preview for pasted tables |
| `src/components/OutputPanel.vue` | Shared output panel (tabs, copy, save, warnings) |
| `src/components/CvssPicker.vue` | CVSS metric picker (with explanations) |
| `src/lib/cvss.ts` | CVSS v3.0 / v3.1 calculation and metric definitions |
| `src/lib/cvss4.ts`, `src/lib/cvss4-data.ts` | CVSS v4.0 base score (port of the FIRST.Org reference calculator, BSD-2-Clause; see THIRD_PARTY_NOTICES.md) |
| `src/lib/advisory.ts` | Advisory data structure, Markdown and CSAF 2.1 generation and warnings (the CSAF part is used by the experimental CSAF tab of advisory mode) |
| `src/lib/sbom.ts` | SBOM / CycloneDX VEX types, TSV parsing, PURL generation, CycloneDX output, checks, demo |
| `src/lib/spdx.ts` | SPDX 3.0.1 JSON-LD generation from the SBOM form, with notes on ambiguities and limits |
| `src/lib/csaf-check.ts` | Structural self-checks for generated CSAF documents (modelled on CSAF 2.1 tests) |
| `src/lib/vex.ts` | CSAF 2.1 VEX types, TSV parsing, JSON generation and warnings |
| `src/lib/security-txt.ts` | security.txt (RFC 9116) generation |
| `src/lib/cvd-policy.ts` | CVD policy Markdown and HTML generation |
| `src/lib/cvd-process.ts`, `sbd-attestation.ts`, `sbom-elements.ts`, `sbom-cisa.ts` | CVD process, SbD evidence, SBOM element checks and the CISA 2026 self-check |
| `docs/OUTPUT-ASSURANCE.md` | What the CI output validation covers |
| `src/lib/i18n-ja.ts` | Japanese UI text, presets and CWE samples for advisory mode |
| `src/lib/output.ts` | Type definition for OutputPanel |
| `src/lib/table.ts` | Pasted-table reading: delimiter detection (tab, semicolon, comma), BOM, quotes, Excel CSV |
| `src/styles/tokens.css` | Design tokens (colours, type, spacing; light and dark) |
| `src/style.css` | Global styles (dark mode and responsive) |
| `docs/STYLE.md` | Style guide |
| `tests/ui-rules.test.ts` | UI rules (no stray colours, emoji, inline styles, duplicated text) |

### Security Policy

- No network requests (`connect-src 'none'` in CSP)
- No `v-html`, no `innerHTML`
- No inline `style` attributes, no external scripts, CDNs, or external stylesheets
- No file import except reopening a CVD tracking working copy that this tool saved (parsed strictly)
- Vue is the single runtime dependency

For developers: CI runs the type check and tests on every push, and validates the generated CycloneDX 1.6, CSAF 2.1 and SPDX 3.0.1 samples against official schemas and models (dev-only tools; see `docs/OUTPUT-ASSURANCE.md` for what this does and does not prove).

Please report any bugs or vulnerability issues via GitHub Issues.

---

## 日本語

**目的:** いまも Excel で脆弱性・ソフトウェア資産・バージョンを手作業で管理している PSIRT や製品チーム（たとえば EU サイバーレジリエンス法 CRA への対応を始める方）が、最小限の手間で機械可読なデータ（CycloneDX・SPDX の SBOM、CSAF 2.1 の VEX とアドバイザリ、security.txt、CVD ポリシー）へ移行する、最初の一歩を支援します。表を貼り付け、列を対応づけ、チェック結果を確認して、ダウンロードします。

GitHub Pages 上の静的な Web ページです。入力内容はブラウザの中だけで処理され、送信されません。サーバーもデータベースもなく、現在のページ以外には保存しません（保存はファイルのダウンロードです）。

### ナビゲーション

左側のナビゲーションは、ファイル形式ではなく作業の種類で分かれています。

| グループ | ページ |
| --- | --- |
| Start | スタートページ、CRA の道案内 |
| Prepare（準備） | security.txt 生成、CVD ポリシー作成、SbD 最低限の証跡 |
| Inventory（資産） | SBOM / VEX（部品と脆弱性の判定） |
| Disclosure（開示） | アドバイザリ作成、CSAF 2.1 VEX、CVD プロセス管理 |
| Reference（参照） | CVSS 計算機 |

画面は日本語と英語を切り替えられます（右上）。

### 現在できること

- **表の貼り付け（SBOM と VEX のみ）**
  - Excel や CSV のセルを貼り付けます。タブ・セミコロン・カンマ区切り、BOM、引用符つきの項目に対応し、見出し行は日英どちらでも判別します。
  - 取り込む前に、列の対応づけのプレビューを表示します。読み取れない値は推測せず、警告で知らせます。
  - CSV のひな形を用意しています。貼り付けは 1 回あたり 20 万文字・2000 行までです。
  - ほかのページ（ポリシー、アドバイザリ、security.txt）は入力フォームです。CVD ポリシーはひな形から始めます。
- **SBOM**
  - 部品の入力と PURL の自動生成。**CycloneDX 1.6 JSON**（SBOM と VEX は別文書）または **SPDX 3.0.1 JSON-LD**（SBOM）で出力します。
  - **CISA 2026 SBOM 最小要素**に対応する項目（SBOM バージョン、生成コンテキスト、ライセンス、ハッシュ、CPE、直接依存・依存関係、「不明」「非公開」の明示）。自己点検の一覧で、充足・不足・ブラウザでは不可能な点を示し、仕様のあいまいな点も表示します。適合試験ではなく、自己点検の補助です。
- **VEX とアドバイザリ（CSAF 2.1）**
  - 製品ごとの影響有無（影響なし・影響あり・修正済み・調査中）と理由を、**CSAF 2.1 VEX JSON** で出力します。表から貼り付けた VEX の行は、名前とバージョンで部品と照合します。
  - アドバイザリ作成（入力フォーム、状況別の定型文、CWE 選択、CVSS 選択）。Markdown（Web 掲載用）に加え、不足項目を警告する CSAF 2.1（JSON）タブがあります。
  - **CSAF 2.1 は最終版（OASIS Standard）ではなく、現行の運用版です**（下の注意を参照）。
- **CVSS 計算機**
  - CVSS v3.0 / v3.1 と **v4.0 の基本メトリクス**、シナリオのプリセット、Markdown / JSON 出力。v4.0 の脅威・環境・補足メトリクスには対応していません。
  - v4.0 の計算は FIRST.Org の公式計算コード（BSD-2-Clause）の移植です。[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を参照してください。
- **security.txt（RFC 9116）**: 生成、コピー、`.txt` ダウンロード。
- **CVD ポリシー**: ひな形（ISO/IEC 29147 と ENISA のガイダンスを参考）から始めるか、自分の文章を使います。Markdown と、単独の HTML ページで出力できます。
- **CVD プロセス管理**: 案件の手順を追い、作業中のコピーをファイルとして保存し、あとで開き直せます。保存先は、ダウンロードしたファイルだけです。
- **SbD 最低限の証跡**: Secure-by-Design の証跡を記録するチェックリストです。
- **CI での出力検証**: 生成した CycloneDX 1.6、CSAF 2.1、SPDX 3.0.1 のサンプルを、公式のスキーマとモデルで検証します。何を保証し、何を保証しないかは [docs/OUTPUT-ASSURANCE.md](docs/OUTPUT-ASSURANCE.md) を参照してください。
- **スタイルガイド**: [docs/STYLE.md](docs/STYLE.md) に、落ち着いた古典的な画面の規則（デザイントークン、絵文字なし、アクセシビリティ）をまとめ、テストで確認しています。

### 未対応のこと

- ブラウザ内でのファイルのハッシュ計算（ハッシュ値は入力でき、形式のチェックはしますが、計算や照合はしません）
- CRA の報告書の下書き（早期警告通知など）
- CVSS v4.0 の脅威・環境メトリクス
- 依存関係グラフの視覚化
- GNA / BCP-06 モードは、GCVE コミュニティへの敬意から、品質が十分になるまで無効にしています。ナビゲーションにも表示しません。

### 出力についての注意

**Markdown**

- Markdown 記法（`#`、`*`、`-`、`>`、`` ``` `` など）を入力すると、出力にそのまま反映されます。
- 管理番号・製品名・バージョンは表として出力されます。`|` は自動でエスケープされ、改行は空白になります。それ以外の記法は表の中でも有効です。
- タイトルは1行の項目です。改行は空白として扱われます。
- HTML タグは入力のまま出力され、表示は掲載先の Markdown レンダラに依存します。本ツールの画面上では、HTML として解釈されません。

**CSAF 2.1 (JSON)**

- **CSAF 2.1 の位置づけ:** 出力は OASIS の Committee Specification 01（2026年11月9日）に基づきます。CSAF 2.1 は「最終版（OASIS Standard）」ではなく、**現行の運用版（カレントプラクティス）**として扱ってください。内容が変わる可能性があり、承認済みの OASIS Standard は CSAF 2.0 のままです。文書レベルの項目：`$schema`、`distribution.tlp.label`（選択式、既定は CLEAR）、`cwes`（CWE 仕様のバージョンを入力したときだけ出力。推測はしません）。
- CSAF 2.1 の JSON は、VEX モードと、アドバイザリモード（試験的）から出力します。出力内容が厳密に規格へ適合しているかは、**公式の検証ツール（Secvisogram 等）で必ず最終確認を行ってください。**

**CVSS**

- CVSS v4.0 は**基本メトリクスのみ**（CVSS-B）に対応しています。脅威・環境・補足のメトリクスには対応しておらず、それらを含むベクトルは、基本スコアとして計算せず、受け付けません。CSAF 2.1 の出力では、v4.0 のベクターは `metrics[].content.cvss_v4` に、v3.x は `cvss_v3` に書きます。
- v4.0 の計算は、FIRST.Org の公式の計算コード（https://github.com/FIRSTdotorg/cvss-v4-calculator 、BSD-2-Clause、Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors）を TypeScript に移植したものです。基本メトリクスの全 104,976 通りで、公式コードと同じ結果になることを確認しています。ライセンス全文は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) にあります。

**SBOM / VEX (CycloneDX / CSAF)**

- 出力は CycloneDX 1.6 JSON（SBOM と VEX）、**SPDX 3.0.1 JSON-LD**（SBOM）、または CSAF 2.1 VEX JSON です。公式の検証ツールで、必ず確認してください。
- SPDX 3.0.1（`src/lib/spdx.ts`、SPDX Specification 3.0.1 に基づく）は、同じ部品表から出力します。入力した内容だけを出力し、ハッシュ・ライセンス・依存関係を補うことや、関係の網羅性の主張はしません。ブラウザ内では検証していません（JSON スキーマや SHACL は実行しません）。画面には、仕様の曖昧な点（ID の名前空間、生成コンテキストの対応、宣言と結論のライセンス、ライフサイクルの範囲）と、範囲外のこと（他のプロファイル、SPDX 2.x、ファイルとスニペット、署名）を表示します。
- SBOM と VEX は別々の文書として構成され、CycloneDX の VEX は bom-link（`urn:cdx:<SBOMシリアル番号>/1#<bom-ref>`）で部品を参照します。
- PURL はエコシステムと名前から自動生成します。パッケージ管理以外の部品は `generic` となります。誤判定を防ぐため自動推測は行いません（Maven は `groupId:artifactId` で入力）。
- バージョンなどの値を、補って埋めることはしません。空欄は空欄のまま出力され、チェックで知らせます。
- 貼り付けは 1 回あたり 20 万文字・2000 行まで対応しています。
- 「影響なし」などの VEX 判定は、製品提供者が自身の責任で行うものです。本ツールは判定の正当性を自動検証しません。
- デモは架空の機器の例です。CVE の内容は例示であり、使う前に NVD などで確認してください。

**共通**

- **公開前に必ず、掲載先での表示結果および検証ツールの結果を確認してください。**

### 免責

CVSS は FIRST.Org, Inc. が所有・管理する規格です（条件のもとで使用しています）。

本ツールは文書作成およびフォーマット変換の補助ツールです。公表の可否、記載内容の正確性、CVSS 評価の妥当性は利用者が判断してください。公開前に、社内（法務・広報・PSIRT等）の確認を受けることを推奨します。

### 開発とデプロイ

Vite + Vue 3 + TypeScript で構築されています。ビルドと GitHub Pages へのデプロイは GitHub Actions が自動で行います（`.github/workflows/deploy.yml`）。

開発者向け: 出力の公式スキーマ検証は `docs/OUTPUT-ASSURANCE.md` を参照してください。`npm run typecheck`（型チェック）と `npm test`（vitest）は、push のたびに Actions で実行されます。

1. リポジトリの Settings → Pages で、Source を「GitHub Actions」に設定します。
2. `main` ブランチに push すると、自動でビルドとデプロイが実行されます。
3. 公開 URL は Actions の実行結果および Settings → Pages に表示されます。

`vite.config.ts` の `base` はリポジトリ名から自動取得されるため、リポジトリ名を変更しても設定の変更は不要です。

### ファイル構成

| パス | 役割 |
| --- | --- |
| `index.html` | アプリの入口（厳格な CSP 設定を含む） |
| `src/main.ts` | アプリのエントリーポイント |
| `src/App.vue` | アプリ全体のレイアウトと各モードの切り替え |
| `src/modes/AdvisoryMode.vue` | アドバイザリ作成モード画面 |
| `src/modes/CvssCalculatorMode.vue` | CVSS 計算機モード画面（v3.x と v4.0） |
| `src/modes/SbomMode.vue` | SBOM / CycloneDX VEX 作成モード画面 |
| `src/modes/VexMode.vue` | CSAF 2.1 VEX 専用作成モード画面 |
| `src/modes/SecurityTxtMode.vue` | security.txt (RFC 9116) 作成モード画面 |
| `src/modes/CvdPolicyMode.vue` | CVD ポリシー作成モード画面 |
| `src/modes/CvdProcessMode.vue` | CVD プロセス管理（作業コピーの保存・読み込み） |
| `src/modes/SbdAttestationMode.vue` | SbD 最低限の証跡 |
| `src/modes/GnaMode.vue` | GNA / BCP-06 モード（無効、ナビゲーションには出しません） |
| `src/components/StartPage.vue`, `CraGuide.vue` | スタートページと CRA の道案内 |
| `src/components/ColumnMapper.vue` | 貼り付けた表の列対応プレビュー |
| `src/components/OutputPanel.vue` | 共通出力パネル（タブ切替、コピー、保存、警告表示） |
| `src/components/CvssPicker.vue` | CVSS 評価ピッカー（説明付き選択画面部品） |
| `src/lib/cvss.ts` | CVSS v3.0 / v3.1 計算ロジック・メトリック定義 |
| `src/lib/cvss4.ts`, `src/lib/cvss4-data.ts` | CVSS v4.0 基本スコア（FIRST.Org の公式計算コードの移植。BSD-2-Clause、THIRD_PARTY_NOTICES.md を参照） |
| `src/lib/advisory.ts` | アドバイザリのデータ構造、Markdown と CSAF 2.1 の生成・警告チェック（CSAF の部分はアドバイザリモードの試験的な出力タブで使われています） |
| `src/lib/sbom.ts` | SBOM / CycloneDX VEX の型定義、TSVパース、PURL生成、CycloneDX出力、チェック、デモ |
| `src/lib/spdx.ts` | 部品表から SPDX 3.0.1 JSON-LD を生成。曖昧な点と限界の注意書きつき |
| `src/lib/csaf-check.ts` | 生成した CSAF の構造チェック（CSAF 2.1 のテストを参考） |
| `src/lib/vex.ts` | CSAF 2.1 VEX 用の型定義、TSVパース、JSON生成・警告チェック |
| `src/lib/security-txt.ts` | security.txt (RFC 9116) フォーマット生成 |
| `src/lib/cvd-policy.ts` | CVD ポリシーの Markdown と HTML の生成 |
| `src/lib/cvd-process.ts`, `sbd-attestation.ts`, `sbom-elements.ts`, `sbom-cisa.ts` | CVD プロセス、SbD 証跡、SBOM 要素のチェック、CISA 2026 の自己点検 |
| `docs/OUTPUT-ASSURANCE.md` | CI での出力検証の範囲 |
| `src/lib/i18n-ja.ts` | アドバイザリモードの日本語の文言、定型文プリセット、CWE例文 |
| `src/lib/output.ts` | OutputPanel 用の型定義 |
| `src/styles/tokens.css` | デザイントークン（色・文字・余白、ライト/ダーク） |
| `src/style.css` | 全体スタイル（ダークモード対応・レスポンシブ） |
| `docs/STYLE.md` | スタイルガイド |

### セキュリティ方針

- 外部ネットワーク通信なし（CSP で `connect-src 'none'` を指定）
- `v-html` および `innerHTML` の不使用
- インラインの `style` 属性、外部スクリプト・外部 CSS・外部 CDN の非使用
- ファイルの読み込みは、このツールが保存した CVD プロセス管理の作業コピーを開く場合だけ（厳密に検証）
- 実行時依存パッケージは Vue のみ

不具合や脆弱性を見つけた場合は、GitHub Issue よりお知らせください。

---

## License / ライセンス

[MIT License](LICENSE) © 2026 Lex0xF0C

本ソフトウェアは MIT ライセンスのもとで提供されます。/ This software is released under the MIT License.

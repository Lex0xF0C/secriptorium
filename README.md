<p align="center">
  <img src="public/Image_secriptorium.jpg" alt="Secriptorium Logo" width="500" height="500">
</p>

# Secriptorium

**Static. Client-side. Nothing leaves your browser.**

[Live Demo](https://lex0xf0c.github.io/secriptorium/) | [https://lex0xf0c.github.io/secriptorium/](https://lex0xf0c.github.io/secriptorium/)

[English](#english) | [日本語](#日本語) | [License](#license--ライセンス)

---

## English

**Purpose:** Secriptorium helps people who still manage vulnerabilities, software assets and version information by hand in Excel and other spreadsheets to move, with minimal effort, to machine-readable data (CycloneDX, CSAF 2.1 VEX, security.txt and more). Paste your spreadsheet rows, review the checks, and download the result. Nothing is uploaded.

A client-side web utility that helps with publishing and disclosing vulnerability information. It supports **advisory authoring** (Markdown), **CVSS v3.x / v4.0 calculation**, **SBOM / VEX authoring** (CycloneDX JSON / CSAF VEX), **security.txt (RFC 9116) generation**, and **CVD policy creation**. Advisory mode has an experimental CSAF 2.1 (JSON) output tab with warnings for missing items.

Everything you enter is processed locally in your browser and is never transmitted to any external server. There is no backend and no database.

### Features

- **Vulnerability Advisory Authoring**
  - Form inputs (situation, title, advisory ID, CVE, summary, affected products, version check, CWE, threat, countermeasure, workaround, acknowledgments, revision history, contact, etc.)
  - Automatic standard wording depending on the situation (normal, urgent, attacks confirmed, end of support)
  - One-click presets for standard phrasing across the major sections
  - CWE selection (choosing one fills in description and threat templates), plus direct input for CWEs not in the list and free text when the CWE cannot be determined
  - CVSS metric picker (with explanations) that fills in the base score automatically
  - Real-time **Markdown** output (for web publishing), plus an experimental CSAF 2.1 (JSON) tab (with publisher name / URL inputs; missing items are flagged)
- **Graphical CVSS Calculator**
  - Base score and severity calculations for CVSS v3.0 / v3.1 and **CVSS v4.0** (base metrics only)
  - Preset cards for common attack scenarios (RCE, XSS, LAN-only, Local Admin, etc.)
  - Export assessment results in Markdown and JSON formats
- **SBOM / VEX Authoring**
  - Bulk copy-paste import for Excel and TSV data (components **and** VEX statements, header row detected in English or Japanese), append or replace, an Excel template to copy, and copy-back of the table as TSV
  - VEX statements pasted from a spreadsheet (CVE, component, version, status, justification, detail) are matched to components by name and version; unreadable values are never guessed and are reported as warnings
  - Automatic PURL generation
  - Fields for the CISA 2026 SBOM minimum elements: SBOM version, generation context, license, hash (value and algorithm), CPE, direct dependency and dependency relationships, plus explicit "unknown" / "withheld" marks. A self-check panel lists what is met, missing or not possible here, and shows where the specification is ambiguous and what a browser-only tool cannot do (discover components, sign, verify hashes). It is a self-check aid, not a conformance test. The element list follows the CISA "2026 Minimum Elements for a Software Bill of Materials (SBOM)" (version 2.1, 29 July 2026), which says it is not compliance, regulatory or legal advice.
  - **CycloneDX 1.6 JSON** output with SBOM and VEX as separate documents
  - Input checks and 1-click sample demo loading
- **CSAF 2.1 VEX Authoring**
  - Per-product status (not affected, affected, fixed, under investigation) with justification, exported as **CSAF 2.1 VEX JSON**
- **security.txt (RFC 9116) Generator**
  - Generate security.txt files with Contact, Expires (ISO 8601), Encryption, Acknowledgments, Preferred-Languages, and Policy fields
  - Direct clipboard copy and `.txt` file download
- **Coordinated Vulnerability Disclosure (CVD) Policy Generator**
  - CVD policy templates referring to ISO/IEC 29147 and ENISA guidelines (Scope, Safe Harbor, Timeline, Preferences, etc.)
  - Export in Markdown format

### Planned Enhancements

- Finish CSAF 2.1 (JSON) output in advisory mode (English output and structural self-checks done; CSAF 2.1 output is in place)
- Enhanced validation checks against the CSAF 2.1 and CycloneDX schemas 
- Extended SBOM / VEX features (license details, hashes, visual dependency graphs)
- Finish multi-language (EN/JA) support. Switching works, but CSAF (advisory / VEX) and CVD process output are bilingual; all screen text now lives in the dictionaries (the disabled GNA mode is excluded) (dictionaries: `src/lib/i18n-ja.ts` / `i18n-en.ts`)
- The GNA / BCP-06 mode is disabled until its quality is sufficient (its tab is shown greyed out and cannot be selected)
- Document the CVD process, SbD evidence and CRA guide modes in this README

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
| `src/lib/cvd-policy.ts` | CVD policy Markdown generation |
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
- No JSON import
- Vue is the single runtime dependency

For developers: CI runs the type check and tests on every push, and validates the generated CycloneDX 1.6, CSAF 2.1 and SPDX 3.0.1 samples against official schemas and models (dev-only tools; see `docs/OUTPUT-ASSURANCE.md` for what this does and does not prove).

Please report any bugs or vulnerability issues via GitHub Issues.

---

## 日本語

**目的:** いまも Excel などの表計算で、脆弱性情報・ソフトウェア資産・バージョン情報を手作業で管理している方が、手軽に機械可読なデータ（CycloneDX、CSAF 2.1 VEX、security.txt など）へ移行できるよう支援します。表のコピー＆貼り付けから、チェック、ダウンロードまで、すべてブラウザの中で完結します。

脆弱性情報の公表・開示プロセスを支援する、ブラウザだけで動く静的Webツールです。**アドバイザリ作成**（Markdown）、**CVSS v3.x / v4.0 計算**、**SBOM / VEX 作成**（CycloneDX JSON / CSAF VEX）、**security.txt（RFC 9116）生成**、**CVDポリシー作成**に対応しています。アドバイザリモードには CSAF 2.1 (JSON) の出力タブ（試験的・警告つき）があります。

入力内容はこのブラウザの中だけで処理され、外部へ送信されません。サーバーもデータベースもありません。

### 現在できること

- **脆弱性アドバイザリ作成**
  - 入力フォーム（状況、タイトル、管理番号、CVE、概要、影響を受ける製品、バージョンの確認方法、CWE、脅威、対策、回避策、謝辞、更新履歴、連絡先など）
  - 状況（通常・緊急・攻撃確認済み・サポート終了）に応じた定型文の自動挿入
  - 定型文プリセットのワンタップ挿入（概要、バージョン確認、説明、脅威、対策、回避策、謝辞、連絡先）
  - CWE の選択（選ぶと、説明と脅威の定型文を自動挿入）。候補にない CWE の直接入力と、「CWEを判断できない」場合の自由記述にも対応
  - CVSS の項目選択（各項目に説明つき）から、基本スコアを自動入力
  - **Markdown**（WEB掲載用）のリアルタイム出力。CSAF 2.1 (JSON) の試験的な出力タブ（発行者名・発行者URLの入力欄つき。不足項目は警告）
- **CVSS グラフィカル計算機**
  - CVSS v3.0 / v3.1 と **CVSS v4.0**（基本メトリクスのみ）の基本スコアと深刻度を自動計算（ベクター貼り付け、または項目ごとの説明つきグラフィカル選択）
  - よくある脆弱性シナリオ（RCE、XSS/フィッシング、LAN限定、ローカル管理者権限等）の即時適用プリセット
  - Markdown および JSON 形式での評価結果出力
- **SBOM / VEX 作成支援**
  - Excel/TSV からのコピー＆ペースト一括読み込み（部品と VEX 判定の両方。見出し行は日英どちらでも自動判別）、追加／上書き、Excel 用ひな形のコピー、表の TSV コピー
  - 脆弱性管理表（CVE・部品名・バージョン・状態・理由・詳細）の貼り付けで、部品と名前・バージョンで照合して VEX 判定にします。読み取れない値は推測せず、警告で知らせます
  - PURL の自動生成
  - CISA 2026 SBOM 最小要素に対応する項目（SBOM バージョン、生成コンテキスト、ライセンス、ハッシュ、CPE、直接依存・依存関係、「不明」「非公開」の明示）。自己点検の一覧で、充足・不足・「ここでは不可」を示し、仕様のあいまいな点と、ブラウザ完結型の限界（部品の自動検出、署名、ハッシュの照合ができないこと）を表示します。自己点検の補助であり、適合試験ではありません。要素の一覧は、CISA 等の「2026 Minimum Elements for a Software Bill of Materials (SBOM)」（バージョン 2.1、2026年7月29日）に基づきます。同文書は、コンプライアンス・規制・法務の助言ではないと述べています。
  - **CycloneDX 1.6 JSON** の SBOM と VEX を、別々の文書で出力
  - 入力チェック、1クリックのデモデータ読み込み
- **CSAF 2.1 VEX 作成**
  - 製品ごとの影響有無（影響なし・影響あり・修正済み・調査中）と理由を、**CSAF 2.1 VEX JSON** として出力
- **security.txt (RFC 9116) 生成**
  - 連絡先、有効期限（ISO 8601）、暗号化キー、謝辞、推奨言語、ポリシー等のテキスト生成
  - クリップボードコピーおよび `.txt` ダウンロード
- **CVD（協調的脆弱性開示）ポリシー作成**
  - ISO/IEC 29147 や ENISA のガイドラインを参考にした、ポリシーの作成（Scope, Reporting, Safe Harbor, Timeline, Preferences 等）
  - Markdown 形式での出力およびダウンロード

### 今後の予定

- アドバイザリモードの CSAF 2.1（JSON）出力の仕上げ（英語出力への対応、検証の強化）
- CSAF 2.1 / CycloneDX バリデーション機能の更なる強化
- SBOM / VEX の拡充（ライセンス、ハッシュ、依存関係グラフの視覚化など）
- 国際化（日英表示切り替え）の仕上げ。切り替え自体は実装済みですが、アドバイザリ/VEXのCSAF出力、CVDプロセスの出力は日英対応済みです。画面の文言はすべて辞書（`src/lib/i18n-en.ts` / `i18n-ja.ts`）に集約しました（GNA モードは無効のため対象外）（辞書は `src/lib/i18n-ja.ts` / `i18n-en.ts`）
- GNA / BCP-06 支援モードは、品質が十分になるまで無効化しています（タブは無効表示で、選べません）
- 他のモード（CVDプロセス管理、SbD 最低限の証跡、CRA ガイド）の説明をこの README に追加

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
| `src/lib/cvd-policy.ts` | CVD ポリシー Markdown フォーマット生成 |
| `src/lib/i18n-ja.ts` | アドバイザリモードの日本語の文言、定型文プリセット、CWE例文 |
| `src/lib/output.ts` | OutputPanel 用の型定義 |
| `src/styles/tokens.css` | デザイントークン（色・文字・余白、ライト/ダーク） |
| `src/style.css` | 全体スタイル（ダークモード対応・レスポンシブ） |
| `docs/STYLE.md` | スタイルガイド |

### セキュリティ方針

- 外部ネットワーク通信なし（CSP で `connect-src 'none'` を指定）
- `v-html` および `innerHTML` の不使用
- インラインの `style` 属性、外部スクリプト・外部 CSS・外部 CDN の非使用
- JSON の読み込み機能なし
- 実行時依存パッケージは Vue のみ

不具合や脆弱性を見つけた場合は、GitHub Issue よりお知らせください。

---

## License / ライセンス

[MIT License](LICENSE) © 2026 Lex0xF0C

本ソフトウェアは MIT ライセンスのもとで提供されます。/ This software is released under the MIT License.

// Status of an SBOM form against the CISA "2026 Minimum Elements for a Software Bill of
// Materials (SBOM)". No Vue imports.
//
// Source: "2026 Minimum Elements for a Software Bill of Materials (SBOM)", CISA with partner
// agencies, version 2.1, published 29 July 2026 (TLP:CLEAR), read in full. Element names follow
// its Appendix A. The document uses "should" language, says it creates no new requirements and is
// not compliance, regulatory or legal advice. So this is a self-check aid, never a conformance
// test or certification. Re-read the official text before changing the element list.
//
// What a browser-only tool cannot do (shown to the user, never hidden):
// - It cannot discover components. It only records what the user enters or pastes.
// - It cannot sign an SBOM, so the author signature is always "not possible here".
// - It cannot confirm that a hash matches a real artifact, or that the dependency graph is complete.
// - It carries only a small subset of the SPDX license list.

import { type SbomForm, type SbomComponent, buildPurl, emptyFields } from './sbom'
import { type GapField, checkHash, resolveLicense, isCpe, isRfc3339 } from './sbom-elements'

type Lang = 'ja' | 'en'

export type ElementStatus = 'met' | 'missing' | 'partial' | 'caution' | 'unsupported'
export type ElementGroup = 'sbom' | 'component' | 'practice'

export interface ElementCheck {
  id: string
  group: ElementGroup
  status: ElementStatus
  label: string
  note: string // short factual note (counts, what to fix); may be empty
}

const T = {
  ja: {
    author: 'SBOM 作成者', authorSignature: 'SBOM 作成者の電子署名', timestamp: 'SBOM タイムスタンプ', tool: 'SBOM ツール名・バージョン',
    context: 'SBOM 生成コンテキスト', format: 'SBOM データ形式（名前・バージョン）', sbomVersion: 'SBOM バージョン',
    producer: 'コンポーネント製作者', name: 'コンポーネント名', version: 'コンポーネントのバージョン', identifiers: 'コンポーネント識別子（PURL / CPE）',
    hash: 'コンポーネントのハッシュ（値・アルゴリズム）', license: 'コンポーネントのライセンス', deps: 'コンポーネントの依存関係',
    coverage: '網羅性（推移的依存を含む全部品）', machine: '機械処理可能な形式', unknowns: '不明な情報の明示', distribution: '配布・提供の方法', updates: '更新（新リリースごとの再作成・誤りの訂正）',
    noAuthor: '作成者が未入力です。', authorNote: '略称ではなく、正式な名称（組織名）を入力してください。作成者は、ツールではなく、ツールを操作して SBOM を作った主体です。', signature: 'ブラウザ内では署名できません。文書は、NIST DSS、ISO/IEC 14888-4:2024、ENISA の承認済み暗号メカニズムなど、承認された署名アルゴリズムと、既存の署名基盤・鍵管理を使うよう求めています。出力した JSON を外部ツールで署名してください。',
    badTime: 'タイムスタンプの形式が RFC 3339（RFC 9557 の基本形）ではありません。',
    toolNote: 'Secriptorium を自動で記録します。実際にデータを収集したツールがあれば、下の欄に入力してください。', toolNoVersion: '収集ツールのバージョンが空です。文書は、バージョンがない場合は「不明」と示すよう求めています。バージョン欄に「unknown」と入力してください。',
    noContext: '生成のタイミング（ビルド前・ビルド中・ビルド後）を選んでください。',
    ctxNote: '文書は「ビルド前」「ビルド中」「ビルド後」を一般的な目安としており、より具体的な識別子も認めています。このツールは3つだけを、CycloneDX の pre-build / build / post-build で出力します。',
    formatNote: 'CycloneDX 1.6 で出力します。',
    versionNote: (n: number) => `この SBOM は第 ${n} 版です。`,
    allMet: '全部品に値があります。', missingN: (n: number, t: number) => `${t} 件中 ${n} 件が未入力です。`,
    markedN: (n: number) => `うち ${n} 件は「不明／非公開」と明示されています。`,
    genericOnly: (n: number) => `${n} 件は generic の PURL のみです（自社で付けた識別子で、公開の識別子とは限りません）。`,
    badHashN: (n: number) => `${n} 件のハッシュは、形式・桁数がアルゴリズムと合いません。`,
    weakHashN: (n: number) => `${n} 件は、強度が弱い、または NIST の承認リストにないアルゴリズム（MD5 / SHA-1 / BLAKE3）です。文書は「NIST などの機関が承認したアルゴリズム」を求めています。`,
    algMissingN: (n: number) => `${n} 件は、値があるのにアルゴリズムが未選択です。`,
    unverifiedLic: (n: number) => `${n} 件のライセンスは、内蔵の短い SPDX 一覧にないため、識別子として未確認です（誤りとは限りません）。`,
    badCpeN: (n: number) => `${n} 件の CPE は形式が正しくありません。`,
    depsNone: '依存関係が一つも入力されていません（「直接依存」のチェック、または依存関係の貼り付け）。',
    depsSome: (n: number, t: number) => `依存関係の図に載っていない部品が ${n} 件（全 ${t} 件）あります。「関係なし」とは扱わず、「記載なし」として出力します。`,
    depsOk: '全部品が、依存関係の図のどこかに載っています。',
    coverageNote: '文書は、推移的依存を含む全部品を、最小の深さの指定なしで載せるよう求めています。同じ部品でメタデータが違う複数の実体は、別々に載せます。このツールは部品を自動で見つけられず、一覧に漏れがないかは確認できません。',
    machineNote: 'CycloneDX 1.6 の JSON で出力します。',
    unknownsOk: '空欄はすべて、「不明」または「非公開」と明示されています。', withheldNote: (n: number) => `非公開と明示した項目が ${n} 件あります。文書は、受け取る側が伏せた情報を問い合わせる手順を持つこと、重要な部品情報を伏せた SBOM は不完全と見なされうることを述べています。`,
    unknownsNg: (n: number) => `空のまま、不明・非公開の指定もない項目が ${n} 件あります。`,
    outOfScope: 'このツールの範囲外です（組織の運用で対応します）。', producerNote: '製作者は、組織を一つだけ、略称でなく正式名称で入力してください。不明なら「不明（unknown provenance）」と明示します。', licenseNote: '独自（プロプライエタリ）のライセンス条件がある場合は、その存在も記載してください。識別子がなければ、全文を確認できる URL を入力します。',
    updatesNote: '更新のたびに、SBOM バージョンを上げて再作成してください。',
    noComps: '部品が入力されていません。',
  },
  en: {
    author: 'SBOM Author', authorSignature: 'SBOM Author Signature', timestamp: 'SBOM Timestamp', tool: 'SBOM Tool Name and Version',
    context: 'SBOM Generation Context', format: 'SBOM Data Format (name and version)', sbomVersion: 'SBOM Version',
    producer: 'Component Producer', name: 'Component Name', version: 'Component Version', identifiers: 'Component Identifiers (PURL / CPE)',
    hash: 'Component Hash (value and algorithm)', license: 'Component License', deps: 'Component Dependency Relationship',
    coverage: 'Coverage (all components, including transitive)', machine: 'Machine-processable data', unknowns: 'Explicitly identifying unknown information', distribution: 'Distribution and delivery', updates: 'Updates (new SBOM per release, corrections)',
    noAuthor: 'The author is empty.', authorNote: 'Use the full official name of the entity, not an acronym. The author is the entity that operates the tool to create the SBOM, not the tool.', signature: 'A browser cannot sign the SBOM. The document asks for an approved signature algorithm (for example NIST DSS, ISO/IEC 14888-4:2024 or ENISA agreed cryptographic mechanisms) and existing signing infrastructure and key management. Sign the exported JSON with an external tool.',
    badTime: 'The timestamp is not in RFC 3339 form (the basic form of RFC 9557).',
    toolNote: 'Secriptorium is recorded automatically. If another tool actually collected the data, enter it below.', toolNoVersion: 'The collecting tool has no version. The document asks to state that the information is unknown when no version is available. Type "unknown" in the version field.',
    noContext: 'Choose when the data was gathered (before build, build or after build).',
    ctxNote: 'The document gives "before build", "build" and "after build" as general references and also accepts more specific identifiers. This tool offers only those three, written as CycloneDX pre-build / build / post-build.',
    formatNote: 'Output is CycloneDX 1.6.',
    versionNote: (n: number) => `This is SBOM version ${n}.`,
    allMet: 'All components have a value.', missingN: (n: number, t: number) => `${n} of ${t} component(s) are empty.`,
    markedN: (n: number) => `${n} of them are explicitly marked unknown or withheld.`,
    genericOnly: (n: number) => `${n} component(s) have only a generic PURL (a locally chosen identifier that may not be a public one).`,
    badHashN: (n: number) => `${n} hash value(s) do not match the form or length of their algorithm.`,
    weakHashN: (n: number) => `${n} hash value(s) use a weak algorithm or one not on NIST's approved list (MD5 / SHA-1 / BLAKE3). The document asks for an algorithm approved by an authority such as NIST.`,
    algMissingN: (n: number) => `${n} component(s) have a hash value but no algorithm.`,
    unverifiedLic: (n: number) => `${n} license(s) are not in the built-in short SPDX list, so they are unverified as identifiers (not necessarily wrong).`,
    badCpeN: (n: number) => `${n} CPE value(s) are malformed.`,
    depsNone: 'No dependency relationships entered (tick "direct dependency" or paste a dependency table).',
    depsSome: (n: number, t: number) => `${n} of ${t} component(s) do not appear in the dependency graph. They are written as "not stated", never as "no dependencies".`,
    depsOk: 'Every component appears somewhere in the dependency graph.',
    coverageNote: 'The document expects all components, including transitive dependencies, with no minimum depth. Multiple instances of the same component with different metadata are listed separately. This tool cannot discover components and cannot check that your list is complete.',
    machineNote: 'Output is CycloneDX 1.6 JSON.',
    unknownsOk: 'Every empty field is explicitly marked unknown or withheld.', withheldNote: (n: number) => `${n} field(s) are marked withheld. The document says the author should have a process for recipients to ask about withheld information, and that an SBOM may be considered incomplete if essential component data is withheld.`,
    unknownsNg: (n: number) => `${n} empty field(s) have no unknown / withheld mark.`,
    outOfScope: 'Outside the scope of this tool (handled by your organization\'s process).', producerNote: 'Name exactly one organization, using its full official name rather than an acronym. If unclear, state "unknown provenance" explicitly.', licenseNote: 'Mention the existence of proprietary license conditions if any. Without an identifier, give a URL where the full license details can be found.',
    updatesNote: 'Raise the SBOM version and re-export with every update.',
    noComps: 'No components entered.',
  },
} as const

function perComponent(comps: SbomComponent[], field: GapField, value: (c: SbomComponent) => boolean) {
  const lacking = comps.filter((c) => !value(c))
  const marked = lacking.filter((c) => c.gaps[field] && emptyFields(c).includes(field)).length
  return { total: comps.length, lacking: lacking.length, marked, open: lacking.length - marked }
}

export function cisaChecks(form: SbomForm, lang: Lang = 'ja'): ElementCheck[] {
  const X = T[lang]
  const comps = form.components.filter((c) => c.name.trim())
  const out: ElementCheck[] = []
  const add = (id: string, group: ElementGroup, status: ElementStatus, label: string, note = '') => out.push({ id, group, status, label, note })

  // SBOM-level
  add('author', 'sbom', form.author.trim() ? 'met' : 'missing', X.author, form.author.trim() ? X.authorNote : X.noAuthor)
  add('signature', 'sbom', 'unsupported', X.authorSignature, X.signature)
  add('timestamp', 'sbom', isRfc3339(form.timestamp) ? 'met' : 'missing', X.timestamp, isRfc3339(form.timestamp) ? '' : X.badTime)
  const toolGap = !!form.sourceToolName.trim() && !form.sourceToolVersion.trim()
  add('tool', 'sbom', toolGap ? 'caution' : 'met', X.tool, toolGap ? X.toolNoVersion : X.toolNote)
  add('context', 'sbom', form.generationContext ? 'met' : 'missing', X.context, form.generationContext ? X.ctxNote : X.noContext)
  add('format', 'sbom', 'met', X.format, X.formatNote)
  add('sbomVersion', 'sbom', form.sbomVersion >= 1 ? 'met' : 'missing', X.sbomVersion, X.versionNote(Math.max(1, Math.floor(form.sbomVersion) || 1)))

  // Component-level
  if (comps.length === 0) {
    for (const [id, label] of [['producer', X.producer], ['name', X.name], ['version', X.version], ['identifiers', X.identifiers], ['hash', X.hash], ['license', X.license], ['deps', X.deps]] as const) {
      add(id, 'component', 'missing', label, X.noComps)
    }
  } else {
    const status = (r: { lacking: number; marked: number; open: number }): ElementStatus => (r.lacking === 0 ? 'met' : r.open === 0 ? 'caution' : 'missing')
    const note = (r: { total: number; lacking: number; marked: number }) => (r.lacking === 0 ? X.allMet : X.missingN(r.lacking, r.total) + (r.marked ? ' ' + X.markedN(r.marked) : ''))

    const prod = perComponent(comps, 'producer', (c) => !!c.supplier.trim())
    add('producer', 'component', status(prod), X.producer, [note(prod), X.producerNote].join(' '))
    add('name', 'component', 'met', X.name, '')
    const ver = perComponent(comps, 'version', (c) => !!c.version.trim())
    add('version', 'component', status(ver), X.version, note(ver))

    const ident = perComponent(comps, 'identifier', (c) => !!c.cpe.trim() || buildPurl(c) !== null)
    const genericOnly = comps.filter((c) => !c.cpe.trim() && c.ecosystem === 'generic' && buildPurl(c) !== null).length
    const badCpe = comps.filter((c) => c.cpe.trim() && !isCpe(c.cpe)).length
    let st = status(ident)
    const idNotes = [note(ident)]
    if (genericOnly) idNotes.push(X.genericOnly(genericOnly))
    if (badCpe) { idNotes.push(X.badCpeN(badCpe)); if (st === 'met') st = 'caution' }
    if (genericOnly && st === 'met') st = 'caution'
    add('identifiers', 'component', st, X.identifiers, idNotes.join(' '))

    const hash = perComponent(comps, 'hash', (c) => !!c.hashAlg && !!c.hashValue.trim())
    const problems = comps.map((c) => checkHash(c.hashAlg, c.hashValue))
    const badHash = problems.filter((p) => p === 'bad-hex' || p === 'bad-length').length
    const weak = problems.filter((p) => p === 'weak').length
    const algMissing = comps.filter((c) => c.hashValue.trim() && !c.hashAlg).length
    let hs = status(hash)
    const hNotes = [note(hash)]
    if (badHash) { hNotes.push(X.badHashN(badHash)); hs = 'missing' }
    if (algMissing) { hNotes.push(X.algMissingN(algMissing)); hs = 'missing' }
    if (weak) { hNotes.push(X.weakHashN(weak)); if (hs === 'met') hs = 'caution' }
    add('hash', 'component', hs, X.hash, hNotes.join(' '))

    const lic = perComponent(comps, 'license', (c) => !!c.license.trim() || !!c.licenseUrl.trim())
    const unverified = comps.filter((c) => resolveLicense(c.license).kind === 'unverified').length
    let ls = status(lic)
    const lNotes = [note(lic)]
    if (unverified) { lNotes.push(X.unverifiedLic(unverified)); if (ls === 'met') ls = 'caution' }
    lNotes.push(X.licenseNote)
    add('license', 'component', ls, X.license, lNotes.join(' '))

    const inGraph = new Set<string>()
    comps.forEach((c) => { if (c.direct) inGraph.add(c.id); c.dependsOn.forEach((d) => { inGraph.add(d); inGraph.add(c.id) }) })
    const notIn = comps.filter((c) => !inGraph.has(c.id)).length
    if (inGraph.size === 0) add('deps', 'component', 'missing', X.deps, X.depsNone)
    else if (notIn > 0) add('deps', 'component', 'partial', X.deps, X.depsSome(notIn, comps.length))
    else add('deps', 'component', 'met', X.deps, X.depsOk)
  }

  // Practices: the tool can only describe or partly check these.
  add('coverage', 'practice', 'caution', X.coverage, X.coverageNote)
  add('machine', 'practice', 'met', X.machine, X.machineNote)
  const open = comps.reduce((n, c) => n + emptyFields(c).filter((f) => !c.gaps[f]).length, 0)
  const withheld = comps.reduce((n, c) => n + emptyFields(c).filter((f) => c.gaps[f] === 'withheld').length, 0)
  add('unknowns', 'practice', comps.length === 0 ? 'missing' : open === 0 ? (withheld ? 'caution' : 'met') : 'missing', X.unknowns, comps.length === 0 ? X.noComps : open === 0 ? [X.unknownsOk, withheld ? X.withheldNote(withheld) : ''].join(' ').trim() : X.unknownsNg(open))
  add('distribution', 'practice', 'unsupported', X.distribution, X.outOfScope)
  add('updates', 'practice', 'unsupported', X.updates, X.updatesNote)
  return out
}

// ---- Ambiguities and limits (always shown next to the checks) ----------------

export interface Notice {
  id: string
  text: string
}

const AMBIGUITY = {
  ja: [
    ['sig', '電子署名：承認された署名アルゴリズムと既存の署名基盤を使うことは示されていますが、SBOM への署名の形式や置き場所は、文書の対象外（符号化の詳細は範囲外）です。'],
    ['ident', '識別子：「少なくとも一つ」で、CPE と PURL が例です（UUID、組織固有の識別子、コミットハッシュ、OmniBOR、SWHID も可）。ただし「一意で、検索の鍵になる」ことが求められており、generic の PURL（自社で付けた名前）がそれを満たすかは、文書からは判断できません。'],
    ['unknown', '不明と非公開：区別して明示することは求められていますが、これはデータ項目ではなく運用上の慣行とされ、機械可読な表現は定められていません。このツールは CycloneDX の properties（secriptorium:unknown / secriptorium:withheld）に記録します。受け取る側のツールが読むとは限りません。'],
    ['hash', 'ハッシュ：「実行可能な成果物」に対する値で、成果物にアクセスできなければ「不明」と示します。成果物のない部品（ソースのみ、設定ファイル）での扱いは、文書からは判断できません。アルゴリズムは IANA の名前と、承認された方式が求められますが、CycloneDX の名前（SHA-256 など）との対応は示されていません。'],
    ['context', '生成コンテキスト：「ビルド前・ビルド中・ビルド後」は一般的な目安で、より具体的な識別子も認められています。どこまで具体的にすべきかは、文書からは判断できません。'],
    ['license', 'ライセンス：SPDX 識別子は「たとえば」の扱いで、複合式や、識別子のない独自ライセンスの書き方は示されていません。独自の条件がある場合は、その存在を記載します。'],
    ['coverage', '網羅性：推移的依存を含む全部品で、最小の深さはありません。しかし、網羅できているかを確かめる方法は、文書の対象外（検証は品質の別の話）です。他の SBOM へのリンクで満たすことも認められますが、受け取る側が全てにアクセスできることが前提です。'],
    ['version', 'SBOM バージョン：セマンティック バージョニング（メジャーは 1）や、シリアル番号（RFC 9562）が例です。CycloneDX の整数の version との対応は、示されていません。このツールは整数の version を出力し、シリアル番号は別に付けます。'],
  ],
  en: [
    ['sig', 'Signature: the document calls for an approved signature algorithm and existing signing infrastructure, but the form and placement of a signature inside an SBOM is out of scope (encoding details are not specified).'],
    ['ident', 'Identifiers: "at least one", with CPE and PURL as examples (UUIDs, organization-specific identifiers, commit hashes, OmniBOR and SWHID are also allowed). It also asks for identifiers that are unique and usable as look-up keys; whether a generic PURL (a locally chosen name) qualifies cannot be decided from the text.'],
    ['unknown', 'Unknown vs. withheld: the difference must be stated, but this is described as a practice, not a data field, and no machine-readable representation is defined. This tool records it as CycloneDX properties (secriptorium:unknown / secriptorium:withheld). A receiving tool may ignore them.'],
    ['hash', 'Hashes: defined for an "executable component artifact"; if the artifact is not available, state unknown. Treatment of components with no artifact (source-only, configuration files) cannot be decided from the text. The algorithm should use IANA names and be approved by an authority, but the mapping to CycloneDX names (such as SHA-256) is not given.'],
    ['context', 'Generation context: "before build", "build" and "after build" are general references and more specific identifiers are accepted. How specific to be cannot be decided from the text.'],
    ['license', 'Licenses: SPDX identifiers are given as an example. Compound expressions and custom licenses without an identifier are not addressed. State the existence of proprietary conditions if any.'],
    ['coverage', 'Coverage: all components including transitive dependencies, with no minimum depth. How to confirm completeness is outside the document (verification is treated as a separate quality topic). Linking to other SBOMs is accepted if the recipient can access them all.'],
    ['version', 'SBOM version: Semantic Versioning (major version 1) or a serial number (RFC 9562) are given as examples. The mapping to CycloneDX\'s integer version is not given. This tool writes the integer version and keeps a separate serial number.'],
  ],
} as const

const LIMITS_TEXT = {
  ja: [
    ['discover', '部品を自動で見つけることはできません。入力・貼り付けした内容を、整えて出力するだけです。文書は、ツールで生成・取り込み・分析することを求めています。ビルドやスキャンから SBOM を作るツール（CycloneDX や SPDX に対応したジェネレータ）の代わりにはなりません。'],
    ['sign', '電子署名はできません。秘密鍵をブラウザで扱うことは適切ではないためです。出力した JSON を、外部のツールで署名してください。'],
    ['verify', 'ハッシュが実物と一致するか、依存関係の図が完全かは、確認できません。このツールはファイルを読み込みません。ハッシュ値は、別のツールで計算して貼り付けてください。'],
    ['spdx', 'SPDX ライセンス一覧は、よく使われる一部だけを内蔵しています。一覧にない識別子は、誤りとは限らず「未確認」と表示します。'],
    ['names', 'コンポーネント名は一つだけです。文書が認める「別名の複数登録」には対応していません。'],
    ['scale', '一度に扱える量には上限があります（貼り付け 20 万文字、2000 行）。大規模な製品では、専用のツールが必要です。'],
    ['claim', 'この画面の表示は、自己点検の補助です。要素の一覧は、CISA 等の「2026 Minimum Elements for a Software Bill of Materials (SBOM)」（バージョン 2.1、2026年7月29日）に基づきます。文書自身が、新たな要件を作るものでも、コンプライアンス・規制・法務の助言でもないと述べています。適合の証明・認証ではありません。'],
  ],
  en: [
    ['discover', 'It cannot discover components. It only tidies and exports what you type or paste. The document expects SBOMs to be generated, ingested and analyzed with tools. This tool does not replace a generator that builds an SBOM from a build or scan (a CycloneDX or SPDX generator).'],
    ['sign', 'It cannot sign. Handling private keys in a browser is not appropriate. Sign the exported JSON with an external tool.'],
    ['verify', 'It cannot confirm that a hash matches the real artifact, or that the dependency graph is complete. It does not read files. Compute hash values with another tool and paste them.'],
    ['spdx', 'Only a small subset of the SPDX license list is built in. An identifier not in it is shown as "unverified", not as wrong.'],
    ['names', 'Only one component name can be entered. The multiple alternate names that the document allows are not supported.'],
    ['scale', 'There are size limits (200,000 characters and 2,000 rows per paste). Large products need a dedicated tool.'],
    ['claim', 'This panel is a self-check aid. The element list follows "2026 Minimum Elements for a Software Bill of Materials (SBOM)" by CISA and partners (version 2.1, 29 July 2026). The document itself says it creates no new requirements and is not compliance, regulatory or legal advice. This is not proof or certification of conformance.'],
  ],
} as const

export function cisaAmbiguities(lang: Lang = 'ja'): Notice[] {
  return AMBIGUITY[lang].map(([id, text]) => ({ id, text }))
}

export function cisaLimits(lang: Lang = 'ja'): Notice[] {
  return LIMITS_TEXT[lang].map(([id, text]) => ({ id, text }))
}

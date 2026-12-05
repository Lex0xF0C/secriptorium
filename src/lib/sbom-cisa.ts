// Status of an SBOM form against the CISA "2026 Minimum Elements for a Software Bill of
// Materials (SBOM)". No Vue imports.
//
// IMPORTANT: this is a self-check aid, not a conformance test or certification.
// The element list below was assembled from secondary reports of the document. The official PDF
// could not be retrieved while this was written, so names, definitions and requirement levels may
// differ from the real text. Compare with the official document before relying on any of it.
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
    noAuthor: '作成者が未入力です。', signature: 'ブラウザ内では署名できません。CycloneDX の署名機能を持つ外部ツールで、出力した JSON に署名してください。',
    badTime: 'タイムスタンプの形式が RFC 3339（RFC 9557 の基本形）ではありません。',
    toolNote: 'Secriptorium を自動で記録します。実際にデータを収集したツールがあれば、下の欄に入力してください。',
    noContext: '生成のタイミング（ビルド前・ビルド中・ビルド後）を選んでください。',
    ctxNote: '選択肢は、CycloneDX の pre-build / build / post-build に対応づけて出力します。',
    formatNote: 'CycloneDX 1.6 で出力します。',
    versionNote: (n: number) => `この SBOM は第 ${n} 版です。`,
    allMet: '全部品に値があります。', missingN: (n: number, t: number) => `${t} 件中 ${n} 件が未入力です。`,
    markedN: (n: number) => `うち ${n} 件は「不明／非公開」と明示されています。`,
    genericOnly: (n: number) => `${n} 件は generic の PURL のみです（自社で付けた識別子で、公開の識別子とは限りません）。`,
    badHashN: (n: number) => `${n} 件のハッシュは、形式・桁数がアルゴリズムと合いません。`,
    weakHashN: (n: number) => `${n} 件は、強度の弱いアルゴリズム（MD5 / SHA-1）です。`,
    algMissingN: (n: number) => `${n} 件は、値があるのにアルゴリズムが未選択です。`,
    unverifiedLic: (n: number) => `${n} 件のライセンスは、内蔵の短い SPDX 一覧にないため、識別子として未確認です（誤りとは限りません）。`,
    badCpeN: (n: number) => `${n} 件の CPE は形式が正しくありません。`,
    depsNone: '依存関係が一つも入力されていません（「直接依存」のチェック、または依存関係の貼り付け）。',
    depsSome: (n: number, t: number) => `依存関係の図に載っていない部品が ${n} 件（全 ${t} 件）あります。「関係なし」とは扱わず、「記載なし」として出力します。`,
    depsOk: '全部品が、依存関係の図のどこかに載っています。',
    coverageNote: 'このツールは部品を自動で見つけられません。入力した一覧が、推移的依存を含めて漏れがないかは、確認できません。',
    machineNote: 'CycloneDX 1.6 の JSON で出力します。',
    unknownsOk: '空欄はすべて、「不明」または「非公開」と明示されています。',
    unknownsNg: (n: number) => `空のまま、不明・非公開の指定もない項目が ${n} 件あります。`,
    outOfScope: 'このツールの範囲外です（組織の運用で対応します）。',
    updatesNote: '更新のたびに、SBOM バージョンを上げて再作成してください。',
    noComps: '部品が入力されていません。',
  },
  en: {
    author: 'SBOM Author', authorSignature: 'SBOM Author Signature', timestamp: 'SBOM Timestamp', tool: 'SBOM Tool Name and Version',
    context: 'SBOM Generation Context', format: 'SBOM Data Format (name and version)', sbomVersion: 'SBOM Version',
    producer: 'Component Producer', name: 'Component Name', version: 'Component Version', identifiers: 'Component Identifiers (PURL / CPE)',
    hash: 'Component Hash (value and algorithm)', license: 'Component License', deps: 'Component Dependency Relationship',
    coverage: 'Coverage (all components, including transitive)', machine: 'Machine-processable data', unknowns: 'Explicitly identifying unknown information', distribution: 'Distribution and delivery', updates: 'Updates (new SBOM per release, corrections)',
    noAuthor: 'The author is empty.', signature: 'A browser cannot sign the SBOM. Sign the exported JSON with an external tool that supports CycloneDX signatures.',
    badTime: 'The timestamp is not in RFC 3339 form (the basic form of RFC 9557).',
    toolNote: 'Secriptorium is recorded automatically. If another tool actually collected the data, enter it below.',
    noContext: 'Choose when the data was gathered (before build, build or after build).',
    ctxNote: 'The choices are written as CycloneDX pre-build / build / post-build.',
    formatNote: 'Output is CycloneDX 1.6.',
    versionNote: (n: number) => `This is SBOM version ${n}.`,
    allMet: 'All components have a value.', missingN: (n: number, t: number) => `${n} of ${t} component(s) are empty.`,
    markedN: (n: number) => `${n} of them are explicitly marked unknown or withheld.`,
    genericOnly: (n: number) => `${n} component(s) have only a generic PURL (a locally chosen identifier that may not be a public one).`,
    badHashN: (n: number) => `${n} hash value(s) do not match the form or length of their algorithm.`,
    weakHashN: (n: number) => `${n} hash value(s) use a weak algorithm (MD5 / SHA-1).`,
    algMissingN: (n: number) => `${n} component(s) have a hash value but no algorithm.`,
    unverifiedLic: (n: number) => `${n} license(s) are not in the built-in short SPDX list, so they are unverified as identifiers (not necessarily wrong).`,
    badCpeN: (n: number) => `${n} CPE value(s) are malformed.`,
    depsNone: 'No dependency relationships entered (tick "direct dependency" or paste a dependency table).',
    depsSome: (n: number, t: number) => `${n} of ${t} component(s) do not appear in the dependency graph. They are written as "not stated", never as "no dependencies".`,
    depsOk: 'Every component appears somewhere in the dependency graph.',
    coverageNote: 'This tool cannot discover components. It cannot check that your list is complete, including transitive dependencies.',
    machineNote: 'Output is CycloneDX 1.6 JSON.',
    unknownsOk: 'Every empty field is explicitly marked unknown or withheld.',
    unknownsNg: (n: number) => `${n} empty field(s) have no unknown / withheld mark.`,
    outOfScope: 'Outside the scope of this tool (handled by your organization\'s process).',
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
  add('author', 'sbom', form.author.trim() ? 'met' : 'missing', X.author, form.author.trim() ? '' : X.noAuthor)
  add('signature', 'sbom', 'unsupported', X.authorSignature, X.signature)
  add('timestamp', 'sbom', isRfc3339(form.timestamp) ? 'met' : 'missing', X.timestamp, isRfc3339(form.timestamp) ? '' : X.badTime)
  add('tool', 'sbom', 'met', X.tool, X.toolNote)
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
    add('producer', 'component', status(prod), X.producer, note(prod))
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
  add('unknowns', 'practice', comps.length === 0 ? 'missing' : open === 0 ? 'met' : 'missing', X.unknowns, comps.length === 0 ? X.noComps : open === 0 ? X.unknownsOk : X.unknownsNg(open))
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
    ['sig', '電子署名：必須かどうか、どの署名方式を使うかが、二次的な報告では明確ではありません。'],
    ['ident', '識別子：PURL と CPE のどちらか一つで足りるのか、どちらが望ましいのかが明確ではありません。generic の PURL は、公開された識別子とは限りません。'],
    ['unknown', '不明と非公開：区別して示すことは求められていますが、機械可読な表現方法は定められていないと報じられています。このツールは CycloneDX の properties（secriptorium:unknown / secriptorium:withheld）に記録します。受け取る側のツールが読めるとは限りません。'],
    ['hash', 'ハッシュ：「実行可能な成果物」に対する値とされますが、ソースのみのライブラリや、成果物が無い部品での扱い、許容するアルゴリズムは明確ではありません。'],
    ['context', '生成コンテキスト：選択肢の数と呼び名、CycloneDX・SPDX での表現の対応が、流派によって異なる可能性があります。'],
    ['license', 'ライセンス：SPDX 識別子が望ましいとされますが、複合式や、識別子のない独自ライセンスの扱いは明確ではありません。'],
    ['coverage', '網羅性：「最小の深さは設けない」とされますが、どこまでを網羅と呼ぶか、どう確認するかは示されていません。'],
    ['time', 'タイムスタンプ：RFC 9557 とする報告が一つの情報源にありました。このツールは RFC 3339 形式（RFC 9557 の基本形）で出力します。'],
  ],
  en: [
    ['sig', 'Signature: secondary reports do not make clear whether it is mandatory or which signature scheme to use.'],
    ['ident', 'Identifiers: unclear whether one of PURL or CPE is enough, or which is preferred. A generic PURL is not necessarily a public identifier.'],
    ['unknown', 'Unknown vs. withheld: the difference must be shown, but reports say no machine-readable representation is defined. This tool records it as CycloneDX properties (secriptorium:unknown / secriptorium:withheld). A receiving tool may ignore them.'],
    ['hash', 'Hashes: described for "executable component artifacts". Treatment of source-only libraries and of components with no artifact, and the accepted algorithms, are unclear.'],
    ['context', 'Generation context: the number and names of the choices, and their mapping to CycloneDX and SPDX, may be read differently.'],
    ['license', 'Licenses: SPDX identifiers are preferred, but the handling of compound expressions and of custom licenses without an identifier is unclear.'],
    ['coverage', 'Coverage: "no minimum depth" is stated, but what counts as complete and how to verify it is not described.'],
    ['time', 'Timestamp: one source reports RFC 9557. This tool writes RFC 3339 form (the basic form of RFC 9557).'],
  ],
} as const

const LIMITS_TEXT = {
  ja: [
    ['discover', '部品を自動で見つけることはできません。入力・貼り付けした内容を、整えて出力するだけです。ビルドやスキャンから SBOM を生成するツール（CycloneDX や SPDX に対応したジェネレータ）の代わりにはなりません。'],
    ['sign', '電子署名はできません。秘密鍵をブラウザで扱うことは適切ではないためです。出力した JSON を、外部のツールで署名してください。'],
    ['verify', 'ハッシュが実物と一致するか、依存関係の図が完全かは、確認できません。ファイルは読み込みません。ハッシュ値は、別のツールで計算して貼り付けてください。'],
    ['spdx', 'SPDX ライセンス一覧は、よく使われる一部だけを内蔵しています。一覧にない識別子は、誤りとは限らず「未確認」と表示します。'],
    ['scale', '一度に扱える量には上限があります（貼り付け 20 万文字、2000 行）。大規模な製品では、専用のツールが必要です。'],
    ['claim', 'この画面の表示は、自己点検の補助です。CISA の最小要素への適合を、証明・認証するものではありません。この要素の一覧は、二次的な報告から作っており、公式の文書と差がある可能性があります。公式の PDF と照らして確認してください。'],
  ],
  en: [
    ['discover', 'It cannot discover components. It only tidies and exports what you type or paste. It does not replace a generator that builds an SBOM from a build or a scan (a CycloneDX or SPDX generator).'],
    ['sign', 'It cannot sign. Handling private keys in a browser is not appropriate. Sign the exported JSON with an external tool.'],
    ['verify', 'It cannot confirm that a hash matches the real artifact, or that the dependency graph is complete. It does not read files. Compute hash values with another tool and paste them.'],
    ['spdx', 'Only a small subset of the SPDX license list is built in. An identifier not in it is shown as "unverified", not as wrong.'],
    ['scale', 'There are size limits (200,000 characters and 2,000 rows per paste). Large products need a dedicated tool.'],
    ['claim', 'This panel is a self-check aid. It does not prove or certify conformance with the CISA minimum elements. The element list was built from secondary reports and may differ from the official document. Compare with the official PDF.'],
  ],
} as const

export function cisaAmbiguities(lang: Lang = 'ja'): Notice[] {
  return AMBIGUITY[lang].map(([id, text]) => ({ id, text }))
}

export function cisaLimits(lang: Lang = 'ja'): Notice[] {
  return LIMITS_TEXT[lang].map(([id, text]) => ({ id, text }))
}

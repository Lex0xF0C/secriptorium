// SPDX 3.0.1 (JSON-LD) output for the SBOM form, plus honest notes about what this
// browser-only tool can and cannot do for SPDX.
//
// Source: SPDX Specification 3.0.1 (https://spdx.github.io/spdx-spec/v3.0.1/): the model pages
// (SpdxDocument, Sbom, Package, Relationship, CreationInfo, Hash, ExternalIdentifier, vocabularies),
// the serialization page and the JSON-LD context. Names below (type names and the `software_` /
// `simplelicensing_` prefixed properties) are the ones that context defines.
//
// This is a best-effort writer, not a validator, and never a conformance claim. It writes only
// what the form states: no invented hashes, licenses, dependencies or relationship completeness.
// Pure TypeScript, no Vue.

import pkg from '../../package.json'
import {
  type SbomForm, type SbomComponent, buildPurl, emptyFields,
} from './sbom'
import { resolveLicense, isCpe, type HashAlg } from './sbom-elements'

export type Lang = 'ja' | 'en'

export const SPDX_VERSION = '3.0.1'
export const SPDX_CONTEXT = 'https://spdx.org/rdf/3.0.1/spdx-context.jsonld'

// Hash algorithm names of the SPDX HashAlgorithm vocabulary
const HASH_ALG_SPDX: Record<HashAlg, string> = {
  'SHA-256': 'sha256', 'SHA-384': 'sha384', 'SHA-512': 'sha512',
  'SHA3-256': 'sha3_256', 'SHA3-384': 'sha3_384', 'SHA3-512': 'sha3_512',
  BLAKE3: 'blake3', 'SHA-1': 'sha1', MD5: 'md5',
}

// SoftwarePurpose vocabulary
const PURPOSE: Record<string, string> = {
  library: 'library', framework: 'framework', application: 'application',
  'operating-system': 'operatingSystem', firmware: 'firmware', device: 'device',
}

// SbomType vocabulary. The mapping from the CISA-style "generation context" is an interpretation (see the notes).
const SBOM_TYPE = { before_build: 'source', build: 'build', after_build: 'analyzed' } as const

type Json = Record<string, unknown>

/** SPDX DateTime: UTC, seconds resolution, "YYYY-MM-DDThh:mm:ssZ". Returns '' when the input is not a valid date. */
export function spdxDateTime(ts: string): string {
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().replace(/\.\d+Z$/, 'Z')
}

function idBase(form: SbomForm): string {
  return `https://spdx.org/spdxdocs/secriptorium-${form.serial}`
}

/**
 * Builds the SPDX 3.0.1 JSON-LD document. Returns a plain object; JSON.stringify drops undefined values.
 * Element IDs are generated from the SBOM serial number (the same input always gives the same output).
 */
export function buildSpdx(form: SbomForm): Json {
  const base = idBase(form)
  const CI = '_:creationinfo'
  const created = spdxDateTime(form.timestamp)
  const graph: Json[] = []
  const elementIds: string[] = []
  const el = (e: Json): string => {
    graph.push(e)
    elementIds.push(e.spdxId as string)
    return e.spdxId as string
  }

  // Agents (deduplicated by name)
  const orgIds = new Map<string, string>()
  const org = (name: string): string => {
    const key = name.trim()
    if (!orgIds.has(key)) {
      orgIds.set(key, el({ type: 'Organization', spdxId: `${base}/org-${orgIds.size + 1}`, creationInfo: CI, name: key }))
    }
    return orgIds.get(key)!
  }

  const createdBy: string[] = []
  if (form.author.trim()) createdBy.push(org(form.author))
  const agent = el({ type: 'SoftwareAgent', spdxId: `${base}/agent-secriptorium`, creationInfo: CI, name: 'Secriptorium' })
  if (createdBy.length === 0) createdBy.push(agent) // createdBy needs at least one Agent; the software that wrote the file is the honest one
  const createdUsing = [el({
    type: 'Tool', spdxId: `${base}/tool-secriptorium`, creationInfo: CI, name: 'Secriptorium',
    comment: pkg.version ? `version ${pkg.version}` : undefined,
  })]
  if (form.sourceToolName.trim()) {
    createdUsing.push(el({
      type: 'Tool', spdxId: `${base}/tool-source`, creationInfo: CI, name: form.sourceToolName.trim(),
      comment: form.sourceToolVersion.trim() ? `version ${form.sourceToolVersion.trim()}` : undefined,
    }))
  }

  const comps = form.components.filter((c) => c.name.trim())
  const pkgId = new Map<string, string>()
  comps.forEach((c, i) => pkgId.set(c.id, `${base}/pkg-${i + 1}`))

  const gapComment = (c: SbomComponent): string | undefined => {
    const empty = new Set(emptyFields(c))
    const parts: string[] = []
    for (const kind of ['unknown', 'withheld'] as const) {
      const fs = Object.entries(c.gaps).filter(([f, k]) => k === kind && empty.has(f as never)).map(([f]) => f)
      if (fs.length) parts.push(`secriptorium:${kind}=${fs.join(',')}`)
    }
    return parts.length ? parts.join('; ') : undefined
  }

  const root = el({
    type: 'software_Package', spdxId: `${base}/pkg-root`, creationInfo: CI,
    name: form.appName.trim() || 'unnamed',
    software_packageVersion: form.appVersion.trim() || undefined,
    software_primaryPurpose: PURPOSE[form.appType],
    suppliedBy: form.appSupplier.trim() ? org(form.appSupplier) : undefined,
    comment: form.isDemo ? 'SAMPLE DATA - fictional product' : undefined,
  })

  const licenseRels: Json[] = []
  let licN = 0
  const licenseIds = new Map<string, string>()
  comps.forEach((c) => {
    const ext: Json[] = []
    const cpe = c.cpe.trim()
    if (cpe && isCpe(cpe)) {
      ext.push({ type: 'ExternalIdentifier', externalIdentifierType: cpe.toLowerCase().startsWith('cpe:2.3:') ? 'cpe23' : 'cpe22', identifier: cpe })
    }
    const hash = c.hashAlg && c.hashValue.trim()
      ? [{ type: 'Hash', algorithm: HASH_ALG_SPDX[c.hashAlg], hashValue: c.hashValue.trim().toLowerCase() }]
      : undefined
    const id = el({
      type: 'software_Package', spdxId: pkgId.get(c.id)!, creationInfo: CI,
      name: c.name.trim(),
      software_packageVersion: c.version.trim() || undefined,
      software_packageUrl: buildPurl(c) ?? undefined,
      software_primaryPurpose: PURPOSE[c.type],
      suppliedBy: c.supplier.trim() ? org(c.supplier) : undefined,
      externalIdentifier: ext.length ? ext : undefined,
      verifiedUsing: hash,
      comment: gapComment(c),
    })
    // The license is written only when it is a known SPDX id or expression. Unverified text is not turned into an expression.
    const r = resolveLicense(c.license)
    if (r.kind === 'id' || r.kind === 'expression') {
      if (!licenseIds.has(r.value)) {
        licN += 1
        licenseIds.set(r.value, el({
          type: 'simplelicensing_LicenseExpression', spdxId: `${base}/license-${licN}`, creationInfo: CI,
          simplelicensing_licenseExpression: r.value,
        }))
      }
      licenseRels.push({ from: id, to: [licenseIds.get(r.value)], relationshipType: 'hasDeclaredLicense' })
    }
  })

  // Relationships: only the ones that the form states. No completeness is claimed.
  const rels: Json[] = []
  const direct = comps.filter((c) => c.direct).map((c) => pkgId.get(c.id)!)
  if (direct.length) rels.push({ from: root, to: direct, relationshipType: 'dependsOn' })
  comps.forEach((c) => {
    const to = c.dependsOn.filter((d) => pkgId.has(d)).map((d) => pkgId.get(d)!)
    if (to.length) rels.push({ from: pkgId.get(c.id)!, to, relationshipType: 'dependsOn' })
  })
  ;[...licenseRels, ...rels].forEach((r, i) => {
    el({ type: 'Relationship', spdxId: `${base}/rel-${i + 1}`, creationInfo: CI, ...r })
  })

  const sbomId = `${base}/sbom`
  const docId = `${base}/document`
  const profiles = ['core', 'software', ...(licenseIds.size ? ['simpleLicensing'] : [])]
  const sbom: Json = {
    type: 'software_Sbom', spdxId: sbomId, creationInfo: CI,
    software_sbomType: form.generationContext ? [SBOM_TYPE[form.generationContext]] : undefined,
    rootElement: [root],
    element: elementIds.filter((i) => i !== root),
    profileConformance: profiles,
  }
  const document: Json = {
    type: 'SpdxDocument', spdxId: docId, creationInfo: CI,
    name: `${form.appName.trim() || 'unnamed'} SBOM`,
    profileConformance: profiles,
    rootElement: [sbomId],
  }

  return {
    '@context': SPDX_CONTEXT,
    '@graph': [
      { type: 'CreationInfo', '@id': CI, specVersion: SPDX_VERSION, created: created || undefined, createdBy, createdUsing },
      document,
      sbom,
      ...graph,
    ],
  }
}

// ---- notes shown next to the output ------------------------------------

export interface SpdxCheck { id: string; ok: boolean; text: string }
export interface Notice { id: string; text: string }

const CHECK_TEXT = {
  ja: {
    time: '作成時刻を SPDX の日時形式（UTC・秒単位）に変換できない（created を出力できません）',
    author: '作成者が空のため、createdBy には、この文書を書いたソフトウェア（Secriptorium）だけを入れています。',
    lic: (n: number) => `${n} 件のライセンスは、内蔵の短い SPDX 一覧にないため、SPDX の式として出力していません（誤りとは限りません）。`,
    deps: '依存関係は、入力で示された分だけを dependsOn として出力しています（網羅性 completeness は主張していません）。',
    comps: '部品が1つもありません。',
  },
  en: {
    time: 'The creation time cannot be converted to the SPDX date-time form (UTC, seconds); created is left out.',
    author: 'The author is empty, so createdBy holds only the software that wrote this file (Secriptorium).',
    lic: (n: number) => `${n} license(s) are not in the built-in short SPDX list and are not written as SPDX license expressions (not necessarily wrong).`,
    deps: 'Dependencies are written as dependsOn only where the input states them (no completeness is claimed).',
    comps: 'There are no components.',
  },
} as const

export function spdxChecks(form: SbomForm, lang: Lang = 'en'): SpdxCheck[] {
  const X = CHECK_TEXT[lang]
  const out: SpdxCheck[] = []
  const comps = form.components.filter((c) => c.name.trim())
  if (comps.length === 0) out.push({ id: 'comps', ok: false, text: X.comps })
  if (!spdxDateTime(form.timestamp)) out.push({ id: 'time', ok: false, text: X.time })
  if (!form.author.trim()) out.push({ id: 'author', ok: false, text: X.author })
  const unverified = comps.filter((c) => resolveLicense(c.license).kind === 'unverified').length
  if (unverified) out.push({ id: 'license', ok: false, text: X.lic(unverified) })
  if (comps.some((c) => c.direct || c.dependsOn.length)) out.push({ id: 'deps', ok: true, text: X.deps })
  return out
}

const AMBIG_TEXT = {
  ja: [
    ['ids', '要素の ID：spdxId は IRI であることだけが求められ、決め方は利用者に任されています。このツールは SBOM のシリアル番号から https://spdx.org/spdxdocs/secriptorium-… という形の ID を作ります。自組織の名前空間で公開する場合は、置き換えてください。'],
    ['ctx', '生成コンテキスト：CISA 風の「ビルド前・ビルド中・ビルド後」を、SPDX の sbomType（source / build / analyzed）に対応づけるのは、このツールの解釈です。公式の対応表はありません。設計段階（design）、配備済み（deployed）、実行時（runtime）は選べません。'],
    ['license', 'ライセンス：宣言（hasDeclaredLicense）と結論（hasConcludedLicense）の区別は、定義の文面だけでは判断が分かれます。このツールは、利用者が入力したライセンスを「宣言されたライセンス」として出力します。'],
    ['scope', '依存関係：dependsOn は、ライフサイクルの範囲（LifecycleScopedRelationship の scope）を付けられますが、入力にないため付けていません。'],
    ['complete', '依存関係の網羅性：Relationship の completeness（complete / incomplete / noAssertion）は、入力から言えないため付けていません。「依存なし」を表す NoneElement も、使っていません。'],
    ['unknown', '不明と非公開：SPDX には、CycloneDX のような専用の表現がありません。値が空の項目は省き、「不明」「非公開」の印は、パッケージの comment に文章として残します（機械可読ではありません）。'],
    ['profile', 'プロファイル：core・software（ライセンスがあれば simpleLicensing）を profileConformance に書きます。これは「そのプロファイルの要素を使っている」という意味合いで、適合の主張ではありません。'],
  ],
  en: [
    ['ids', 'Element IDs: spdxId only has to be an IRI; how to choose it is left to you. This tool builds IDs like https://spdx.org/spdxdocs/secriptorium-… from the SBOM serial number. Replace them with a namespace you control if you publish the file.'],
    ['ctx', 'Generation context: mapping the CISA-style "before build / build / after build" to the SPDX sbomType (source / build / analyzed) is this tool\'s interpretation; there is no official mapping. design, deployed and runtime cannot be chosen.'],
    ['license', 'Licenses: the difference between declared (hasDeclaredLicense) and concluded (hasConcludedLicense) can be read in more than one way from the definition text. This tool writes the license you typed as the declared license.'],
    ['scope', 'Dependencies: dependsOn can carry a lifecycle scope (LifecycleScopedRelationship), but the input has none, so none is written.'],
    ['complete', 'Dependency completeness: Relationship completeness (complete / incomplete / noAssertion) is not set because the input cannot say it. The NoneElement ("no dependencies") is not used either.'],
    ['unknown', 'Unknown vs. withheld: SPDX has no dedicated form like the CycloneDX properties. Empty values are left out, and the "unknown" / "withheld" marks are kept as text in the package comment (not machine-readable).'],
    ['profile', 'Profiles: core and software (plus simpleLicensing when a license is written) go into profileConformance. This means "elements of that profile are used", not a claim of conformance.'],
  ],
} as const

const LIMIT_TEXT = {
  ja: [
    ['validate', 'SPDX の JSON スキーマと OWL/SHACL による検証は、ブラウザ内では行っていません。公式のツール（例：spdx-tools）で必ず確認してください。'],
    ['scope', '出力は SBOM に必要な範囲（Core・Software・SimpleLicensing の一部）だけです。ExpandedLicensing、Security（脆弱性・VEX）、Build、AI、Dataset の各プロファイルは出力しません。VEX は、別に CycloneDX と CSAF で出力できます。'],
    ['files', 'ファイル、スニペット、ハッシュの計算には対応していません。パッケージ単位で、入力された値だけを出力します。'],
    ['spdx2', 'SPDX 2.x の形式（tag-value、JSON、RDF）は出力しません。SPDX 3.0.1 の JSON-LD だけです。'],
    ['sign', '署名や、外部の SPDX 文書への参照（import / ExternalMap）は扱いません。'],
  ],
  en: [
    ['validate', 'The SPDX JSON schema and the OWL/SHACL validation are not run in the browser. Always check the result with an official tool (for example spdx-tools).'],
    ['scope', 'Only what an SBOM needs is written (Core, Software and part of SimpleLicensing). ExpandedLicensing, Security (vulnerabilities / VEX), Build, AI and Dataset profiles are not written. VEX is available separately as CycloneDX and CSAF.'],
    ['files', 'Files, snippets and hash computation are not supported. Only package-level values that you entered are written.'],
    ['spdx2', 'SPDX 2.x formats (tag-value, JSON, RDF) are not written; only SPDX 3.0.1 JSON-LD.'],
    ['sign', 'Signatures and references to other SPDX documents (import / ExternalMap) are not handled.'],
  ],
} as const

export function spdxAmbiguities(lang: Lang = 'en'): Notice[] {
  return AMBIG_TEXT[lang].map(([id, text]) => ({ id, text }))
}
export function spdxLimits(lang: Lang = 'en'): Notice[] {
  return LIMIT_TEXT[lang].map(([id, text]) => ({ id, text }))
}

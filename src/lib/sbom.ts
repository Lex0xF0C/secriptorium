// SBOM / VEX のデータ型、貼り付け（TSV / CSV）の解析、PURL の生成、
// CycloneDX (JSON) の生成、入力チェック、デモデータ。Vue に依存しません。
//
// 設計の要点
// - 部品表（SBOM）と、脆弱性ごとの判定（VEX）は、別の表として持つ。
//   VEX の1件は「どの脆弱性（CVE）が、どの部品に対して、どういう状態か」を表すため。
// - 出力は、入力データだけで決まる（同じ入力なら同じ出力）。
//   シリアル番号と作成時刻は、入力データの側（SbomForm）に持たせる。
// - 貼り付けた内容は、プレーンテキストとして解析する。サイズに上限を設ける。
// - 入力にない値を、勝手に補わない（バージョンが空なら空のまま。チェックで知らせる）。

import pkg from '../../package.json'
import { readTable, type Delimiter } from './table'
import {
  type HashAlg, type GenerationContext, type GapField, type GapKind,
  CDX_PHASE, GAP_FIELDS, checkHash, normalizeHashAlg, resolveLicense, isHashAlg,
} from './sbom-elements'

// ---- 型 ---------------------------------------------------------------

export const LIMITS = { maxChars: 200_000, maxRows: 2000, maxField: 200, maxStatements: 500 }

export const ECOSYSTEMS = ['generic', 'npm', 'pypi', 'maven', 'golang', 'nuget', 'cargo'] as const
export type Ecosystem = (typeof ECOSYSTEMS)[number]

export const COMPONENT_TYPES = ['library', 'framework', 'application', 'operating-system', 'firmware'] as const
export type ComponentType = (typeof COMPONENT_TYPES)[number]

export const ROOT_TYPES = ['application', 'firmware', 'device'] as const
export type RootType = (typeof ROOT_TYPES)[number]

export interface SbomComponent {
  id: string // 画面上の行の識別用（出力には使わない）
  name: string
  version: string
  supplier: string
  ecosystem: Ecosystem
  type: ComponentType
  // Fields for the 2026 CISA minimum elements. All optional; empty stays empty.
  license: string // SPDX id or expression, as typed
  licenseUrl: string // fallback when no SPDX id exists
  hashAlg: HashAlg | ''
  hashValue: string
  cpe: string
  direct: boolean // a direct dependency of the product (listed under the root in the graph)
  dependsOn: string[] // SbomComponent.id values this component depends on
  gaps: Partial<Record<GapField, GapKind>> // explicit "unknown" / "withheld" marks for empty fields
}

// 状態の名前は、VEX で共通して使われる言葉にしておく。CycloneDX の言葉への変換は出力時に行う。
export const VEX_STATES = ['not_affected', 'affected', 'under_investigation', 'fixed'] as const
export type VexState = (typeof VEX_STATES)[number]

// CycloneDX の analysis.justification の値
export const JUSTIFICATIONS = [
  'code_not_present',
  'code_not_reachable',
  'requires_configuration',
  'requires_dependency',
  'requires_environment',
  'protected_by_compiler',
  'protected_at_runtime',
  'protected_at_perimeter',
  'protected_by_mitigating_control',
] as const
export type Justification = (typeof JUSTIFICATIONS)[number]

export interface VexStatement {
  id: string
  cve: string
  componentId: string // SbomComponent.id
  state: VexState
  justification: Justification | '' // state が not_affected のときだけ使う
  detail: string
}

export interface SbomForm {
  appName: string
  appVersion: string
  appType: RootType
  appSupplier: string // 製造元（任意）
  author: string // この文書の作成者
  serial: string // SBOM のシリアル番号（UUID）
  vexSerial: string // VEX のシリアル番号（UUID）
  timestamp: string // 作成時刻（ISO 8601）
  isDemo: boolean
  sbomVersion: number // revision number of this SBOM (1 for the first)
  generationContext: GenerationContext | '' // lifecycle point at which the data was gathered
  sourceToolName: string // tool that actually discovered the data (e.g. a scanner); empty = typed by hand
  sourceToolVersion: string
  components: SbomComponent[]
  statements: VexStatement[]
}

// 画面に出す日本語の名前と説明
export const STATE_JA: Record<VexState, string> = {
  not_affected: '影響なし',
  affected: '影響あり',
  under_investigation: '調査中',
  fixed: '修正済み',
}

export const TYPE_JA: Record<ComponentType, string> = {
  library: 'ライブラリ',
  framework: 'フレームワーク',
  application: 'アプリケーション',
  'operating-system': 'OS',
  firmware: 'ファームウェア',
}
export const ROOT_JA: Record<RootType, string> = {
  application: 'アプリケーション',
  firmware: 'ファームウェア',
  device: '機器（デバイス）',
}

// 「影響なし」と言える理由。上ほど、よくある理由
export const JUSTIFICATION_JA: Record<Justification, string> = {
  code_not_present: '問題の部品（コード）が、製品に含まれていない',
  code_not_reachable: '含まれているが、問題のコードが、製品のどこからも呼び出されない',
  requires_configuration: '攻撃には特定の設定が必要で、製品はその設定になっていない',
  requires_dependency: '攻撃には別の部品が必要で、製品にはそれがない',
  requires_environment: '攻撃には特定の動作環境が必要で、製品の環境にはあてはまらない',
  protected_by_compiler: 'コンパイラの保護機能で、攻撃が成立しない',
  protected_at_runtime: '実行時の保護（ASLR、サンドボックスなど）で、攻撃が成立しない',
  protected_at_perimeter: '製品の外側（ネットワーク境界など）で、攻撃が遮断される',
  protected_by_mitigating_control: 'ほかの緩和策で、攻撃が防がれている',
}

// ---- 小さな道具 -------------------------------------------------------

function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function newId(): string {
  return randomHex(4)
}

/** UUID v4。crypto.randomUUID がない環境では getRandomValues から作る（固定値は使わない）。 */
export function newUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const h = randomHex(16).split('')
  h[12] = '4'
  h[16] = '89ab'[parseInt(h[16], 16) % 4]
  const s = h.join('')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`
}

/** 見えない文字や全角スペースを整え、前後の空白を除き、長さを制限する。 */
function clean(s: string): string {
  return s
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u00A0\u3000]/g, ' ')
    .trim()
    .slice(0, LIMITS.maxField)
}
/** バージョンなどの短い値用。全角の英数字を半角にそろえる。 */
const norm = (s: string) => clean(s).normalize('NFKC')

export function emptySbomForm(): SbomForm {
  return {
    appName: '',
    appVersion: '',
    appType: 'application',
    appSupplier: '',
    author: '',
    serial: newUuid(),
    vexSerial: newUuid(),
    timestamp: new Date().toISOString(),
    isDemo: false,
    sbomVersion: 1,
    generationContext: '',
    sourceToolName: '',
    sourceToolVersion: '',
    components: [],
    statements: [],
  }
}

export function newComponent(p: Partial<SbomComponent> = {}): SbomComponent {
  return {
    id: newId(), name: '', version: '', supplier: '', ecosystem: 'generic', type: 'library',
    license: '', licenseUrl: '', hashAlg: '', hashValue: '', cpe: '', direct: false, dependsOn: [], gaps: {},
    ...p,
  }
}

export function newStatement(p: Partial<VexStatement> = {}): VexStatement {
  return { id: newId(), cve: '', componentId: '', state: 'under_investigation', justification: '', detail: '', ...p }
}

// ---- 貼り付けの解析（Excel の TSV、または CSV） ---------------------------

export type Field = 'name' | 'version' | 'supplier' | 'ecosystem' | 'type' | 'license' | 'hashAlg' | 'hash' | 'cpe' | 'direct'
const HEADERS: Record<Field, string[]> = {
  name: ['name', 'component', 'component name', 'コンポーネント', 'コンポーネント名', '部品', '部品名', '名称', '名前', 'ライブラリ'],
  version: ['version', 'ver', 'バージョン'],
  supplier: ['supplier', 'vendor', 'サプライヤー', 'サプライヤ', '供給元', 'ベンダー', 'ベンダ', '提供元'],
  ecosystem: ['ecosystem', 'purl type', 'エコシステム', 'パッケージ種別'],
  type: ['type', 'component type', '種別', 'コンポーネント種別'],
  license: ['license', 'licence', 'licenses', 'spdx', 'ライセンス'],
  hashAlg: ['hash algorithm', 'hash alg', 'hash algo', 'ハッシュアルゴリズム', 'ハッシュ方式'],
  hash: ['hash', 'hash value', 'checksum', 'ハッシュ', 'ハッシュ値'],
  cpe: ['cpe'],
  direct: ['direct', 'direct dependency', '直接依存', '直接'],
}
export const COMPONENT_FIELDS = Object.keys(HEADERS) as Field[]
const DEFAULT_ORDER: Field[] = ['name', 'version', 'supplier', 'ecosystem', 'type', 'license', 'hashAlg', 'hash', 'cpe', 'direct']

function detectHeader(cells: string[]): Field[] | null {
  const map: Field[] = []
  let hits = 0
  for (const c of cells) {
    const key = c.normalize('NFKC').toLowerCase()
    const f = (Object.keys(HEADERS) as Field[]).find((k) => HEADERS[k].includes(key))
    if (f) hits++
    map.push(f ?? ('' as Field))
  }
  return map.includes('name') && map.includes('version') && hits >= 2 ? map : null
}

type Lang = 'ja' | 'en'

const PARSE_TEXT = {
  ja: {
    tooLong: (n: number) => `入力が長すぎるため、先頭の ${n} 文字だけを読み取りました。`,
    tooMany: (n: number) => `行数が多いため、先頭の ${n} 行だけを読み取りました。`,
    noName: (n: number) => `名前が空の行を ${n} 行、読み飛ばしました。`,
    dup: (n: number) => `すべての項目が同じ行を ${n} 行、読み飛ばしました（メタデータが違う同名の部品は、別々の実体として残します）。`,
    badHashAlg: (n: number) => `ハッシュのアルゴリズムとして読み取れない値が ${n} 行あり、ハッシュを空にしました。`,
    badEco: (n: number) => `エコシステムとして読み取れない値が ${n} 行あり、generic にしました。`,
    badType: (n: number) => `種別として読み取れない値が ${n} 行あり、library にしました。`,
    noCve: (n: number) => `CVE 番号が空の行を ${n} 行、読み飛ばしました。`,
    badCve: (n: number) => `CVE 番号の形式が正しくない行が ${n} 行あります（読み込みはしました。確認してください）。`,
    noComp: (n: number) => `部品の一覧に見つからない部品の行を ${n} 行、読み飛ばしました（先に部品を読み込んでください）。`,
    badState: (n: number) => `状態として読み取れない値が ${n} 行あり、「調査中」にしました。`,
    badJust: (n: number) => `理由として読み取れない値が ${n} 行あり、空にしました。`,
    tooManyStmt: (n: number) => `判定が多いため、先頭の ${n} 件だけを読み取りました。`,
  },
  en: {
    tooLong: (n: number) => `The input is too long; only the first ${n} characters were read.`,
    tooMany: (n: number) => `Too many rows; only the first ${n} rows were read.`,
    noName: (n: number) => `Skipped ${n} row(s) with an empty name.`,
    dup: (n: number) => `Skipped ${n} fully identical row(s) (the same component with different metadata is kept as a separate instance).`,
    badHashAlg: (n: number) => `${n} row(s) had a hash algorithm that could not be read; the hash was left empty.`,
    badEco: (n: number) => `${n} row(s) had an ecosystem that could not be read; set to generic.`,
    badType: (n: number) => `${n} row(s) had a type that could not be read; set to library.`,
    noCve: (n: number) => `Skipped ${n} row(s) with an empty CVE ID.`,
    badCve: (n: number) => `${n} row(s) have a malformed CVE ID (imported anyway; please check).`,
    noComp: (n: number) => `Skipped ${n} row(s) whose component is not in the component list (import components first).`,
    badState: (n: number) => `${n} row(s) had a status that could not be read; set to "under investigation".`,
    badJust: (n: number) => `${n} row(s) had a justification that could not be read; left empty.`,
    tooManyStmt: (n: number) => `Too many statements; only the first ${n} were read.`,
  },
} as const

export interface ParseResult {
  components: SbomComponent[]
  warnings: string[]
}

/**
 * Excel などから貼り付けた表を、部品の一覧にする。
 * 列の順は「名前、バージョン、サプライヤー、エコシステム、種別」（後ろの列は省略可）。
 * 1行目が見出し（日本語・英語）なら、見出しの並びに従う。タブ区切りがなければ、カンマ区切りとして読む。
 */
export interface ColumnOptions {
  /** One entry per column: the field it holds, or '' to ignore the column. */
  mapping?: (Field | '')[]
  /** Whether the first row is a header row (skipped). */
  hasHeader?: boolean
  delimiter?: Delimiter
}

export interface TableInspection<F extends string> {
  delimiter: Delimiter
  hasHeader: boolean
  mapping: F[]
  columns: number
  /** The first rows as read (header row included when present). */
  preview: string[][]
  rowCount: number
}

/** What the importer will do with pasted text: delimiter, header row, column order. For the mapping preview. */
export function inspectComponents(raw: string): TableInspection<Field> {
  const text = raw.slice(0, LIMITS.maxChars)
  const { delimiter, rows } = readTable(text)
  const h = rows.length ? detectHeader(rows[0].map(clean)) : null
  const columns = rows.reduce((m, r) => Math.max(m, r.length), 0)
  const mapping = (h ?? DEFAULT_ORDER).slice(0, columns)
  while (mapping.length < columns) mapping.push('' as Field)
  return { delimiter, hasHeader: !!h, mapping, columns, preview: rows.slice(0, 6), rowCount: rows.length - (h ? 1 : 0) }
}

export function parseComponents(raw: string, lang: Lang = 'ja', opts: ColumnOptions = {}): ParseResult {
  const X = PARSE_TEXT[lang]
  const warnings: string[] = []
  let text = raw
  if (text.length > LIMITS.maxChars) {
    text = text.slice(0, LIMITS.maxChars)
    warnings.push(X.tooLong(LIMITS.maxChars))
  }
  const rows = readTable(text, opts.delimiter).rows.map((r) => r.map(clean))

  let order = DEFAULT_ORDER as Field[]
  if (opts.mapping) {
    order = opts.mapping as Field[]
    if (opts.hasHeader) rows.shift()
  } else if (rows.length) {
    const h = detectHeader(rows[0])
    if (h) { order = h; rows.shift() }
  }
  const col = (r: string[], f: Field) => {
    const i = order.indexOf(f)
    return i >= 0 ? (r[i] ?? '') : ''
  }

  const components: SbomComponent[] = []
  const seen = new Set<string>()
  let badEco = 0, badType = 0, dup = 0, noName = 0, badHashAlg = 0
  for (const r of rows) {
    if (components.length >= LIMITS.maxRows) {
      warnings.push(X.tooMany(LIMITS.maxRows))
      break
    }
    const name = col(r, 'name')
    if (!name) { noName++; continue }
    const version = norm(col(r, 'version'))
    // Only fully identical rows count as duplicates: the same component with different metadata
    // (supplier, license, hash...) is a separate instance and is kept (CISA 2026 "Coverage").
    const key = (['name', 'version', 'supplier', 'ecosystem', 'type', 'license', 'hashAlg', 'hash', 'cpe'] as Field[]).map((f) => norm(col(r, f)).toLowerCase()).join('\t')
    if (seen.has(key)) { dup++; continue }
    seen.add(key)
    const eco = norm(col(r, 'ecosystem')).toLowerCase()
    const typ = norm(col(r, 'type')).toLowerCase()
    const ecosystem = (ECOSYSTEMS as readonly string[]).includes(eco) ? (eco as Ecosystem) : 'generic'
    const type = (COMPONENT_TYPES as readonly string[]).includes(typ) ? (typ as ComponentType) : 'library'
    if (eco && ecosystem === 'generic' && eco !== 'generic') badEco++
    if (typ && type === 'library' && typ !== 'library') badType++
    const rawAlg = col(r, 'hashAlg')
    let hashAlg = normalizeHashAlg(rawAlg)
    let hashValue = norm(col(r, 'hash')).replace(/\s+/g, '')
    if (hashValue && !hashAlg && rawAlg) { badHashAlg++; hashValue = '' }
    // A bare hash column with no algorithm is kept as typed; the checks report the missing algorithm.
    const directRaw = norm(col(r, 'direct')).toLowerCase()
    const direct = ['yes', 'y', 'true', '1', 'はい', '○', 'direct', '直接'].includes(directRaw)
    components.push(newComponent({
      name, version, supplier: col(r, 'supplier'), ecosystem, type,
      license: norm(col(r, 'license')), hashAlg, hashValue, cpe: norm(col(r, 'cpe')), direct,
    }))
  }
  if (noName) warnings.push(X.noName(noName))
  if (dup) warnings.push(X.dup(dup))
  if (badHashAlg) warnings.push(X.badHashAlg(badHashAlg))
  if (badEco) warnings.push(X.badEco(badEco))
  if (badType) warnings.push(X.badType(badType))
  return { components, warnings }
}

function tsvCell(s: string): string {
  return /[\t\r\n"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * 部品の一覧を、Excel に貼り付けられる TSV にする（1行目は見出し）。
 * 次回、そのまま貼り戻せる。JSON の読み込みを設けない代わりの、保存の手段。
 */
export function toTsv(components: SbomComponent[], lang: Lang = 'ja'): string {
  const head = lang === 'en'
    ? ['Name', 'Version', 'Supplier', 'Ecosystem', 'Type', 'License', 'Hash Algorithm', 'Hash Value', 'CPE', 'Direct']
    : ['名前', 'バージョン', 'サプライヤー', 'エコシステム', '種別', 'ライセンス', 'ハッシュアルゴリズム', 'ハッシュ値', 'CPE', '直接依存']
  const rows = components.map((c) => [c.name, c.version, c.supplier, c.ecosystem, c.type, c.license, c.hashAlg, c.hashValue, c.cpe, c.direct ? 'yes' : ''])
  return [head, ...rows].map((r) => r.map(tsvCell).join('\t')).join('\n') + '\n'
}

// ---- Dependency relationships pasted from a table ---------------------------

export interface DependencyParseResult {
  applied: number
  warnings: string[]
}

const DEP_TEXT = {
  ja: {
    noComp: (n: number) => `一覧に見つからない部品を含む行を ${n} 行、読み飛ばしました。`,
    self: (n: number) => `自分自身への依存の行を ${n} 行、読み飛ばしました。`,
  },
  en: {
    noComp: (n: number) => `Skipped ${n} row(s) that refer to a component not in the list.`,
    self: (n: number) => `Skipped ${n} row(s) where a component depends on itself.`,
  },
} as const

/**
 * Parent / child pairs from a spreadsheet: columns Component, Version, DependsOn, DependsOnVersion.
 * Matches by name and version (case-insensitive). Mutates `dependsOn` on the given components.
 * Only relationships that are written down are recorded; nothing is inferred.
 */
export function applyDependencies(raw: string, components: SbomComponent[], lang: Lang = 'ja'): DependencyParseResult {
  const X = DEP_TEXT[lang]
  const text = raw.slice(0, LIMITS.maxChars)
  const rows = readTable(text).rows.map((r) => r.map(clean))
  const find = (name: string, version: string) => {
    const n = name.normalize('NFKC').toLowerCase(); const v = norm(version).toLowerCase()
    const cands = components.filter((c) => c.name.normalize('NFKC').toLowerCase() === n)
    return cands.find((c) => c.version.normalize('NFKC').toLowerCase() === v) ?? (!v && cands.length === 1 ? cands[0] : undefined)
  }
  let applied = 0, noComp = 0, self = 0
  rows.slice(0, LIMITS.maxRows).forEach((r, i) => {
    if (i === 0 && /^(component|name|parent|部品|名前|名称)/i.test(r[0] ?? '') && /^(version|ver|バージョン)/i.test(r[1] ?? '')) return
    const parent = find(r[0] ?? '', r[1] ?? '')
    const child = find(r[2] ?? '', r[3] ?? '')
    if (!parent || !child) { noComp++; return }
    if (parent.id === child.id) { self++; return }
    if (!parent.dependsOn.includes(child.id)) { parent.dependsOn.push(child.id); applied++ }
  })
  const warnings: string[] = []
  if (noComp) warnings.push(X.noComp(noComp))
  if (self) warnings.push(X.self(self))
  return { applied, warnings }
}

// ---- PURL（Package URL） -----------------------------------------------

const enc = (s: string) => encodeURIComponent(s).replace(/%3A/gi, ':')

/**
 * 部品から PURL を作る。作れないときは null（例：maven で groupId:artifactId の形でない）。
 * 規則：npm のスコープ（@scope/name）と maven の groupId、golang のパスは、名前空間として分ける。
 * npm・pypi・golang は、小文字にそろえる。pypi は _ を - にする。
 */
export function buildPurl(c: Pick<SbomComponent, 'name' | 'version' | 'ecosystem'>): string | null {
  const name = c.name.trim()
  if (!name) return null
  let ns = ''
  let n = name
  switch (c.ecosystem) {
    case 'npm': {
      const s = name.toLowerCase()
      const i = s.indexOf('/')
      if (s.startsWith('@') && i > 0) { ns = s.slice(0, i); n = s.slice(i + 1) } else n = s
      break
    }
    case 'pypi':
      n = name.toLowerCase().replace(/_/g, '-')
      break
    case 'maven': {
      const i = name.indexOf(':')
      if (i <= 0 || i === name.length - 1) return null
      ns = name.slice(0, i)
      n = name.slice(i + 1)
      break
    }
    case 'golang': {
      const s = name.toLowerCase()
      const i = s.lastIndexOf('/')
      if (i > 0) { ns = s.slice(0, i); n = s.slice(i + 1) } else n = s
      break
    }
    default:
      break
  }
  const path = [ns ? ns.split('/').map(enc).join('/') : '', enc(n)].filter(Boolean).join('/')
  const v = c.version.trim()
  return `pkg:${c.ecosystem}/${path}${v ? '@' + enc(v) : ''}`
}

// ---- CycloneDX ---------------------------------------------------------

export const CDX_SPEC_VERSION = '1.6'
export const CVE_RE = /^CVE-\d{4}-\d{4,}$/i

const STATE_CDX: Record<VexState, string> = {
  not_affected: 'not_affected',
  affected: 'exploitable',
  under_investigation: 'in_triage',
  fixed: 'resolved',
}

function bomRefs(form: SbomForm): Map<string, string> {
  const m = new Map<string, string>()
  form.components.filter((c) => c.name.trim()).forEach((c, i) => m.set(c.id, `comp-${i + 1}`))
  return m
}

function metadata(form: SbomForm) {
  const supplier = form.appSupplier.trim()
  const tools: Array<{ type: string; name: string; version?: string }> = [
    { type: 'application', name: 'Secriptorium', version: pkg.version || undefined },
  ]
  if (form.sourceToolName.trim()) {
    tools.push({ type: 'application', name: form.sourceToolName.trim(), version: form.sourceToolVersion.trim() || undefined })
  }
  return {
    timestamp: form.timestamp,
    lifecycles: form.generationContext ? [{ phase: CDX_PHASE[form.generationContext] }] : undefined,
    tools: { components: tools },
    authors: form.author.trim() ? [{ name: form.author.trim() }] : undefined,
    component: {
      'bom-ref': 'root',
      type: form.appType,
      name: form.appName.trim() || 'unnamed',
      version: form.appVersion.trim() || undefined,
      supplier: supplier ? { name: supplier } : undefined,
    },
    properties: form.isDemo ? [{ name: 'secriptorium:note', value: 'SAMPLE DATA - fictional product' }] : undefined,
  }
}

/** Which fields of a component are empty (so a gap mark may apply). */
export function emptyFields(c: SbomComponent): GapField[] {
  const out: GapField[] = []
  if (!c.version.trim()) out.push('version')
  if (!c.supplier.trim()) out.push('producer')
  if (!c.cpe.trim() && buildPurl(c) === null) out.push('identifier')
  if (!(c.hashAlg && c.hashValue.trim())) out.push('hash')
  if (!c.license.trim() && !c.licenseUrl.trim()) out.push('license')
  return out
}

function licenseEntries(c: SbomComponent) {
  const r = resolveLicense(c.license)
  const url = c.licenseUrl.trim() || undefined
  if (r.kind === 'id') return [{ license: { id: r.value, url } }]
  if (r.kind === 'expression') return [{ expression: r.value }]
  if (r.kind === 'unverified') return [{ license: { name: r.value, url } }]
  if (url) return [{ license: { name: url, url } }]
  return undefined
}

function gapProperties(c: SbomComponent) {
  const empty = new Set(emptyFields(c))
  const props: Array<{ name: string; value: string }> = []
  for (const kind of ['unknown', 'withheld'] as GapKind[]) {
    const fields = GAP_FIELDS.filter((f) => c.gaps[f] === kind && empty.has(f))
    if (fields.length) props.push({ name: `secriptorium:${kind}`, value: fields.join(',') })
  }
  return props.length ? props : undefined
}

/** CycloneDX の SBOM（部品表）を作る。JSON.stringify で、undefined の項目は省かれる。 */
export function buildSbom(form: SbomForm) {
  const refs = bomRefs(form)
  const comps = form.components.filter((c) => c.name.trim())
  const ref = (id: string) => refs.get(id)
  const direct = comps.filter((c) => c.direct).map((c) => ref(c.id))
  const deps = comps
    .map((c) => ({ ref: ref(c.id), dependsOn: c.dependsOn.filter((id) => refs.has(id)).map((id) => ref(id)) }))
    .filter((d) => d.dependsOn.length > 0)
  // A component without an entry means "relationships not stated". The tool never writes an empty
  // dependsOn list, because that would claim "has no dependencies".
  const dependencies = [...(direct.length ? [{ ref: 'root', dependsOn: direct }] : []), ...deps]
  return {
    bomFormat: 'CycloneDX',
    specVersion: CDX_SPEC_VERSION,
    serialNumber: `urn:uuid:${form.serial}`,
    version: Math.max(1, Math.floor(form.sbomVersion) || 1),
    metadata: metadata(form),
    components: comps.map((c) => ({
      'bom-ref': ref(c.id),
      type: c.type,
      name: c.name.trim(),
      version: c.version.trim() || undefined,
      supplier: c.supplier.trim() ? { name: c.supplier.trim() } : undefined,
      purl: buildPurl(c) ?? undefined,
      cpe: c.cpe.trim() || undefined,
      hashes: c.hashAlg && c.hashValue.trim() ? [{ alg: c.hashAlg, content: c.hashValue.trim().toLowerCase() }] : undefined,
      licenses: licenseEntries(c),
      properties: gapProperties(c),
    })),
    dependencies: dependencies.length ? dependencies : undefined,
  }
}

/** 有効な判定だけを取り出す（CVE 番号の形式が正しく、部品が存在するもの）。 */
export function validStatements(form: SbomForm): VexStatement[] {
  const refs = bomRefs(form)
  return form.statements.filter((s) => CVE_RE.test(s.cve.trim()) && refs.has(s.componentId))
}

/**
 * CycloneDX の VEX を作る。SBOM とは別の文書で、bom-link（urn:cdx:<SBOMのシリアル>/<版>#<bom-ref>）で
 * SBOM の部品を指す。VEX は SBOM より頻繁に更新されるため、別の文書にしている。
 */
export function buildVex(form: SbomForm) {
  const refs = bomRefs(form)
  const link = (compId: string) => `urn:cdx:${form.serial}/1#${refs.get(compId)}`
  return {
    bomFormat: 'CycloneDX',
    specVersion: CDX_SPEC_VERSION,
    serialNumber: `urn:uuid:${form.vexSerial}`,
    version: 1,
    metadata: metadata(form),
    vulnerabilities: validStatements(form).map((s) => {
      const id = s.cve.trim().toUpperCase()
      return {
        id,
        source: { name: 'NVD', url: `https://nvd.nist.gov/vuln/detail/${id}` },
        analysis: {
          state: STATE_CDX[s.state],
          justification: s.state === 'not_affected' && s.justification ? s.justification : undefined,
          detail: s.detail.trim() || undefined,
        },
        affects: [{ ref: link(s.componentId) }],
      }
    }),
  }
}

// ---- 入力チェック -------------------------------------------------------

export interface Check {
  scope: 'sbom' | 'vex' // どちらの出力に関係するか
  level: 'must' | 'rec'
  ok: boolean
  label: string
}

const CHECK_TEXT = {
  ja: {
    appName: '製品名', appVersion: '製品のバージョン', author: '作成者', hasComp: '部品が1つ以上ある',
    noVer: (n: number) => `バージョンが空の部品：${n} 件`, allVer: '全部品にバージョンがある',
    noSup: (n: number) => `サプライヤーが空の部品：${n} 件`, allSup: '全部品にサプライヤーがある',
    generic: (n: number) => `エコシステムが generic の部品：${n} 件（パッケージ管理の部品は、指定すると識別しやすい）`, allEco: '全部品のエコシステムを指定済み',
    noPurl: (n: number) => `識別子（PURL）を作れない部品：${n} 件（maven は「groupId:artifactId」の形で入力）`, allPurl: '全部品の識別子（PURL）を作れる',
    badCve: (n: number) => `CVE 番号の形式が正しくない判定：${n} 件`, okCve: '判定の CVE 番号の形式が正しい',
    noComp: (n: number) => `対象の部品が選ばれていない判定：${n} 件`, okComp: '判定の対象部品が選ばれている',
    noReason: (n: number) => `「影響なし」なのに理由がない判定：${n} 件`, okReason: '「影響なし」の判定に、すべて理由がある',
    hasStmt: '判定が1件以上ある', noStmt: '判定が1件もない（VEX に載せる脆弱性がない）',
  },
  en: {
    appName: 'Product name', appVersion: 'Product version', author: 'Author', hasComp: 'At least one component',
    noVer: (n: number) => `Components without a version: ${n}`, allVer: 'All components have a version',
    noSup: (n: number) => `Components without a supplier: ${n}`, allSup: 'All components have a supplier',
    generic: (n: number) => `Components with the generic ecosystem: ${n} (set the ecosystem for package-manager components to identify them more easily)`, allEco: 'All components have an ecosystem',
    noPurl: (n: number) => `Components for which a PURL cannot be built: ${n} (enter Maven components as "groupId:artifactId")`, allPurl: 'A PURL can be built for all components',
    badCve: (n: number) => `VEX statements with a malformed CVE ID: ${n}`, okCve: 'All VEX statement CVE IDs are well formed',
    noComp: (n: number) => `VEX statements without a target component: ${n}`, okComp: 'All VEX statements have a target component',
    noReason: (n: number) => `"Not affected" statements without a justification: ${n}`, okReason: 'All "not affected" statements have a justification',
    hasStmt: 'At least one VEX statement', noStmt: 'No VEX statements (nothing to list in the VEX)',
  },
} as const

/** 画面に出すチェックの一覧。SBOM の最低限の要素（名前・バージョン・供給者・識別子・依存関係・作成者・時刻）を意識している。 */
export function sbomChecks(form: SbomForm, lang: 'ja' | 'en' = 'ja'): Check[] {
  const X = CHECK_TEXT[lang]
  const comps = form.components.filter((c) => c.name.trim())
  const count = (f: (c: SbomComponent) => boolean) => comps.filter(f).length
  const noVer = count((c) => !c.version.trim())
  const noSup = count((c) => !c.supplier.trim())
  const generic = count((c) => c.ecosystem === 'generic')
  const noPurl = count((c) => buildPurl(c) === null)
  const st = form.statements
  const badCve = st.filter((s) => !CVE_RE.test(s.cve.trim())).length
  const noComp = st.filter((s) => !bomRefs(form).has(s.componentId)).length
  const noReason = st.filter((s) => s.state === 'not_affected' && !s.justification).length
  const row = (scope: Check['scope'], level: Check['level'], ok: boolean, label: string): Check => ({ scope, level, ok, label })
  return [
    row('sbom', 'must', !!form.appName.trim(), X.appName),
    row('sbom', 'must', !!form.appVersion.trim(), X.appVersion),
    row('sbom', 'must', !!form.author.trim(), X.author),
    row('sbom', 'must', comps.length > 0, X.hasComp),
    row('sbom', 'must', noVer === 0, noVer ? X.noVer(noVer) : X.allVer),
    row('sbom', 'rec', noSup === 0, noSup ? X.noSup(noSup) : X.allSup),
    row('sbom', 'rec', generic === 0, generic ? X.generic(generic) : X.allEco),
    row('sbom', 'must', noPurl === 0, noPurl ? X.noPurl(noPurl) : X.allPurl),
    row('vex', 'must', badCve === 0, badCve ? X.badCve(badCve) : X.okCve),
    row('vex', 'must', noComp === 0, noComp ? X.noComp(noComp) : X.okComp),
    row('vex', 'must', noReason === 0, noReason ? X.noReason(noReason) : X.okReason),
    row('vex', 'rec', st.length > 0, st.length ? X.hasStmt : X.noStmt),
  ]
}

// ---- デモデータ ---------------------------------------------------------

/**
 * 1クリックのデモ用データ。架空のIoT機器の例。
 * 注意：CVE 番号と影響の記述は例示用。実在の脆弱性の内容は、NVD などで確認してから使うこと。
 */
export function demoSbomForm(lang: Lang = 'ja'): SbomForm {
  const f = emptySbomForm()
  const en = lang === 'en'
  // The demo marks every hash as "withheld" instead of inventing values.
  const comp = (name: string, version: string, supplier: string, license: string, type: ComponentType = 'library') =>
    newComponent({ name, version, supplier, type, ecosystem: 'generic', license, direct: true, gaps: { hash: 'withheld' } })
  const kernel = comp('linux-kernel', '5.10.100', 'kernel.org', 'GPL-2.0-only', 'operating-system')
  const busybox = comp('busybox', '1.35.0', 'busybox.net', 'GPL-2.0-only')
  const zlib = comp('zlib', '1.2.11', 'zlib.net', 'Zlib')
  const openssl = comp('openssl', '1.1.1n', 'OpenSSL Project', 'OpenSSL')
  const curl = comp('curl', '7.79.1', 'curl project', 'curl')
  curl.dependsOn = [openssl.id, zlib.id]
  return {
    ...f,
    appName: 'SAMPLE-IoT-Gateway',
    appVersion: '2.4.1',
    appType: 'firmware',
    appSupplier: en ? 'Example Devices Inc. (fictional)' : 'Example Devices Inc.（架空）',
    author: en ? 'Example Devices Inc. PSIRT (fictional)' : 'Example Devices Inc. PSIRT（架空）',
    isDemo: true,
    generationContext: 'after_build',
    components: [kernel, busybox, zlib, openssl, curl],
    statements: [
      newStatement({
        cve: 'CVE-2018-25032', componentId: zlib.id, state: 'not_affected', justification: 'code_not_reachable',
        detail: en ? 'This product only uses zlib decompression (inflate) and never calls the compression (deflate) functions.' : '本製品は zlib の展開（inflate）のみを使用しており、圧縮（deflate）の機能は呼び出していません。',
      }),
      newStatement({
        cve: 'CVE-2022-2068', componentId: openssl.id, state: 'not_affected', justification: 'code_not_present',
        detail: en ? 'The affected script (c_rehash) is not included in the product firmware.' : '問題のあるスクリプト（c_rehash）を、製品のファームウェアに含めていません。',
      }),
      newStatement({
        cve: 'CVE-2023-38545', componentId: curl.id, state: 'affected', justification: '',
        detail: en ? 'Affected. Firmware with the fixed version (8.4.0 or later) is planned for the next update.' : '該当します。修正版（8.4.0 以降）を含むファームウェアを、次回のアップデートで提供する予定です。',
      }),
    ],
  }
}

// ---- エイリアス（後方互換性および画面連携用） ---------------------------

export const defaultForm = emptySbomForm
export const loadDemoForm = (lang: Lang = 'ja') => demoSbomForm(lang)

export function parseTsvComponents(raw: string, lang: Lang = 'ja'): SbomComponent[] {
  return parseComponents(raw, lang).components
}

// ---- VEX 判定の貼り付け（Excel の脆弱性管理表から） ---------------------

type StmtField = 'cve' | 'component' | 'version' | 'state' | 'justification' | 'detail'
const STMT_HEADERS: Record<StmtField, string[]> = {
  cve: ['cve', 'cve id', 'cve-id', 'cve番号', 'cve 番号', '脆弱性', '管理番号'],
  component: ['component', 'component name', 'name', 'product', '部品', '部品名', '名前', '名称', '製品', 'コンポーネント', 'コンポーネント名'],
  version: ['version', 'ver', 'バージョン'],
  state: ['state', 'status', 'impact', 'vex status', '状態', '判定', '影響', '対応状況', 'ステータス'],
  justification: ['justification', 'reason', '理由', '根拠'],
  detail: ['detail', 'details', 'comment', 'comments', 'note', 'notes', '詳細', 'コメント', '備考', 'メモ'],
}
const STMT_DEFAULT_ORDER: StmtField[] = ['cve', 'component', 'version', 'state', 'justification', 'detail']

const STATE_WORDS: Record<string, VexState> = {
  not_affected: 'not_affected', 'not affected': 'not_affected', 'not-affected': 'not_affected', known_not_affected: 'not_affected', '影響なし': 'not_affected', '影響無し': 'not_affected', '該当なし': 'not_affected',
  affected: 'affected', exploitable: 'affected', known_affected: 'affected', '影響あり': 'affected', '影響有り': 'affected', '該当': 'affected',
  under_investigation: 'under_investigation', 'under investigation': 'under_investigation', in_triage: 'under_investigation', investigating: 'under_investigation', '調査中': 'under_investigation', '確認中': 'under_investigation',
  fixed: 'fixed', resolved: 'fixed', '修正済み': 'fixed', '修正済': 'fixed', '対応済み': 'fixed', '対応済': 'fixed',
}

export interface StatementParseResult {
  statements: VexStatement[]
  warnings: string[]
}

/**
 * Excel の脆弱性管理表（CVE・部品名・バージョン・状態・理由・詳細）を、VEX の判定にする。
 * 部品は、すでに読み込んである部品の一覧から、名前とバージョン（大文字小文字を区別しない）で探す。見つからない行は読み飛ばし、警告にする。
 * 状態・理由が読み取れない値は、勝手に補わず、状態は「調査中」、理由は空にする。
 */
export function parseStatements(raw: string, components: SbomComponent[], lang: Lang = 'ja'): StatementParseResult {
  const X = PARSE_TEXT[lang]
  const warnings: string[] = []
  let text = raw
  if (text.length > LIMITS.maxChars) { text = text.slice(0, LIMITS.maxChars); warnings.push(X.tooLong(LIMITS.maxChars)) }
  const rows = readTable(text).rows.map((r) => r.map(clean))

  let order: StmtField[] = STMT_DEFAULT_ORDER
  if (rows.length) {
    const map: StmtField[] = []
    let hits = 0
    for (const c of rows[0]) {
      const key = c.normalize('NFKC').toLowerCase()
      const f = (Object.keys(STMT_HEADERS) as StmtField[]).find((k) => STMT_HEADERS[k].includes(key))
      if (f) hits++
      map.push(f ?? ('' as StmtField))
    }
    if (map.includes('cve') && map.includes('component') && hits >= 2) { order = map; rows.shift() }
  }
  const col = (r: string[], f: StmtField) => { const i = order.indexOf(f); return i >= 0 ? (r[i] ?? '') : '' }
  const findComp = (name: string, version: string) => {
    const n = name.normalize('NFKC').toLowerCase(); const v = norm(version).toLowerCase()
    const cands = components.filter((c) => c.name.normalize('NFKC').toLowerCase() === n)
    return cands.find((c) => c.version.normalize('NFKC').toLowerCase() === v) ?? (!v && cands.length === 1 ? cands[0] : undefined)
  }

  const statements: VexStatement[] = []
  let noCve = 0, badCve = 0, noComp = 0, badState = 0, badJust = 0
  for (const r of rows) {
    if (statements.length >= LIMITS.maxStatements) { warnings.push(X.tooManyStmt(LIMITS.maxStatements)); break }
    const cve = norm(col(r, 'cve')).toUpperCase()
    if (!cve) { noCve++; continue }
    const comp = findComp(col(r, 'component'), col(r, 'version'))
    if (!comp) { noComp++; continue }
    if (!CVE_RE.test(cve)) badCve++
    const rawState = norm(col(r, 'state')).toLowerCase()
    let state: VexState = STATE_WORDS[rawState] ?? 'under_investigation'
    if (rawState && !(rawState in STATE_WORDS)) badState++
    if (!rawState) state = 'under_investigation'
    const rawJust = norm(col(r, 'justification')).toLowerCase()
    let justification: Justification | '' = ''
    if (rawJust) {
      if ((JUSTIFICATIONS as readonly string[]).includes(rawJust)) justification = rawJust as Justification
      else badJust++
    }
    if (state !== 'not_affected') justification = ''
    statements.push(newStatement({ cve, componentId: comp.id, state, justification, detail: clean(col(r, 'detail')) }))
  }
  if (noCve) warnings.push(X.noCve(noCve))
  if (badCve) warnings.push(X.badCve(badCve))
  if (noComp) warnings.push(X.noComp(noComp))
  if (badState) warnings.push(X.badState(badState))
  if (badJust) warnings.push(X.badJust(badJust))
  return { statements, warnings }
}

export function parseTsvStatements(raw: string, components: SbomComponent[] = [], lang: Lang = 'ja'): VexStatement[] {
  return parseStatements(raw, components, lang).statements
}

/** Excel に貼り付けて使える、見出しと例つきのひな形（TSV）。 */
export function componentsTemplateTsv(lang: Lang = 'ja'): string {
  return toTsv(
    [newComponent({ name: 'openssl', version: '3.0.13', supplier: 'OpenSSL Project', ecosystem: 'generic', type: 'library' }), newComponent({ name: 'express', version: '4.18.2', supplier: 'OpenJS Foundation', ecosystem: 'npm', type: 'framework' })],
    lang,
  )
}

export function dependenciesTemplateTsv(lang: Lang = 'ja'): string {
  const head = lang === 'en' ? ['Component', 'Version', 'Depends On', 'Depends On Version'] : ['部品名', 'バージョン', '依存先の部品名', '依存先のバージョン']
  return [head, ['express', '4.18.2', 'openssl', '3.0.13']].map((r) => r.join('\t')).join('\n') + '\n'
}

export function statementsTemplateTsv(lang: Lang = 'ja'): string {
  const head = lang === 'en' ? ['CVE', 'Component', 'Version', 'Status', 'Justification', 'Detail'] : ['CVE', '部品名', 'バージョン', '状態', '理由', '詳細']
  const rows = [
    ['CVE-2024-0001', 'openssl', '3.0.13', 'not_affected', 'code_not_reachable', ''],
    ['CVE-2024-0002', 'express', '4.18.2', 'under_investigation', '', ''],
  ]
  return [head, ...rows].map((r) => r.join('\t')).join('\n') + '\n'
}

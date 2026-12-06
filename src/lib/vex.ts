import { cveList, cveOk } from './advisory'
import { I18N_JA } from './i18n-ja'
import { readTable, type Delimiter } from './table'

export type VexStatus = 'known_not_affected' | 'known_affected' | 'fixed' | 'under_investigation'
export type VexProductStatus = VexStatus

export type VexJustification =
  | 'vulnerable_code_not_present'
  | 'vulnerable_code_not_in_execute_path'
  | 'vulnerable_code_cannot_be_controlled_by_adversary'
  | 'inline_mitigations_already_exist'
  | ''

export type VexActionCategory = 'vendor_fix' | 'workaround' | 'mitigation' | 'none_available' | 'impact'

export interface VexProduct {
  id?: string
  name: string
  version: string
  status: VexStatus
  justification: VexJustification
  actionCategory?: VexActionCategory // 明示的分類
  detail?: string
  impactDetail?: string
}

export interface VexForm {
  cve: string
  advisoryId?: string
  documentId?: string
  publisherName: string
  publisherNamespace: string
  published: string
  summary: string
  products: VexProduct[]
  refs: string
  contact: string
  tlp?: string // distribution.tlp.label (default CLEAR)
}

export function emptyVexForm(): VexForm {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return {
    cve: '',
    advisoryId: '',
    documentId: '',
    publisherName: '',
    publisherNamespace: '',
    published: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    summary: '',
    products: [
      { id: '1', name: '', version: '', status: 'under_investigation', justification: '', actionCategory: 'impact', detail: '' }
    ],
    refs: '',
    contact: '',
    tlp: 'CLEAR',
  }
}

export const defaultVexForm = emptyVexForm

const T = (s: unknown) => (typeof s === 'string' ? s.trim() : String(s || '').trim())
const lines = (s: string) => T(s).split('\n').map(T).filter(Boolean)

const VEX_TEXT = {
  ja: {
    cve: '対象CVE番号（CVE-YYYY-NNNN 形式）', trackingId: '管理番号（tracking.id）', pubName: '発行者名',
    pubUrl: '発行者のURL（https:// で始まる）', published: '公開日', product: '対象製品とバージョン', summary: '概要',
    noJust: (n: number) => `「影響なし」なのに理由（justification）がない製品：${n} 件`,
    noRows: '有効な製品データが検出できませんでした。列の割り当てを確認し、タブ・セミコロン・カンマのいずれかで区切られているか確認してください。',
    badStatus: (n: number) => `状態として読み取れない値が ${n} 行あり、「調査中」にしました。`,
    noJustRows: (n: number) => `「影響なし」で理由が読み取れない行が ${n} 行あります（理由は補っていません。確認してください）。`,
  },
  en: {
    cve: 'Target CVE ID (format: CVE-YYYY-NNNN)', trackingId: 'Advisory ID (tracking.id)', pubName: 'Publisher name',
    pubUrl: 'Publisher URL (must start with https://)', published: 'Publication date', product: 'Target product and version', summary: 'Summary',
    noJust: (n: number) => `Products marked "not affected" without a justification: ${n}`,
    noRows: 'No valid product rows were found. Check the column mapping and that the data is separated by tabs, semicolons or commas.',
    badStatus: (n: number) => `${n} row(s) had a status that could not be read; set to "under investigation".`,
    noJustRows: (n: number) => `${n} "not affected" row(s) have no readable justification (none was filled in; please check).`,
  },
} as const

export function vexWarnings(f: VexForm, lang: 'ja' | 'en' = 'ja'): string[] {
  const X = VEX_TEXT[lang]
  const w: string[] = []
  const cves = cveList(f.cve)

  if (cves.length === 0 || !cves.every(cveOk)) w.push(X.cve)
  const docId = f.advisoryId || f.documentId || ''
  if (!T(docId)) w.push(X.trackingId)
  if (!T(f.publisherName)) w.push(X.pubName)
  if (!/^https?:\/\//.test(T(f.publisherNamespace))) w.push(X.pubUrl)
  if (!T(f.published)) w.push(X.published)
  if (!f.products.some((p) => T(p.name) && T(p.version))) w.push(X.product)
  const noJust = f.products.filter((p) => (T(p.name) || T(p.version)) && p.status === 'known_not_affected' && !p.justification).length
  if (noJust) w.push(X.noJust(noJust))

  return w
}

export type VexField = 'name' | 'version' | 'status' | 'justification' | 'detail'
export const VEX_FIELDS: VexField[] = ['name', 'version', 'status', 'justification', 'detail']
const VEX_HEADERS: Record<VexField, string[]> = {
  name: ['product', 'product name', 'name', 'component', '製品', '製品名', 'プロダクト', '名称', '名前'],
  version: ['version', 'ver', 'バージョン'],
  status: ['status', 'state', 'ステータス', '状態', '影響'],
  justification: ['justification', 'reason', 'rationale', '理由', '影響なし理由', '根拠'],
  detail: ['detail', 'details', 'note', 'notes', 'comment', '詳細', '補足', '補足メモ', 'メモ', '備考'],
}

function detectVexHeader(cells: string[]): VexField[] | null {
  const map: VexField[] = []
  let hits = 0
  for (const c of cells) {
    const key = c.normalize('NFKC').toLowerCase().trim()
    const f = VEX_FIELDS.find((k) => VEX_HEADERS[k].includes(key))
    if (f) hits++
    map.push((f ?? '') as VexField)
  }
  return map.includes('name') && hits >= 2 ? map : null
}

export interface VexColumnOptions {
  mapping?: VexField[]
  hasHeader?: boolean
  delimiter?: Delimiter
}

/** What the importer will do with pasted text (delimiter, header row, column order), for the mapping preview. */
export function inspectVexProducts(text: string) {
  const { delimiter, rows } = readTable(text)
  const h = rows.length ? detectVexHeader(rows[0]) : null
  const columns = rows.reduce((m, r) => Math.max(m, r.length), 0)
  const mapping: VexField[] = [...(h ?? VEX_FIELDS)].slice(0, columns)
  while (mapping.length < columns) mapping.push('' as VexField)
  return { delimiter, hasHeader: !!h, mapping, columns, preview: rows.slice(0, 6), rowCount: rows.length - (h ? 1 : 0) }
}

/** Parse a table pasted from Excel (tab, semicolon or comma separated; quotes and a BOM are handled). */
export function parseVexProducts(text: string, lang: 'ja' | 'en' = 'ja', opts: VexColumnOptions = {}): { products: VexProduct[]; warnings: string[] } {
  const X = VEX_TEXT[lang]
  const rows = readTable(text, opts.delimiter).rows
  const products: VexProduct[] = []
  const warnings: string[] = []
  let badStatus = 0
  let noJustRows = 0

  let order: VexField[] = VEX_FIELDS
  if (opts.mapping) {
    order = opts.mapping
    if (opts.hasHeader) rows.shift()
  } else if (rows.length) {
    const h = detectVexHeader(rows[0])
    if (h) { order = h; rows.shift() }
    else if (/^(製品|プロダクト|Product|Name|名称)\b/i.test(rows[0][0])) rows.shift()
  }
  const col = (r: string[], f: VexField) => {
    const i = order.indexOf(f)
    return i >= 0 ? (r[i] ?? '') : ''
  }

  for (const cols of rows) {
    const name = col(cols, 'name')
    if (!name) continue
    const version = col(cols, 'version')
    const rawStatus = col(cols, 'status')
    const rawJust = col(cols, 'justification')
    const rawDetail = col(cols, 'detail')

    // Order matters: "not affected" must be tested before "affected". Unreadable values are never guessed.
    let status: VexStatus = 'under_investigation'
    const sLower = rawStatus.normalize('NFKC').toLowerCase()
    if (/not[\s_-]*affected|unaffected|影響なし|影響無し|対象外|該当なし/.test(sLower)) status = 'known_not_affected'
    else if (/investigat|調査|確認中/.test(sLower)) status = 'under_investigation'
    else if (/fixed|resolved|修正|対応済/.test(sLower)) status = 'fixed'
    else if (/affected|影響あり|影響有り|対象|該当/.test(sLower)) status = 'known_affected'
    else if (rawStatus) badStatus++

    let justification: VexJustification = ''
    const jLower = rawJust.toLowerCase()
    if (jLower.includes('not_in_execute_path') || jLower.includes('実行パス') || jLower.includes('経路')) {
      justification = 'vulnerable_code_not_in_execute_path'
    } else if (jLower.includes('cannot_be_controlled') || jLower.includes('制御不能')) {
      justification = 'vulnerable_code_cannot_be_controlled_by_adversary'
    } else if (jLower.includes('mitigations') || jLower.includes('緩和策')) {
      justification = 'inline_mitigations_already_exist'
    } else if (jLower.includes('not_present') || jLower.includes('未搭載') || jLower.includes('存在しない')) {
      justification = 'vulnerable_code_not_present'
    }

    if (status === 'known_not_affected' && !justification) noJustRows++
    if (status !== 'known_not_affected') justification = ''

    // Default classification: only "fixed" is treated as a vendor fix; the rest stays a plain impact note.
    const actionCategory: VexActionCategory = status === 'fixed' ? 'vendor_fix' : 'impact'

    products.push({
      name,
      version,
      status,
      justification,
      actionCategory,
      detail: rawDetail ? rawDetail : (rawJust && !justification ? rawJust : '')
    })
  }

  if (products.length === 0 && rows.length > 0) {
    warnings.push(X.noRows)
  }
  if (badStatus) warnings.push(X.badStatus(badStatus))
  if (noJustRows) warnings.push(X.noJustRows(noJustRows))

  return { products, warnings }
}

export function parseTsvVexProducts(text: string, lang: 'ja' | 'en' = 'ja'): VexProduct[] {
  return parseVexProducts(text, lang).products
}

export function toVexTsv(products: VexProduct[]): string {
  const statusJA = I18N_JA?.vex?.status || {}
  const justJA = I18N_JA?.vex?.justification || {}

  const header = '製品名\tバージョン\tステータス\t影響なし理由\t補足メモ'
  const rows = products
    .filter((p) => T(p.name) || T(p.version))
    .map((p) => [
      p.name,
      p.version,
      statusJA[p.status] || p.status,
      p.status === 'known_not_affected' ? (justJA[p.justification] || p.justification) : '',
      p.detail
    ].join('\t'))

  return [header, ...rows].join('\n')
}

/** CSAF 2.1 VEX (csaf_vex) JSON の生成 */
export function buildCsafVex(f: VexForm, lang: 'ja' | 'en' = 'ja') {
  const X = VEX_TEXT[lang]
  const validProducts = f.products.filter((p) => T(p.name) || T(p.version))
  const date = T(f.published) ? `${T(f.published)}T00:00:00Z` : ''
  const vendor = T(f.publisherName) || 'Vendor'

  const prodWithIds = validProducts.map((p, i) => ({
    ...p,
    id: p.id || `CSAFPID-${String(i + 1).padStart(4, '0')}`,
    detail: p.detail || p.impactDetail || ''
  }))

  const statusGroup: Record<VexStatus, string[]> = {
    known_not_affected: [],
    known_affected: [],
    fixed: [],
    under_investigation: []
  }

  prodWithIds.forEach((p) => {
    statusGroup[p.status].push(p.id)
  })

  const flags: any[] = []
  const notAffectedProds = prodWithIds.filter((p) => p.status === 'known_not_affected' && p.justification)
  const justGroup: Record<string, string[]> = {}
  notAffectedProds.forEach((p) => {
    if (!justGroup[p.justification]) justGroup[p.justification] = []
    justGroup[p.justification].push(p.id)
  })
  Object.entries(justGroup).forEach(([just, ids]) => {
    flags.push({ label: just, product_ids: ids })
  })

  const remediations: any[] = []
  const threats: any[] = []

  // 明示的な actionCategory を元に CSAF 構造へ割り当て
  prodWithIds.forEach((p) => {
    if (!T(p.detail)) return

    const detailText = `${T(p.name)} ${T(p.version)}: ${T(p.detail)}`
    let cat: string = p.actionCategory || (p.status === 'fixed' ? 'vendor_fix' : 'impact')
    // CSAF 2.1: vendor_fix must not be used for products that are fixed or not affected; optional_patch is the category for them
    if (cat === 'vendor_fix' && (p.status === 'fixed' || p.status === 'known_not_affected')) cat = 'optional_patch'

    if (['vendor_fix', 'optional_patch', 'workaround', 'mitigation', 'none_available'].includes(cat)) {
      remediations.push({
        category: cat,
        details: detailText,
        product_ids: [p.id]
      })
    } else {
      threats.push({
        category: 'impact',
        details: detailText,
        product_ids: [p.id]
      })
    }
  })

  const refs = lines(f.refs)
    .filter((l) => /^https?:\/\//.test(l))
    .map((url) => ({ url, summary: url, category: 'external' }))

  const cves = [...new Set(cveList(f.cve).filter(cveOk).map((c) => c.toUpperCase()))]

  // 1. 製品名 (p.name) ごとにグループ化する
  const productGroupMap = new Map<string, typeof prodWithIds>()
  prodWithIds.forEach((p) => {
    const pName = T(p.name) || 'Unknown Product'
    if (!productGroupMap.has(pName)) {
      productGroupMap.set(pName, [])
    }
    productGroupMap.get(pName)!.push(p)
  })

  // 2. グループ化した製品名の下に各バージョンブランチを並べる
  const productBranches = Array.from(productGroupMap.entries()).map(([pName, items]) => ({
    category: 'product_name',
    name: pName,
    branches: items.map((item) => ({
      category: 'product_version',
      name: T(item.version) || 'unknown',
      product: {
        name: `${T(item.name)} ${T(item.version)}`.trim(),
        product_id: item.id
      }
    }))
  }))

  const tlp = ['CLEAR', 'GREEN', 'AMBER', 'AMBER+STRICT', 'RED'].includes(T(f.tlp ?? '')) ? T(f.tlp ?? '') : 'CLEAR'
  return {
    $schema: 'https://docs.oasis-open.org/csaf/csaf/v2.1/schema/csaf.json',
    document: {
      category: 'csaf_vex',
      csaf_version: '2.1',
      distribution: { tlp: { label: tlp } },
      lang,
      title: `VEX Statement for ${cves.join(', ') || 'CVE'}`,
      publisher: { category: 'vendor', name: vendor, namespace: T(f.publisherNamespace) },
      tracking: {
        id: T(f.advisoryId || f.documentId),
        status: 'final',
        version: '1',
        initial_release_date: date,
        current_release_date: date,
        revision_history: [{ date, number: '1', summary: 'Initial VEX release' }]
      },
      notes: T(f.summary) ? [{ category: 'summary', title: X.summary, text: T(f.summary) }] : undefined
    },
    
    // 3. 重複が解消されたスマートなプロダクトツリーを出力
    product_tree: validProducts.length
      ? {
          branches: [
            {
              category: 'vendor',
              name: vendor,
              branches: productBranches
            }
          ]
        }
      : undefined,

    vulnerabilities: (cves.length ? cves : [undefined]).map((cve) => ({
      cve,
      product_status: {
        known_not_affected: statusGroup.known_not_affected.length ? statusGroup.known_not_affected : undefined,
        known_affected: statusGroup.known_affected.length ? statusGroup.known_affected : undefined,
        fixed: statusGroup.fixed.length ? statusGroup.fixed : undefined,
        under_investigation: statusGroup.under_investigation.length ? statusGroup.under_investigation : undefined
      },
      notes: T(f.summary) ? [{ category: 'summary', title: X.summary, text: T(f.summary) }] : undefined,
      flags: flags.length ? flags : undefined,
      threats: threats.length ? threats : undefined,
      remediations: remediations.length ? remediations : undefined,
      references: refs.length ? refs : undefined
    }))
  }
}

/** A header row and one example row, to paste into Excel. */
export function vexTemplateTsv(lang: 'ja' | 'en' = 'ja'): string {
  const head = lang === 'en' ? ['Product', 'Version', 'Status', 'Justification', 'Detail'] : ['製品名', 'バージョン', 'ステータス', '影響なし理由', '補足メモ']
  const row = ['Example App', '2.1.0', 'not affected', 'vulnerable_code_not_present', '']
  return [head, row].map((r) => r.join('\t')).join('\n') + '\n'
}

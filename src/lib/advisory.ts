// フォームの型、CVSS v3.1 の計算、Markdown と CSAF 2.1 の生成ロジック。
// 画面（App.vue）から切り離してあり、Vue に依存しません。

import { SEVERITY_JA, cvssSummary } from './cvss'

// 画面側が advisory.ts だけを読み込めるよう、再エクスポートしておく
// cvssSummary もエクスポートを再度する必要がある
export { SEVERITY_JA, cvssSummary }

export interface Product {
  name: string
  version: string
}

export interface AdvisoryForm {
  title: string
  advisoryId: string // CSAF の tracking.id にもなる
  publisherName: string
  publisherNamespace: string // 発行者の URL（https://...）
  cve: string
  published: string // yyyy-mm-dd
  summary: string
  products: Product[]
  cwe: string // 例: "CWE-79 クロスサイト・スクリプティング"
  cweVersion?: string // CWE 仕様のバージョン（CSAF 2.1 の cwes に必須。推測しない）
  tlp?: string // CSAF 2.1 distribution.tlp.label（既定 CLEAR）
  description: string
  impact: string
  cvssVector: string // 例: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"（v3.0 も可）
  fix: string
  workaround: string
  refs: string
  contact: string
}

export function emptyForm(): AdvisoryForm {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return {
    title: '',
    advisoryId: '',
    publisherName: '',
    publisherNamespace: '',
    cve: '',
    published: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    summary: '',
    products: [{ name: '', version: '' }],
    cwe: '',
    cweVersion: '',
    tlp: 'CLEAR',
    description: '',
    impact: '',
    cvssVector: '',
    fix: '',
    workaround: '',
    refs: '',
    contact: '',
  }
}

const T = (s: string) => s.trim()
const lines = (s: string) => T(s).split('\n').map(T).filter(Boolean)
const oneLine = (s: string) => T(s).replace(/\s*\n\s*/g, ' ')
const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

export const cveList = (s: string) => T(s).split(/[,、\s]+/).filter(Boolean)
export const cveOk = (c: string) => /^CVE-\d{4}-\d{4,}$/i.test(c)

// ---- Markdown ---------------------------------------------------------

export function buildMarkdown(f: AdvisoryForm): string {
  const L: string[] = []
  const cv = cvssSummary(f.cvssVector)
  const products = f.products.filter((p) => T(p.name) || T(p.version))

  L.push(`# ${oneLine(f.title) || '（タイトル未入力）'}`, '')

  const meta: [string, string][] = []
  if (T(f.advisoryId)) meta.push(['管理番号', T(f.advisoryId)])
  if (cv) meta.push(['深刻度', `${SEVERITY_JA[cv.severity]}（CVSS ${cv.score.toFixed(1)}）`])
  if (f.published) meta.push(['公開日', f.published])
  if (meta.length) {
    L.push('| 項目 | 内容 |', '| --- | --- |')
    meta.forEach(([k, v]) => L.push(`| ${k} | ${esc(v)} |`))
    L.push('')
  }

  if (T(f.summary)) L.push('## 概要', '', T(f.summary), '')

  if (products.length) {
    L.push('## 該当製品', '', '| 製品名 | 該当バージョン |', '| --- | --- |')
    products.forEach((p) => L.push(`| ${esc(T(p.name))} | ${esc(T(p.version))} |`))
    L.push('')
  }

  if (T(f.description) || T(f.cwe)) {
    L.push('## 脆弱性の説明', '')
    if (T(f.description)) L.push(T(f.description), '')
    if (T(f.cwe)) L.push(`- ${oneLine(f.cwe)}`, '')
  }

  if (T(f.impact) || cv) {
    L.push('## 脆弱性がもたらす脅威', '')
    if (T(f.impact)) L.push(T(f.impact), '')
    if (cv) {
      L.push(`- CVSS v${cv.version} 基本値：${cv.score.toFixed(1)}（${SEVERITY_JA[cv.severity]}）`)
      L.push(`- ベクター：${T(f.cvssVector)}`, '')
    }
  }

  if (T(f.fix)) L.push('## 対策方法', '', T(f.fix), '')
  if (T(f.workaround)) L.push('## 回避策', '', T(f.workaround), '')

  const rel = cveList(f.cve).map((c) => (cveOk(c) ? c.toUpperCase() : c)).concat(lines(f.refs))
  if (rel.length) {
    L.push('## 関連情報', '')
    rel.forEach((r) => L.push(`- ${r}`))
    L.push('')
  }

  if (f.published) L.push('## 更新履歴', '', `- ${f.published} この脆弱性情報を公開しました。`, '')
  if (T(f.contact)) L.push('## 連絡先', '', T(f.contact), '')

  return L.join('\n').replace(/\n+$/, '\n')
}

// ---- CSAF 2.1 (Committee Specification 01; current-practice version, not yet an OASIS Standard) ---------------------------------------------------------

const CWE_VERSION = /^[1-9]\d*\.([0-9]|([1-9]\d+))(\.([0-9]|([1-9]\d+)))?$/
const TLP_LABELS = ['CLEAR', 'GREEN', 'AMBER', 'AMBER+STRICT', 'RED']
export { TLP_LABELS }

function parseCwe(s: string): { id: string; name: string } | null {
  const m = T(s).match(/^(CWE-[1-9]\d{0,5})\s*(.*)$/i)
  return m ? { id: m[1].toUpperCase(), name: T(m[2]) } : null
}

/** CSAF として足りない項目の名前を返す（空なら、必須項目はそろっている）。 */
type Lang = 'ja' | 'en'

// CSAF 出力と警告に使う文言（言語別）
const CSAF_TEXT = {
  ja: {
    title: 'タイトル', trackingId: '管理番号（tracking.id）', pubName: '発行者名',
    pubUrl: '発行者のURL（https:// で始まる）', published: '公開日',
    product: '影響を受ける製品とバージョン', cve: 'CVE番号（CVE-YYYY-NNNN の形式）',
    cwe: 'CWE（CWE-79 のような形式で始める）', cweName: 'CWE の名称（CWE-79 の後ろに続けて入力）', cweVer: 'CWE 仕様のバージョン（例：4.17。CSAF 2.1 の cwes に必須）', noNotes: '脆弱性の説明または脅威（CSAF 2.1 の脆弱性ノートに必要）',
    cvss40: 'CVSS 4.0 ベクター（基本メトリクス11項目だけを、順番どおりに指定してください）', cvss: 'CVSS ベクター（v3.0 / v3.1 / v4.0）',
    noteDesc: '脆弱性の説明', noteImpact: '脆弱性がもたらす脅威', noteSummary: '概要', noteContact: '連絡先',
  },
  en: {
    title: 'Title', trackingId: 'Advisory ID (tracking.id)', pubName: 'Publisher name',
    pubUrl: 'Publisher URL (must start with https://)', published: 'Publication date',
    product: 'Affected product and version', cve: 'CVE ID (format: CVE-YYYY-NNNN)',
    cwe: 'CWE (start with a form like CWE-79)', cweName: 'CWE name (after the ID, e.g. CWE-79 Cross-site Scripting)', cweVer: 'CWE specification version (e.g. 4.17; required by CSAF 2.1 cwes)', noNotes: 'Vulnerability description or impact (needed for the CSAF 2.1 vulnerability note)',
    cvss40: 'CVSS 4.0 vector (exactly the eleven base metrics, in order)', cvss: 'CVSS vector (v3.0, v3.1 or v4.0)',
    noteDesc: 'Vulnerability description', noteImpact: 'Impact of the vulnerability', noteSummary: 'Summary', noteContact: 'Contact',
  },
} as const

export function csafWarnings(f: AdvisoryForm, lang: Lang = 'ja'): string[] {
  const X = CSAF_TEXT[lang]
  const w: string[] = []
  const cves = cveList(f.cve)
  if (!T(f.title)) w.push(X.title)
  if (!T(f.advisoryId)) w.push(X.trackingId)
  if (!T(f.publisherName)) w.push(X.pubName)
  if (!/^https?:\/\//.test(T(f.publisherNamespace))) w.push(X.pubUrl)
  if (!T(f.published)) w.push(X.published)
  if (!f.products.some((p) => T(p.name) && T(p.version))) w.push(X.product)
  if (cves.length === 0 || !cves.every(cveOk)) w.push(X.cve)
  const cw = parseCwe(f.cwe)
  if (!cw) w.push(X.cwe)
  else {
    if (!cw.name) w.push(X.cweName)
    if (!CWE_VERSION.test(T(f.cweVersion ?? ''))) w.push(X.cweVer)
  }
  if (!T(f.description) && !T(f.impact)) w.push(X.noNotes)
  if (!cvssSummary(f.cvssVector)) {
    w.push(T(f.cvssVector).startsWith('CVSS:4.0') ? X.cvss40 : X.cvss)
  }
  return w
}

export const CSAF_SCHEMA = 'https://docs.oasis-open.org/csaf/csaf/v2.1/schema/csaf.json'

export function buildCsaf(f: AdvisoryForm, lang: Lang = 'ja') {
  const X = CSAF_TEXT[lang]
  const products = f.products.filter((p) => T(p.name) || T(p.version))
  const ids = products.map((_, i) => `CSAFPID-${String(i + 1).padStart(4, '0')}`)
  const vendor = T(f.publisherName)
  // 日付は UTC の 00:00 として出力します（必要なら +09:00 などに変更してください）
  const date = T(f.published) ? `${T(f.published)}T00:00:00Z` : ''
  const cwe = parseCwe(f.cwe)
  const cv = cvssSummary(f.cvssVector)
  const refs = lines(f.refs)
    .filter((l) => /^https?:\/\//.test(l))
    .map((url) => ({ url, summary: url, category: 'external' }))

  const notes = []
  if (T(f.description)) notes.push({ category: 'description', title: X.noteDesc, text: T(f.description) })
  if (T(f.impact)) notes.push({ category: 'details', title: X.noteImpact, text: T(f.impact) })

  const remediations = []
  if (T(f.fix)) remediations.push({ category: 'vendor_fix', details: T(f.fix), product_ids: ids.length ? ids : undefined })
  if (T(f.workaround)) remediations.push({ category: 'workaround', details: T(f.workaround), product_ids: ids.length ? ids : undefined })

  const vulnBase = {
    cwes: cwe && cwe.name && CWE_VERSION.test(T(f.cweVersion ?? '')) ? [{ id: cwe.id, name: cwe.name, version: T(f.cweVersion ?? '') }] : undefined,
    notes: notes.length ? notes : undefined,
    product_status: ids.length ? { known_affected: ids } : undefined,
    remediations: remediations.length ? remediations : undefined,
    metrics:
      cv && ids.length
        ? [{
            products: ids,
            content: {
              [cv.version === '4.0' ? 'cvss_v4' : 'cvss_v3']: {
                version: cv.version,
                vectorString: T(f.cvssVector),
                baseScore: cv.score,
                baseSeverity: cv.severity,
              },
            },
          }]
        : undefined,
    references: refs.length ? refs : undefined,
  }
  const cves = [...new Set(cveList(f.cve).filter(cveOk).map((c) => c.toUpperCase()))]

  const docNotes = []
  if (T(f.summary)) docNotes.push({ category: 'summary', title: X.noteSummary, text: T(f.summary) })
  if (T(f.contact)) docNotes.push({ category: 'other', title: X.noteContact, text: T(f.contact) })

  // undefined の項目は JSON.stringify で自動的に省かれます
  const tlp = TLP_LABELS.includes(T(f.tlp ?? '')) ? T(f.tlp ?? '') : 'CLEAR'
  return {
    $schema: CSAF_SCHEMA,
    document: {
      category: 'csaf_security_advisory',
      csaf_version: '2.1',
      distribution: { tlp: { label: tlp } },
      lang,
      title: oneLine(f.title),
      publisher: { category: 'vendor', name: vendor, namespace: T(f.publisherNamespace) },
      tracking: {
        id: T(f.advisoryId),
        status: 'final',
        version: '1',
        initial_release_date: date,
        current_release_date: date,
        revision_history: [{ date, number: '1', summary: 'Initial release' }],
      },
      notes: docNotes.length ? docNotes : undefined,
    },
    product_tree: products.length
      ? {
          branches: [{
            category: 'vendor',
            name: vendor,
            branches: products.map((p, i) => ({
              category: 'product_name',
              name: T(p.name),
              branches: [{
                category: 'product_version',
                name: T(p.version) || 'unknown',
                product: { name: `${T(p.name)} ${T(p.version)}`.trim(), product_id: ids[i] },
              }],
            })),
          }],
        }
      : undefined,
    vulnerabilities: (cves.length ? cves : [undefined]).map((cve) => ({ cve, ...vulnBase })),
  }
}

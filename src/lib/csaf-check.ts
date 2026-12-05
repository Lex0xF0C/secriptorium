// Structural self-checks for generated CSAF documents.
//
// The checks are modelled on selected tests of the CSAF 2.1 Committee Specification 01
// (section 6, "Tests"; 2.1 is a current-practice version, not yet an OASIS Standard),
// which is the version Secriptorium now emits. This is NOT a
// conformance validator: it covers a small subset, it does not validate the
// JSON schema, and it never replaces an official validator.
//
// Test numbers refer to CSAF 2.1 CS01 section 6.1 (mandatory) and 6.2 (recommended).

export type Lang = 'ja' | 'en'
export type FindingLevel = 'mandatory' | 'recommended'
export interface CsafFinding {
  id: string
  level: FindingLevel
  text: string
}

type Json = Record<string, any>

const STATUS_KEYS = ['known_affected', 'known_not_affected', 'fixed', 'under_investigation', 'unknown'] as const
type StatusKey = (typeof STATUS_KEYS)[number]

// Table 3 of the specification: pairs of remediation categories that must not be combined for one product.
const PROHIBITED_PAIRS: [string, string][] = [
  ['workaround', 'optional_patch'], ['workaround', 'none_available'],
  ['mitigation', 'optional_patch'], ['mitigation', 'none_available'],
  ['vendor_fix', 'optional_patch'], ['vendor_fix', 'none_available'], ['vendor_fix', 'fix_planned'], ['vendor_fix', 'no_fix_planned'],
  ['optional_patch', 'none_available'], ['optional_patch', 'fix_planned'], ['optional_patch', 'no_fix_planned'],
  ['none_available', 'fix_planned'], ['none_available', 'no_fix_planned'],
  ['fix_planned', 'no_fix_planned'],
]

// Table 4: remediation category versus product status group (only the prohibited cells).
const PROHIBITED_STATUS: Record<string, StatusKey[]> = {
  workaround: ['known_not_affected', 'fixed'],
  mitigation: ['known_not_affected', 'fixed'],
  vendor_fix: ['known_not_affected', 'fixed'],
  optional_patch: ['known_affected'],
  none_available: ['known_not_affected', 'fixed'],
  fix_planned: ['fixed'],
  no_fix_planned: ['fixed'],
}

const TEXT = {
  ja: {
    undefinedId: (id: string, where: string) => `製品ID ${id}（${where}）が product_tree に定義されていません`,
    dupId: (id: string) => `製品ID ${id} が複数回定義されています`,
    contradict: (id: string, a: string, b: string, cve: string) => `${cve}: 製品 ${id} が ${a} と ${b} の両方に入っています`,
    dupCve: (cve: string) => `CVE ${cve} が複数の脆弱性項目で使われています`,
    cwe: (v: string) => `CWE の ID の形式が正しくありません：${v}`,
    date: (where: string, v: string) => `${where} が日時の形式（RFC 3339）ではありません：${v}`,
    remNoRef: (cve: string) => `${cve}: 製品への参照がない remediation があります`,
    flagNoRef: (cve: string) => `${cve}: 製品への参照がない flag があります`,
    flagMulti: (id: string, cve: string) => `${cve}: 製品 ${id} に複数の flag が付いています`,
    remPair: (id: string, a: string, b: string, cve: string) => `${cve}: 製品 ${id} に併用できない対策の種類 ${a} と ${b} があります`,
    remStatus: (id: string, c: string, s: string, cve: string) => `${cve}: 製品 ${id} は ${s} なのに対策の種類 ${c} が付いています`,
    vexNoStatus: (cve: string) => `${cve}: VEX の product_status に、fixed / known_affected / known_not_affected / under_investigation のどれかが必要です`,
    noTree: 'product_tree がありません',
    noVulns: 'vulnerabilities がありません',
    noNotes: (cve: string) => `${cve}: 脆弱性項目に notes がありません（説明や脅威の文章が必要です）`,
    noVulnId: (cve: string) => `${cve}: cve も ids もありません`,
    noAffected: (cve: string) => `${cve}: product_status に known_affected がありません`,
    cweVer: (v: string) => `CWE 仕様のバージョンの形式が正しくありません：${v}`,
    vexNoImpact: (id: string, cve: string) => `${cve}: known_not_affected の製品 ${id} に、影響なしの根拠（flag または impact の threat）がありません`,
    vexNoAction: (id: string, cve: string) => `${cve}: known_affected の製品 ${id} に対策（remediation）がありません`,
    advNoStatus: (cve: string) => `${cve}: セキュリティアドバイザリには product_status が必要です`,
    unusedId: (id: string) => `製品ID ${id} は定義されていますが、どこからも参照されていません`,
    noScore: (id: string, cve: string) => `${cve}: known_affected の製品 ${id} にスコア（CVSS）がありません`,
    noProductStatusRef: (id: string, cve: string) => `${cve}: 製品 ${id} は remediation にだけ現れ、product_status に現れません`,
    where: { status: 'product_status', rem: 'remediations', flag: 'flags', threat: 'threats', score: 'scores' },
    dateWhere: { init: 'initial_release_date', cur: 'current_release_date', rev: 'revision_history の date' },
  },
  en: {
    undefinedId: (id: string, where: string) => `Product ID ${id} (in ${where}) is not defined in product_tree`,
    dupId: (id: string) => `Product ID ${id} is defined more than once`,
    contradict: (id: string, a: string, b: string, cve: string) => `${cve}: product ${id} appears in both ${a} and ${b}`,
    dupCve: (cve: string) => `CVE ${cve} is used in more than one vulnerability item`,
    cwe: (v: string) => `CWE ID has an invalid format: ${v}`,
    date: (where: string, v: string) => `${where} is not a date-time (RFC 3339): ${v}`,
    remNoRef: (cve: string) => `${cve}: a remediation has no product reference`,
    flagNoRef: (cve: string) => `${cve}: a flag has no product reference`,
    flagMulti: (id: string, cve: string) => `${cve}: product ${id} has more than one flag`,
    remPair: (id: string, a: string, b: string, cve: string) => `${cve}: product ${id} has remediation categories that must not be combined: ${a} and ${b}`,
    remStatus: (id: string, c: string, s: string, cve: string) => `${cve}: product ${id} is ${s} but has remediation category ${c}`,
    vexNoStatus: (cve: string) => `${cve}: product_status of a VEX document needs one of fixed / known_affected / known_not_affected / under_investigation`,
    noTree: 'product_tree is missing',
    noVulns: 'vulnerabilities is missing',
    noNotes: (cve: string) => `${cve}: the vulnerability item has no notes (a description or impact text is needed)`,
    noVulnId: (cve: string) => `${cve}: neither cve nor ids is present`,
    noAffected: (cve: string) => `${cve}: product_status has no known_affected`,
    cweVer: (v: string) => `CWE specification version has an invalid format: ${v}`,
    vexNoImpact: (id: string, cve: string) => `${cve}: known_not_affected product ${id} has no impact statement (a flag or an impact threat)`,
    vexNoAction: (id: string, cve: string) => `${cve}: known_affected product ${id} has no remediation`,
    advNoStatus: (cve: string) => `${cve}: a security advisory needs product_status`,
    unusedId: (id: string) => `Product ID ${id} is defined but never referenced`,
    noScore: (id: string, cve: string) => `${cve}: known_affected product ${id} has no score (CVSS)`,
    noProductStatusRef: (id: string, cve: string) => `${cve}: product ${id} appears in remediations but not in product_status`,
    where: { status: 'product_status', rem: 'remediations', flag: 'flags', threat: 'threats', score: 'scores' },
    dateWhere: { init: 'initial_release_date', cur: 'current_release_date', rev: 'date in revision_history' },
  },
} as const

// RFC 3339 date-time with a mandatory offset or Z.
const DATE_TIME = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/i
const CWE_ID = /^CWE-[1-9]\d{0,5}$/
const CWE_VERSION = /^[1-9]\d*\.([0-9]|([1-9]\d+))(\.([0-9]|([1-9]\d+)))?$/

function collectDefinedIds(node: any, out: string[]): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach((n) => collectDefinedIds(n, out)); return }
  if (node.product && typeof node.product.product_id === 'string') out.push(node.product.product_id)
  for (const k of ['branches', 'full_product_names']) if (node[k]) collectDefinedIds(node[k], out)
  if (typeof node.product_id === 'string' && !node.product) out.push(node.product_id)
}

const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [])

/**
 * Run the structural checks on a generated CSAF document object.
 * Never throws: unexpected shapes are skipped.
 */
export function csafChecks(doc: Json, lang: Lang = 'en'): CsafFinding[] {
  const X = TEXT[lang]
  const out: CsafFinding[] = []
  const add = (id: string, level: FindingLevel, text: string) => {
    if (!out.some((f) => f.id === id && f.text === text)) out.push({ id, level, text })
  }

  const category = doc?.document?.category
  const isVex = category === 'csaf_vex'
  const vulns: Json[] = Array.isArray(doc?.vulnerabilities) ? doc.vulnerabilities.filter((v: unknown) => v && typeof v === 'object') : []

  // 6.1.1 / 6.1.2 product IDs
  const defined: string[] = []
  collectDefinedIds(doc?.product_tree, defined)
  const definedSet = new Set(defined)
  new Set(defined.filter((id, i) => defined.indexOf(id) !== i)).forEach((id) => add('6.1.2', 'mandatory', X.dupId(id)))

  const referenced = new Set<string>()
  const cveOf = (v: Json, i: number) => (typeof v.cve === 'string' ? v.cve : `#${i + 1}`)

  vulns.forEach((v, vi) => {
    const cve = cveOf(v, vi)
    const refs: [string, string[]][] = []
    const status = v.product_status && typeof v.product_status === 'object' ? v.product_status : {}
    for (const k of [...STATUS_KEYS, 'first_affected', 'first_fixed', 'last_affected', 'recommended']) refs.push([X.where.status, arr(status[k])])
    for (const r of Array.isArray(v.remediations) ? v.remediations : []) refs.push([X.where.rem, arr(r.product_ids)])
    for (const r of Array.isArray(v.flags) ? v.flags : []) refs.push([X.where.flag, arr(r.product_ids)])
    for (const r of Array.isArray(v.threats) ? v.threats : []) refs.push([X.where.threat, arr(r.product_ids)])
    for (const r of Array.isArray(v.scores) ? v.scores : []) refs.push([X.where.score, arr(r.products)])
    for (const [where, ids] of refs) {
      for (const id of ids) {
        referenced.add(id)
        if (!definedSet.has(id)) add('6.1.1', 'mandatory', X.undefinedId(id, where))
      }
    }

    // 6.1.6 contradicting product status
    const groups = (['known_affected', 'known_not_affected', 'fixed', 'under_investigation', 'unknown'] as const)
      .map((k) => [k, new Set(arr(status[k]))] as const)
    for (let a = 0; a < groups.length; a++) {
      for (let b = a + 1; b < groups.length; b++) {
        groups[a][1].forEach((id) => {
          if (groups[b][1].has(id)) add('6.1.6', 'mandatory', X.contradict(id, groups[a][0], groups[b][0], cve))
        })
      }
    }

    // 6.1.29 / 6.1.32 / 6.1.33 references and counts
    for (const r of Array.isArray(v.remediations) ? v.remediations : []) {
      if (arr(r.product_ids).length === 0 && arr(r.group_ids).length === 0) add('6.1.29', 'mandatory', X.remNoRef(cve))
    }
    const flagCount = new Map<string, number>()
    for (const f of Array.isArray(v.flags) ? v.flags : []) {
      if (arr(f.product_ids).length === 0 && arr(f.group_ids).length === 0) add('6.1.32', 'mandatory', X.flagNoRef(cve))
      new Set(arr(f.product_ids)).forEach((id) => flagCount.set(id, (flagCount.get(id) || 0) + 1))
    }
    flagCount.forEach((n, id) => { if (n > 1) add('6.1.33', 'mandatory', X.flagMulti(id, cve)) })

    // 6.1.35 / 6.1.36 remediation category combinations (direct product references only)
    const catsByProduct = new Map<string, Set<string>>()
    for (const r of Array.isArray(v.remediations) ? v.remediations : []) {
      if (typeof r.category !== 'string') continue
      arr(r.product_ids).forEach((id) => {
        if (!catsByProduct.has(id)) catsByProduct.set(id, new Set())
        catsByProduct.get(id)!.add(r.category)
      })
    }
    catsByProduct.forEach((cats, id) => {
      for (const [a, b] of PROHIBITED_PAIRS) if (cats.has(a) && cats.has(b)) add('6.1.35', 'mandatory', X.remPair(id, a, b, cve))
      cats.forEach((c) => {
        for (const s of PROHIBITED_STATUS[c] || []) {
          if (arr(status[s]).includes(id)) add('6.1.36', 'mandatory', X.remStatus(id, c, s, cve))
        }
      })
      if (!STATUS_KEYS.some((s) => arr(status[s]).includes(id))) add('6.2.2', 'recommended', X.noProductStatusRef(id, cve))
    })

    // 6.1.11 CWE
    const cwes = Array.isArray(v.cwes) ? v.cwes : []
    for (const c of cwes) {
      if (typeof c?.id === 'string' && !CWE_ID.test(c.id)) add('6.1.11', 'mandatory', X.cwe(c.id))
      if (typeof c?.version === 'string' && !CWE_VERSION.test(c.version)) add('6.1.11', 'mandatory', X.cweVer(c.version))
    }

    // Profile checks (CSAF VEX and security advisory)
    if (isVex) {
      if (!['known_affected', 'known_not_affected', 'fixed', 'under_investigation'].some((k) => arr(status[k]).length > 0)) add('6.1.27.7', 'mandatory', X.vexNoStatus(cve))
    } else if (!v.product_status || typeof v.product_status !== 'object') {
      add('6.1.27.6', 'mandatory', X.advNoStatus(cve))
    }
    if (!Array.isArray(v.notes) || v.notes.length === 0) add('6.1.27.5', 'mandatory', X.noNotes(cve))
    if (typeof v.cve !== 'string' && !(Array.isArray(v.ids) && v.ids.length)) add('6.1.27.8', 'mandatory', X.noVulnId(cve))
    if (!isVex && arr(status.known_affected).length === 0) add('6.1.27.12', 'mandatory', X.noAffected(cve))
    if (isVex) {
      const flagged = new Set<string>()
      ;(Array.isArray(v.flags) ? v.flags : []).forEach((f: Json) => arr(f.product_ids).forEach((id) => flagged.add(id)))
      ;(Array.isArray(v.threats) ? v.threats : []).forEach((t: Json) => {
        if (t.category === 'impact') arr(t.product_ids).forEach((id) => flagged.add(id))
      })
      arr(status.known_not_affected).forEach((id) => {
        if (!flagged.has(id)) add('6.1.27.9', 'mandatory', X.vexNoImpact(id, cve))
      })
      const remediated = new Set<string>()
      ;(Array.isArray(v.remediations) ? v.remediations : []).forEach((r: Json) => arr(r.product_ids).forEach((id) => remediated.add(id)))
      arr(status.known_affected).forEach((id) => {
        if (!remediated.has(id)) add('6.1.27.10', 'mandatory', X.vexNoAction(id, cve))
      })
    } else {
      // 6.2.3 missing metric / 6.2.2 missing remediation for affected products
      const scored = new Set<string>()
      ;(Array.isArray(v.scores) ? v.scores : []).forEach((s: Json) => arr(s.products).forEach((id) => scored.add(id)))
      arr(status.known_affected).forEach((id) => {
        if (!scored.has(id)) add('6.2.3', 'recommended', X.noScore(id, cve))
      })
      const remediated = new Set<string>()
      ;(Array.isArray(v.remediations) ? v.remediations : []).forEach((r: Json) => arr(r.product_ids).forEach((id) => remediated.add(id)))
      arr(status.known_affected).forEach((id) => {
        if (!remediated.has(id)) add('6.2.2', 'recommended', X.vexNoAction(id, cve))
      })
    }
  })

  // 6.1.27.4 / 6.1.27.11 required top-level elements (security advisory and VEX)
  if (category === 'csaf_security_advisory' || isVex) {
    if (!doc?.product_tree) add('6.1.27.4', 'mandatory', X.noTree)
    if (!Array.isArray(doc?.vulnerabilities)) add('6.1.27.11', 'mandatory', X.noVulns)
  }

  // 6.1.23 same CVE in more than one vulnerability item
  const seen = new Set<string>()
  vulns.forEach((v) => {
    if (typeof v.cve !== 'string') return
    const key = v.cve.toUpperCase()
    if (seen.has(key)) add('6.1.23', 'mandatory', X.dupCve(key))
    seen.add(key)
  })

  // 6.2.1 unused product IDs
  defined.forEach((id) => { if (!referenced.has(id)) add('6.2.1', 'recommended', X.unusedId(id)) })

  // 6.1.37 date-time format
  const tr = doc?.document?.tracking
  if (tr) {
    if (typeof tr.initial_release_date === 'string' && !DATE_TIME.test(tr.initial_release_date)) add('6.1.37', 'mandatory', X.date(X.dateWhere.init, tr.initial_release_date))
    if (typeof tr.current_release_date === 'string' && !DATE_TIME.test(tr.current_release_date)) add('6.1.37', 'mandatory', X.date(X.dateWhere.cur, tr.current_release_date))
    for (const r of Array.isArray(tr.revision_history) ? tr.revision_history : []) {
      if (typeof r?.date === 'string' && !DATE_TIME.test(r.date)) add('6.1.37', 'mandatory', X.date(X.dateWhere.rev, r.date))
    }
  }

  return out
}

import { describe, it, expect } from 'vitest'
import { cvssSummary } from '../src/lib/cvss'
import { buildPurl } from '../src/lib/sbom'
import { generateSecurityTxt } from '../src/lib/security-txt'
import { I18N_JA } from '../src/lib/i18n-ja'
import { I18N_EN } from '../src/lib/i18n-en'

describe('CVSS (AGENTS.md の確認用ベクトル)', () => {
  it('v3.1 AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H = 9.8', () => {
    expect(cvssSummary('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')?.score).toBe(9.8)
  })
  it('v3.0 でも 9.8', () => {
    expect(cvssSummary('CVSS:3.0/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')?.score).toBe(9.8)
  })
  it('S:C で全て High = 10.0', () => {
    expect(cvssSummary('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H')?.score).toBe(10)
  })
  it('影響が全て N = 0', () => {
    expect(cvssSummary('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N')?.score).toBe(0)
  })
  it('CVSS 4.0 は基本メトリクスのみ対応（脅威メトリクス付きは null）', () => {
    expect(cvssSummary('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N')?.score).toBe(9.3)
    expect(cvssSummary('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A')).toBeNull()
  })
})

describe('PURL', () => {
  it('npm は小文字・scope 対応', () => {
    expect(buildPurl({ name: '@Vue/Shared', version: '1.0.0', ecosystem: 'npm' })).toBe('pkg:npm/%40vue/shared@1.0.0')
  })
  it('maven は groupId:artifactId 必須', () => {
    expect(buildPurl({ name: 'artifact-only', version: '1', ecosystem: 'maven' })).toBeNull()
  })
  it('名前が空なら null', () => {
    expect(buildPurl({ name: ' ', version: '1', ecosystem: 'npm' })).toBeNull()
  })
})

describe('security.txt', () => {
  it('Contact と Expires を出力する', () => {
    const out = generateSecurityTxt({
      contact: 'mailto:a@example.com', expires: '2030-01-01T00:00:00Z', encryption: '',
      acknowledgments: '', preferredLanguages: '', canonical: '', policy: '', hiring: ''
    })
    expect(out).toContain('Contact: mailto:a@example.com')
    expect(out).toContain('Expires: 2030-01-01T00:00:00Z')
  })
})

describe('i18n ja/en のキー整合', () => {
  const keys = (o: unknown): string[] => (o && typeof o === 'object' && !Array.isArray(o)) ? Object.keys(o as object).sort() : []
  const top = ['ui', 'sev', 'stat', 'imp', 'vex', 'cvdUi', 'cvdFields', 'cvdProcessUi', 'cvdProcessFields', 'sbdAttestationUi', 'craGuideUi', 'gnaUi', 'gnaFields', 'securityTxtFields', 'sbomUi', 'cvssUi', 'out'] as const
  for (const k of top) {
    it(`${k}`, () => {
      const ja = keys((I18N_JA as any)[k]); const en = keys((I18N_EN as any)[k])
      expect(en.filter(x => !ja.includes(x))).toEqual([])
      expect(ja.filter(x => !en.includes(x))).toEqual([])
    })
  }
})

import { csafWarnings, buildCsaf, emptyForm } from '../src/lib/advisory'
import { vexWarnings, buildCsafVex, emptyVexForm } from '../src/lib/vex'

describe('CSAF / VEX の言語切替', () => {
  it('アドバイザリ: 警告と document.lang が言語に従う', () => {
    const f = emptyForm()
    expect(csafWarnings(f, 'ja')).toContain('発行者名')
    expect(csafWarnings(f, 'en')).toContain('Publisher name')
    expect(buildCsaf(f, 'en').document.lang).toBe('en')
    expect(buildCsaf(f).document.lang).toBe('ja')
  })
  it('VEX: 警告と document.lang が言語に従う', () => {
    const f = emptyVexForm()
    expect(vexWarnings(f, 'en')).toContain('Publisher name')
    expect(vexWarnings(f, 'ja')).toContain('発行者名')
    expect(buildCsafVex(f, 'en').document.lang).toBe('en')
  })
})

import { defaultCvdProcessForm, generateCvdProcessMarkdown, cvdProcessWarnings } from '../src/lib/cvd-process'

describe('CVDプロセス: 言語切替', () => {
  it('英語ではフェーズも出力も英語になる', () => {
    const f = defaultCvdProcessForm('en')
    const md = generateCvdProcessMarkdown(f, 'en')
    expect(md).toContain('CVD Process Progress Report')
    expect(md).not.toMatch(/[ぁ-んァ-ン]/)
    expect(cvdProcessWarnings(f, 'en')).toContain('Advisory ID / CVE ID')
  })
  it('日本語は従来どおり', () => {
    expect(generateCvdProcessMarkdown(defaultCvdProcessForm('ja'), 'ja')).toContain('CVD プロセス管理進捗レポート')
  })
})

import { sbomChecks, emptySbomForm } from '../src/lib/sbom'
import { defaultSbdAttestationForm, generateSbdAttestationMarkdown, sbdAttestationWarnings } from '../src/lib/sbd-attestation'
import { readFileSync, readdirSync } from 'node:fs'

describe('SBOM チェック / SbD の言語切替', () => {
  it('SBOM チェックのラベルが言語に従う', () => {
    const f = emptySbomForm()
    expect(sbomChecks(f, 'en').some(c => c.label === 'Product name')).toBe(true)
    expect(sbomChecks(f, 'ja').some(c => c.label === '製品名')).toBe(true)
  })
  it('SbD の英語出力に日本語が混ざらない', () => {
    const f = defaultSbdAttestationForm('en')
    f.items[0].checked = true
    expect(generateSbdAttestationMarkdown(f, 'en')).not.toMatch(/[ぁ-んァ-ン一-龥]/)
    expect(sbdAttestationWarnings(f, 'en')).toContain('Product name')
  })
})

describe('辞書の規約', () => {
  it('画面コードに lang === "en" の直書きを増やさない', () => {
    const files = ['src/modes', 'src/components'].flatMap(d => readdirSync(d).map(n => `${d}/${n}`))
    const hits = files.filter(f => /lang(\.value)? === 'en' \?/.test(readFileSync(f, 'utf8')))
    expect(hits).toEqual([])
  })
})

import { parseComponents, parseStatements, toTsv } from '../src/lib/sbom'

describe('Excel からの取り込み', () => {
  const comps = parseComponents('Name\tVersion\tSupplier\nopenssl\t3.0.13\tOpenSSL\nexpress\t4.18.2\tOpenJS', 'en').components
  it('部品: 見出し行を読み、往復できる', () => {
    expect(comps.map(c => c.name)).toEqual(['openssl', 'express'])
    expect(parseComponents(toTsv(comps, 'en'), 'en').components.map(c => c.version)).toEqual(['3.0.13', '4.18.2'])
  })
  it('部品: 日本語の見出しでも読める', () => {
    expect(parseComponents('部品名\tバージョン\nfoo\t1.0', 'ja').components[0].name).toBe('foo')
  })
  it('VEX判定: 状態・理由を読み、読めない値は推測しない', () => {
    const raw = 'CVE\tComponent\tVersion\tStatus\tJustification\n' +
      'cve-2024-0001\topenssl\t3.0.13\t影響なし\tcode_not_reachable\n' +
      'CVE-2024-0002\texpress\t4.18.2\tmaybe\t\n' +
      'CVE-2024-0003\tunknown\t1\taffected\t'
    const r = parseStatements(raw, comps, 'en')
    expect(r.statements).toHaveLength(2)
    expect(r.statements[0]).toMatchObject({ cve: 'CVE-2024-0001', state: 'not_affected', justification: 'code_not_reachable' })
    expect(r.statements[1].state).toBe('under_investigation')
    expect(r.warnings.length).toBe(2)
  })
  it('VEX判定: 理由は not_affected 以外では空', () => {
    const r = parseStatements('CVE-2024-0001\topenssl\t3.0.13\taffected\tcode_not_present', comps, 'en')
    expect(r.statements[0].justification).toBe('')
  })
})

import { parseVexProducts } from '../src/lib/vex'

describe('CSAF VEX の貼り付け（推測しない）', () => {
  it('状態が空・不明なら「調査中」。「影響なし」を勝手に補わない', () => {
    const r = parseVexProducts('foo\t1.0\t\nbar\t2.0\tmaybe', 'en')
    expect(r.products.map(p => p.status)).toEqual(['under_investigation', 'under_investigation'])
    expect(r.products.every(p => p.justification === '')).toBe(true)
  })
  it('not affected を affected と取り違えない', () => {
    const r = parseVexProducts('a\t1\tnot affected\tvulnerable_code_not_present\nb\t1\tunaffected\nc\t1\taffected\nd\t1\t影響なし', 'en')
    expect(r.products.map(p => p.status)).toEqual(['known_not_affected', 'known_not_affected', 'known_affected', 'known_not_affected'])
    expect(r.products[0].justification).toBe('vulnerable_code_not_present')
    expect(r.warnings.some(w => w.includes('justification'))).toBe(true)
  })
  it('理由のない「影響なし」は警告される', () => {
    const f = emptyVexForm()
    f.products = [{ name: 'a', version: '1', status: 'known_not_affected', justification: '' }]
    expect(vexWarnings(f, 'en').some(w => w.includes('without a justification'))).toBe(true)
  })
})

import { cisaChecks } from '../src/lib/sbom-cisa'
import { buildSbom, newComponent, demoSbomForm, applyDependencies } from '../src/lib/sbom'
import { checkHash, resolveLicense, isCpe, isRfc3339, normalizeHashAlg } from '../src/lib/sbom-elements'

describe('SBOM 最小要素（CISA 2026）', () => {
  it('ハッシュの形式・桁数・弱いアルゴリズム', () => {
    expect(checkHash('SHA-256', 'a'.repeat(64))).toBe('none')
    expect(checkHash('SHA-256', 'a'.repeat(63))).toBe('bad-length')
    expect(checkHash('SHA-256', 'z'.repeat(64))).toBe('bad-hex')
    expect(checkHash('MD5', 'a'.repeat(32))).toBe('weak')
    expect(normalizeHashAlg('sha256')).toBe('SHA-256')
  })
  it('ライセンス: 既知の ID・式・未確認を区別し、空は補わない', () => {
    expect(resolveLicense('mit')).toEqual({ kind: 'id', value: 'MIT' })
    expect(resolveLicense('MIT or Apache-2.0').kind).toBe('expression')
    expect(resolveLicense('Some-Custom-1.0').kind).toBe('unverified')
    expect(resolveLicense('  ').kind).toBe('none')
  })
  it('CPE とタイムスタンプの形式', () => {
    expect(isCpe('cpe:2.3:a:vendor:product:1.0:*:*:*:*:*:*:*')).toBe(true)
    expect(isCpe('vendor product')).toBe(false)
    expect(isRfc3339('2026-12-05T15:00:00Z')).toBe(true)
    expect(isRfc3339('2026-12-05')).toBe(false)
  })
  it('出力: ハッシュ・ライセンス・ライフサイクル・依存関係。空の dependsOn は書かない', () => {
    const f = demoSbomForm('en')
    f.components[0].hashAlg = 'SHA-256'; f.components[0].hashValue = 'A'.repeat(64)
    const j = buildSbom(f) as any
    expect(j.metadata.lifecycles[0].phase).toBe('post-build')
    expect(j.components[0].hashes[0]).toEqual({ alg: 'SHA-256', content: 'a'.repeat(64) })
    expect(j.components[0].licenses[0].license.id).toBe('GPL-2.0-only')
    expect(j.dependencies.every((d: any) => d.dependsOn.length > 0)).toBe(true)
    expect(JSON.stringify(j.components[1].properties)).toContain('secriptorium:withheld')
  })
  it('依存関係が無ければ dependencies を出力しない（「依存なし」と主張しない）', () => {
    const f = demoSbomForm('en')
    f.components.forEach(c => { c.direct = false; c.dependsOn = [] })
    expect((buildSbom(f) as any).dependencies).toBeUndefined()
  })
  it('依存関係の貼り付け: 書かれた関係だけを記録する', () => {
    const a = newComponent({ name: 'a', version: '1' }), b = newComponent({ name: 'b', version: '2' })
    const r = applyDependencies('Component\tVersion\tDepends On\tDepends On Version\na\t1\tb\t2\na\t1\tzzz\t9', [a, b], 'en')
    expect(r.applied).toBe(1); expect(a.dependsOn).toEqual([b.id]); expect(r.warnings.length).toBe(1)
  })
  it('自己点検: 署名は常に「ここでは不可」、空の新規フォームは不足', () => {
    const f = demoSbomForm('en')
    const c = cisaChecks(f, 'en')
    expect(c.find(x => x.id === 'signature')?.status).toBe('unsupported')
    expect(c.find(x => x.id === 'license')?.status).toBe('met')
    expect(c.find(x => x.id === 'hash')?.status).toBe('caution') // 全件「非公開」と明示
    expect(c.find(x => x.id === 'coverage')?.status).toBe('caution')
  })
})

describe('Coverage: メタデータが違う同名の部品は別々に残す', () => {
  it('完全に同じ行だけ除く', () => {
    const r = parseComponents('Name\tVersion\tSupplier\nx\t1\tA\nx\t1\tB\nx\t1\tB', 'en')
    expect(r.components).toHaveLength(2)
    expect(r.warnings).toHaveLength(1)
  })
  it('収集ツールのバージョンが空なら「要確認」', () => {
    const f = demoSbomForm('en'); f.sourceToolName = 'scanner'; f.sourceToolVersion = ''
    expect(cisaChecks(f, 'en').find(x => x.id === 'tool')?.status).toBe('caution')
  })
})

import { csafChecks } from '../src/lib/csaf-check'

const ids = (doc: object, lang: 'en' | 'ja' = 'en') => csafChecks(doc as any, lang).map((f) => f.id)

describe('CSAF 構造チェック（CSAF 2.1 のテストを参考）', () => {
  it('完全なアドバイザリには必須の指摘が出ない', () => {
    const f = { ...emptyForm(), title: 't', advisoryId: 'A-1', publisherName: 'P', publisherNamespace: 'https://e.example', cve: 'CVE-2025-0001, cve-2025-0001',
      products: [{ name: 'App', version: '1.0' }], cwe: 'CWE-79 XSS', cweVersion: '4.17', description: 'XSS in the search form', cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', fix: 'Upgrade', published: '2025-01-02' }
    const doc = buildCsaf(f, 'en')
    expect(doc.vulnerabilities).toHaveLength(1) // duplicate CVE is merged
    expect(csafChecks(doc, 'en').filter((x) => x.level === 'mandatory')).toEqual([])
  })
  it('6.1.1 / 6.1.2 / 6.2.1 製品ID', () => {
    const doc = {
      product_tree: { branches: [{ category: 'vendor', name: 'v', product: { name: 'a', product_id: 'A' } }, { category: 'vendor', name: 'w', product: { name: 'a2', product_id: 'A' } }, { category: 'vendor', name: 'x', product: { name: 'b', product_id: 'B' } }] },
      vulnerabilities: [{ cve: 'CVE-2025-0001', product_status: { known_affected: ['A', 'Z'] } }],
    }
    const r = ids(doc)
    expect(r).toContain('6.1.1')
    expect(r).toContain('6.1.2')
    expect(r).toContain('6.2.1')
  })
  it('6.1.6 状態の矛盾と 6.1.23 CVE の重複', () => {
    const tree = { branches: [{ category: 'vendor', name: 'v', product: { name: 'a', product_id: 'A' } }] }
    const doc = { product_tree: tree, vulnerabilities: [
      { cve: 'CVE-2025-0001', product_status: { known_affected: ['A'], fixed: ['A'] } },
      { cve: 'CVE-2025-0001', product_status: { fixed: ['A'] } },
    ] }
    const r = ids(doc)
    expect(r).toContain('6.1.6')
    expect(r).toContain('6.1.23')
  })
  it('6.1.35 / 6.1.36 対策の組み合わせ', () => {
    const tree = { branches: [{ category: 'vendor', name: 'v', product: { name: 'a', product_id: 'A' } }] }
    const doc = { product_tree: tree, vulnerabilities: [{ cve: 'CVE-2025-0001',
      product_status: { fixed: ['A'] },
      remediations: [{ category: 'vendor_fix', details: 'x', product_ids: ['A'] }, { category: 'none_available', details: 'y', product_ids: ['A'] }] }] }
    const r = ids(doc)
    expect(r).toContain('6.1.35')
    expect(r).toContain('6.1.36')
  })
  it('6.1.37 日時形式と 6.1.11 CWE', () => {
    const doc = { document: { tracking: { initial_release_date: '2025-01-01', current_release_date: '2025-01-01T00:00:00Z', revision_history: [] } },
      vulnerabilities: [{ cve: 'CVE-2025-0001', cwes: [{ id: 'CWE-079', name: 'x', version: '4' }], product_status: { under_investigation: [] } }] }
    const r = ids(doc)
    expect(r).toContain('6.1.37')
    expect(r).toContain('6.1.11')
  })
  it('VEX: 影響なしの根拠と対策が必要（推測して補わない）', () => {
    const f = { ...emptyVexForm(), summary: 'Status of our products.', cve: 'CVE-2025-0001', publisherName: 'P', publisherNamespace: 'https://e.example', advisoryId: 'V-1',
      products: [
        { id: 'P1', name: 'A', version: '1', status: 'known_not_affected' as const, justification: '' as const },
        { id: 'P2', name: 'B', version: '1', status: 'known_affected' as const, justification: '' as const },
      ] }
    const doc = buildCsafVex(f, 'en')
    const r = csafChecks(doc as any, 'en')
    expect(r.some((x) => x.id === '6.1.27.9' && x.text.includes('P1'))).toBe(true)
    expect(r.some((x) => x.id === '6.1.27.10' && x.text.includes('P2'))).toBe(true)
    expect(csafChecks(doc as any, 'ja').some((x) => /影響なし/.test(x.text))).toBe(true)
    const ok = { ...f, products: [{ ...f.products[0], justification: 'vulnerable_code_not_present' as const }] }
    expect(csafChecks(buildCsafVex(ok, 'en') as any, 'en').filter((x) => x.level === 'mandatory')).toEqual([])
  })
  it('壊れた入力でも例外を出さない', () => {
    expect(() => csafChecks({} as any)).not.toThrow()
    expect(() => csafChecks({ vulnerabilities: [null, 1, { product_status: 5 }] } as any)).not.toThrow()
  })
})

describe('CSAF 2.1 への移行', () => {
  it('アドバイザリ出力: $schema / 2.1 / TLP / cwes / metrics', () => {
    const f = { ...emptyForm(), title: 't', advisoryId: 'A-1', publisherName: 'P', publisherNamespace: 'https://e.example', cve: 'CVE-2025-0001',
      products: [{ name: 'App', version: '1.0' }], cwe: 'CWE-79 Cross-site Scripting', cweVersion: '4.17', description: 'd',
      cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }
    const d: any = buildCsaf(f, 'en')
    expect(d.$schema).toBe('https://docs.oasis-open.org/csaf/csaf/v2.1/schema/csaf.json')
    expect(d.document.csaf_version).toBe('2.1')
    expect(d.document.distribution.tlp.label).toBe('CLEAR')
    expect(d.vulnerabilities[0].cwes).toEqual([{ id: 'CWE-79', name: 'Cross-site Scripting', version: '4.17' }])
    expect(d.vulnerabilities[0].cwe).toBeUndefined()
    expect(d.vulnerabilities[0].scores).toBeUndefined()
    expect(d.vulnerabilities[0].metrics[0].content.cvss_v3.baseScore).toBe(9.8)
  })
  it('CWE のバージョンを推測しない（未入力なら cwes を出さず警告する）', () => {
    const f = { ...emptyForm(), cwe: 'CWE-79 XSS', cve: 'CVE-2025-0001', products: [{ name: 'A', version: '1' }] }
    expect((buildCsaf(f, 'en') as any).vulnerabilities[0].cwes).toBeUndefined()
    expect(csafWarnings(f, 'en').some((w) => w.includes('CWE specification version'))).toBe(true)
  })
  it('TLP は既定で CLEAR、不正な値は CLEAR に戻す。選んだ値は出力される', () => {
    const f = { ...emptyForm(), tlp: 'AMBER+STRICT' }
    expect((buildCsaf(f, 'en') as any).document.distribution.tlp.label).toBe('AMBER+STRICT')
    expect((buildCsaf({ ...f, tlp: 'bogus' }, 'en') as any).document.distribution.tlp.label).toBe('CLEAR')
  })
  it('VEX: 2.1 の出力。fixed の vendor_fix は optional_patch にする', () => {
    const f = { ...emptyVexForm(), cve: 'CVE-2025-0001', products: [{ id: 'P1', name: 'A', version: '2', status: 'fixed' as const, justification: '' as const, actionCategory: 'vendor_fix' as const, detail: 'Update to 2' }] }
    const d: any = buildCsafVex(f, 'en')
    expect(d.document.csaf_version).toBe('2.1')
    expect(d.vulnerabilities[0].remediations[0].category).toBe('optional_patch')
    expect(csafChecks(d, 'en').some((x) => x.id === '6.1.36')).toBe(false)
  })
  it('6.1.27.x: 脆弱性ノート・ID・product_tree が無ければ指摘する', () => {
    const doc = { document: { category: 'csaf_security_advisory' }, vulnerabilities: [{ product_status: { known_affected: ['A'] } }] }
    const r = ids(doc)
    expect(r).toContain('6.1.27.4')
    expect(r).toContain('6.1.27.5')
    expect(r).toContain('6.1.27.8')
  })
})

import { buildSpdx, spdxDateTime, spdxChecks, spdxAmbiguities, spdxLimits } from '../src/lib/spdx'

describe('SPDX 3.0.1 出力', () => {
  const graphOf = (d: any) => d['@graph'] as any[]
  it('文書の骨格：@context、CreationInfo、SpdxDocument、Sbom', () => {
    const d: any = buildSpdx(demoSbomForm('en'))
    expect(d['@context']).toBe('https://spdx.org/rdf/3.0.1/spdx-context.jsonld')
    const g = graphOf(d)
    const ci = g.find((x) => x.type === 'CreationInfo')
    expect(ci.specVersion).toBe('3.0.1')
    expect(ci.created).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
    expect(ci.createdBy.length).toBeGreaterThan(0)
    expect(g.filter((x) => x.type === 'SpdxDocument')).toHaveLength(1)
    expect(g.filter((x) => x.type === 'software_Sbom')).toHaveLength(1)
  })
  it('すべての要素に spdxId と creationInfo があり、参照先がすべて存在する', () => {
    const g = graphOf(buildSpdx(demoSbomForm('en')))
    const ids = new Set(g.map((x) => x.spdxId ?? x['@id']))
    g.filter((x) => x.type !== 'CreationInfo').forEach((x) => {
      expect(x.spdxId).toBeTruthy()
      expect(x.creationInfo).toBe('_:creationinfo')
    })
    g.filter((x) => x.type === 'Relationship').forEach((r) => {
      expect(ids.has(r.from)).toBe(true)
      expect(r.to.length).toBeGreaterThan(0)
      r.to.forEach((t: string) => expect(ids.has(t)).toBe(true))
    })
    const sbom = g.find((x) => x.type === 'software_Sbom')
    sbom.element.forEach((t: string) => expect(ids.has(t)).toBe(true))
  })
  it('依存は書かれた分だけ。入力に無ければ Relationship を作らない', () => {
    const f = demoSbomForm('en')
    f.components.forEach((c) => { c.direct = false; c.dependsOn = [] })
    const rels = graphOf(buildSpdx(f)).filter((x) => x.type === 'Relationship' && x.relationshipType === 'dependsOn')
    expect(rels).toHaveLength(0)
    const demo = graphOf(buildSpdx(demoSbomForm('en'))).filter((x) => x.relationshipType === 'dependsOn')
    expect(demo.length).toBeGreaterThan(0)
    demo.forEach((r) => expect(r.completeness).toBeUndefined())
  })
  it('ハッシュとライセンスは入力どおり。未確認のライセンスは式にしない', () => {
    const f = { ...emptySbomForm(), appName: 'P', author: 'Org' }
    const a = { ...newComponent(), name: 'a', version: '1', license: 'MIT', hashAlg: 'SHA-256' as const, hashValue: 'AB'.repeat(32) }
    const b = { ...newComponent(), name: 'b', version: '1', license: 'Some Custom Terms' }
    f.components = [a, b]
    const g = graphOf(buildSpdx(f))
    const pa = g.find((x) => x.name === 'a')
    expect(pa.verifiedUsing).toEqual([{ type: 'Hash', algorithm: 'sha256', hashValue: 'ab'.repeat(32) }])
    const exprs = g.filter((x) => x.type === 'simplelicensing_LicenseExpression').map((x) => x.simplelicensing_licenseExpression)
    expect(exprs).toEqual(['MIT'])
    expect(g.find((x) => x.name === 'b').verifiedUsing).toBeUndefined()
    expect(spdxChecks(f, 'en').some((c) => c.id === 'license')).toBe(true)
  })
  it('作成者が空なら createdBy は Secriptorium だけ（人や組織を作らない）', () => {
    const f = { ...emptySbomForm(), appName: 'P' }
    const g = graphOf(buildSpdx(f))
    const ci = g.find((x) => x.type === 'CreationInfo')
    expect(g.find((x) => x.spdxId === ci.createdBy[0]).type).toBe('SoftwareAgent')
    expect(g.some((x) => x.type === 'Organization' || x.type === 'Person')).toBe(false)
  })
  it('日時の形式、決定的な出力、注意書きの両言語', () => {
    expect(spdxDateTime('2026-01-02T03:04:05.678+09:00')).toBe('2026-01-01T18:04:05Z')
    expect(spdxDateTime('bogus')).toBe('')
    const f = demoSbomForm('en')
    expect(JSON.stringify(buildSpdx(f))).toBe(JSON.stringify(buildSpdx(f)))
    expect(spdxAmbiguities('ja').length).toBe(spdxAmbiguities('en').length)
    expect(spdxLimits('ja').length).toBe(spdxLimits('en').length)
  })
})

import { parseCvss4, buildVector4, cvss4Score, cvss4MacroVector, severity4, cvss4Summary, METRICS4, DEFAULT_METRICS4 } from '../src/lib/cvss4'
import { cvssSummary } from '../src/lib/cvss'

describe('CVSS v4.0（FIRST の公式計算コードの移植）', () => {
  // Expected values come from running FIRST's reference JavaScript (cvss_score.js) on each vector.
  const known: [string, number][] = [
    ['AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N', 9.3],
    ['AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H', 10],
    ['AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:N/SC:N/SI:N/SA:N', 0],
    ['AV:L/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N', 8.5],
    ['AV:N/AC:L/AT:N/PR:N/UI:P/VC:L/VI:L/VA:N/SC:N/SI:N/SA:N', 5.3],
    ['AV:P/AC:H/AT:P/PR:H/UI:A/VC:L/VI:L/VA:L/SC:L/SI:L/SA:L', 1],
    ['AV:A/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N', 8.7],
    ['AV:N/AC:H/AT:N/PR:N/UI:N/VC:H/VI:N/VA:N/SC:N/SI:N/SA:N', 8.2],
  ]
  it.each(known)('%s は %s', (v, s) => {
    expect(cvss4Score(parseCvss4('CVSS:4.0/' + v)!)).toBe(s)
  })
  it('深刻度の境界（0.0 / 0.1-3.9 / 4.0-6.9 / 7.0-8.9 / 9.0-10.0）', () => {
    expect([0, 0.1, 3.9, 4, 6.9, 7, 8.9, 9, 10].map(severity4)).toEqual(['NONE', 'LOW', 'LOW', 'MEDIUM', 'MEDIUM', 'HIGH', 'HIGH', 'CRITICAL', 'CRITICAL'])
  })
  it('ベクターの解析：順序・値・項目数が正しいものだけ受け付ける', () => {
    const ok = 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N'
    expect(parseCvss4(ok)).toEqual(DEFAULT_METRICS4)
    expect(buildVector4(parseCvss4(ok)!)).toBe(ok)
    expect(parseCvss4(ok + '/E:A')).toBeNull() // threat metrics are not accepted
    expect(parseCvss4(ok.replace('AV:N', 'AV:X'))).toBeNull()
    expect(parseCvss4(ok.replace('AC:L/AT:N', 'AT:N/AC:L'))).toBeNull()
    expect(parseCvss4(ok.replace('/SA:N', ''))).toBeNull()
    expect(parseCvss4(ok.replace('4.0', '3.1'))).toBeNull()
    expect(buildVector4({ AV: 'N' })).toBe('')
  })
  it('cvssSummary は v4.0 も扱い、v3.x の結果は変わらない', () => {
    expect(cvssSummary('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N')).toEqual({ version: '4.0', score: 9.3, severity: 'CRITICAL' })
    expect(cvssSummary('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')?.score).toBe(9.8)
    expect(cvssSummary('CVSS:4.0/AV:N')).toBeNull()
    expect(cvss4Summary('bogus')).toBeNull()
  })
  it('マクロベクターは6桁で、すべての基本ベクターに点数の表がある', () => {
    expect(cvss4MacroVector(DEFAULT_METRICS4)).toMatch(/^\d{6}$/)
    expect(METRICS4.map((m) => m.code).join('')).toBe('AVACATPRUIVCVIVASCSISA')
  })
  it('CSAF 2.1 のアドバイザリ：v4.0 は cvss_v4 に出力する', () => {
    const f = { ...emptyForm(), title: 't', advisoryId: 'A-1', publisherName: 'P', publisherNamespace: 'https://e.example', cve: 'CVE-2025-0001',
      products: [{ name: 'App', version: '1.0' }], description: 'd', cvssVector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' }
    const d: any = buildCsaf(f, 'en')
    const c = d.vulnerabilities[0].metrics[0].content
    expect(c.cvss_v3).toBeUndefined()
    expect(c.cvss_v4).toEqual({ version: '4.0', vectorString: f.cvssVector, baseScore: 9.3, baseSeverity: 'CRITICAL' })
    expect(csafWarnings(f, 'en').some((w) => w.includes('CVSS'))).toBe(false)
  })
  it('第三者ライセンス：公開用のコピーがルートの文書と同じ', () => {
    const a = readFileSync('THIRD_PARTY_NOTICES.md', 'utf8')
    expect(readFileSync('public/THIRD_PARTY_NOTICES.md', 'utf8')).toBe(a)
    expect(a).toContain('Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors')
    expect(a).toContain('BSD-2-Clause')
    expect(readFileSync('src/lib/cvss4.ts', 'utf8')).toContain('Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors')
    expect(readFileSync('src/lib/cvss4-data.ts', 'utf8')).toContain('SPDX-License-Identifier: BSD-2-Clause')
  })
})

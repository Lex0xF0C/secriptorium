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
  it('CVSS 4.0 は未対応(null)', () => {
    expect(cvssSummary('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N')).toBeNull()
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

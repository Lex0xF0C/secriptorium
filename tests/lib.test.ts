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

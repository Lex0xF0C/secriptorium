import { describe, it, expect } from 'vitest'
import { detectDelimiter, readTable, toExcelCsv, stripBom } from '../src/lib/table'
import { parseComponents, inspectComponents } from '../src/lib/sbom'
import { parseVexProducts, inspectVexProducts } from '../src/lib/vex'

describe('table reading', () => {
  it('detects tab, semicolon and comma', () => {
    expect(detectDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t')
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';')
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',')
  })
  it('keeps a tab file with commas in cells as tab', () => {
    expect(detectDelimiter('Name\tLicense\nx\tMIT, Apache-2.0')).toBe('\t')
  })
  it('strips a UTF-8 BOM', () => {
    expect(stripBom('﻿Name')).toBe('Name')
  })
  it('reads quoted cells with embedded delimiters and line breaks', () => {
    const r = readTable('a;b\n"x;y";"line1\nline2"')
    expect(r.rows[1]).toEqual(['x;y', 'line1\nline2'])
  })
})

describe('Excel round trips: components', () => {
  const want = [['openssl', '3.0.13', 'OpenSSL Project'], ['express', '4.18.2', 'OpenJS']]
  it('tab-separated clipboard text with CRLF', () => {
    const r = parseComponents('Name\tVersion\tSupplier\r\nopenssl\t3.0.13\tOpenSSL Project\r\nexpress\t4.18.2\tOpenJS\r\n', 'en')
    expect(r.components.map((c) => [c.name, c.version, c.supplier])).toEqual(want)
  })
  it('semicolon CSV with UTF-8 BOM (European Excel)', () => {
    const r = parseComponents('﻿Name;Version;Supplier\r\nopenssl;3.0.13;OpenSSL Project\r\nexpress;4.18.2;OpenJS\r\n', 'en')
    expect(r.components.map((c) => [c.name, c.version, c.supplier])).toEqual(want)
  })
  it('comma CSV written by toExcelCsv', () => {
    const csv = toExcelCsv([['Name', 'Version', 'Supplier'], ['openssl', '3.0.13', 'OpenSSL, Inc.']])
    expect(csv.startsWith('﻿')).toBe(true)
    const r = parseComponents(csv, 'en')
    expect(r.components[0].supplier).toBe('OpenSSL, Inc.')
  })
  it('Japanese headers in a semicolon file', () => {
    const r = parseComponents('部品名;バージョン\nfoo;1.0\n', 'ja')
    expect(r.components[0]).toMatchObject({ name: 'foo', version: '1.0' })
  })
  it('explicit mapping overrides the guess and can skip the header', () => {
    const r = parseComponents('Lib\tRel\tOwner\nfoo\t1.0\tACME', 'en', { mapping: ['name', 'version', 'supplier'], hasHeader: true })
    expect(r.components[0]).toMatchObject({ name: 'foo', version: '1.0', supplier: 'ACME' })
  })
  it('inspection reports delimiter, header and preview', () => {
    const i = inspectComponents('﻿Name;Version\nfoo;1')
    expect(i.delimiter).toBe(';')
    expect(i.hasHeader).toBe(true)
    expect(i.mapping).toEqual(['name', 'version'])
    expect(i.rowCount).toBe(1)
  })
})

describe('Excel round trips: VEX products', () => {
  it('semicolon CSV with BOM and header', () => {
    const r = parseVexProducts('﻿Product;Version;Status;Reason\nAcme App;2.1;not affected;vulnerable_code_not_present\nAcme Lib;1.0;fixed;\n', 'en')
    expect(r.products.map((p) => [p.name, p.status])).toEqual([['Acme App', 'known_not_affected'], ['Acme Lib', 'fixed']])
    expect(r.products[0].justification).toBe('vulnerable_code_not_present')
  })
  it('quoted cell with a comma stays in one cell', () => {
    const r = parseVexProducts('Product,Version,Status,Reason,Note\n"Acme, Inc App",1,affected,,"see KB, item 3"', 'en')
    expect(r.products[0].name).toBe('Acme, Inc App')
    expect(r.products[0].detail).toBe('see KB, item 3')
  })
  it('mapping can reorder columns', () => {
    const r = parseVexProducts('affected\tfoo\t1', 'en', { mapping: ['status', 'name', 'version'] })
    expect(r.products[0]).toMatchObject({ name: 'foo', version: '1', status: 'known_affected' })
  })
  it('headerless input is still read by default order', () => {
    expect(inspectVexProducts('foo\t1\taffected').hasHeader).toBe(false)
  })
})

import { cvdPolicyToHtml } from '../src/lib/cvd-policy'
describe('CVD policy HTML export', () => {
  it('escapes user text and keeps structure', () => {
    const h = cvdPolicyToHtml('# Policy <x>\n**Org & Co**\n\n## 1. Intro\n* **Mail**: `a@b.c`\n  - nested', 'en')
    expect(h).toContain('<h1>Policy &lt;x&gt;</h1>')
    expect(h).toContain('<strong>Org &amp; Co</strong>')
    expect(h).toContain('<code>a@b.c</code>')
    expect(h).toContain('<li>nested</li>')
    expect(h).not.toContain('<x>')
    expect(h).toContain('<meta charset="utf-8">')
  })
})

import { defaultCvdProcessForm, generateCvdProcessMarkdown, generateCvdProcessJson, parseCvdProcessJson, cvdProcessWarnings } from '../src/lib/cvd-process'
describe('CVD process tracking', () => {
  const filled = () => {
    const f = defaultCvdProcessForm('en')
    f.cveId = 'CVE-2026-0001'; f.title = 'Auth bypass'; f.receivedDate = '2026-12-01'
    f.phases[0].items[0].completed = true
    f.phases[0].items[0].completedDate = '2026-12-02'
    f.phases[0].items[0].notes = 'mail sent'
    return f
  }
  it('a working copy round-trips', () => {
    const r = parseCvdProcessJson(generateCvdProcessJson(filled()), 'en')
    expect(r.problems).toEqual([])
    expect(r.form?.cveId).toBe('CVE-2026-0001')
    expect(r.form?.phases[0].items[0]).toMatchObject({ completed: true, completedDate: '2026-12-02', notes: 'mail sent' })
  })
  it('rejects files that are not working copies and bad dates', () => {
    expect(parseCvdProcessJson('{"a":1}', 'en').form).toBeNull()
    expect(parseCvdProcessJson('nope', 'en').form).toBeNull()
    const j = JSON.parse(generateCvdProcessJson(filled()))
    j.metadata.receivedDate = '12/01/2026'
    const r = parseCvdProcessJson(JSON.stringify(j), 'en')
    expect(r.form?.receivedDate).toBe('')
    expect(r.problems.length).toBe(1)
  })
  it('report follows the chosen language and shows no date for open steps', () => {
    const f = defaultCvdProcessForm('ja')
    f.phases[0].items[1].completedDate = '2026-12-05' // open step with a stale date
    const md = generateCvdProcessMarkdown(f, 'en')
    expect(md).not.toMatch(/[ぁ-んァ-ン]/)
    expect(md).not.toContain('2026-12-05')
    expect(md).not.toMatch(/[█░]/)
  })
  it('warns when the target date precedes the received date', () => {
    const f = filled(); f.targetReleaseDate = '2026-11-01'
    expect(cvdProcessWarnings(f, 'en').length).toBe(1)
  })
})

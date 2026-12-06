// Validates what the tool writes against official sources. Dev-only dependencies; nothing here ships to the site.
// - CycloneDX 1.6: JSON Schema from @cyclonedx/cyclonedx-library (the CycloneDX project's own schema files).
// - CSAF 2.1: schema and mandatory tests from the BSI Secvisogram validator library (CSAF 2.1 support is marked experimental there).
// - SPDX 3.0.1: validated in CI by tests/validate_spdx.py (official spdx-python-model). This file only writes the samples.
import { describe, it, expect } from 'vitest'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
// @ts-expect-error no types shipped for the validator library's JS modules
import validate from '@secvisogram/csaf-validator-lib/validate.js'
// @ts-expect-error no types
import * as basic from '@secvisogram/csaf-validator-lib/csaf_2_1/basic.js'
import { buildCsaf, type AdvisoryForm } from '../src/lib/advisory'
import { csafChecks } from '../src/lib/csaf-check'
import { buildCsafVex, type VexForm } from '../src/lib/vex'
import { buildSbom, buildVex, buildPurl, demoSbomForm, newComponent } from '../src/lib/sbom'
import { buildSpdx } from '../src/lib/spdx'

const OUT = join(process.cwd(), 'golden-out')
mkdirSync(OUT, { recursive: true })
const save = (name: string, doc: unknown) => writeFileSync(join(OUT, name), JSON.stringify(doc, null, 2))

const schemaDir = join(process.cwd(), 'node_modules/@cyclonedx/cyclonedx-library/res/schema')
const readSchema = (f: string) => JSON.parse(readFileSync(join(schemaDir, f), 'utf8'))

function cdxValidator() {
  const ajv = new Ajv({ strict: false, allErrors: true })
  addFormats(ajv)
  ajv.addFormat('iri-reference', true)
  ajv.addFormat('idn-email', true)
  ajv.addSchema(readSchema('spdx.SNAPSHOT.schema.json'), 'http://cyclonedx.org/schema/spdx.SNAPSHOT.schema.json')
  ajv.addSchema(readSchema('jsf-0.82.SNAPSHOT.schema.json'), 'http://cyclonedx.org/schema/jsf-0.82.SNAPSHOT.schema.json')
  return ajv.compile(readSchema('bom-1.6.SNAPSHOT.schema.json'))
}

const advisory: AdvisoryForm = {
  title: 'Authentication bypass in Example Gateway',
  advisoryId: 'EX-2026-001',
  publisherName: 'Example PSIRT',
  publisherNamespace: 'https://psirt.example.com',
  cve: 'CVE-2026-1234',
  published: '2026-12-01',
  summary: 'An authentication bypass allows remote attackers to access the admin interface.',
  products: [{ name: 'Example Gateway', version: '2.4.0' }, { name: 'Example Gateway', version: '2.4.1' }],
  cwe: 'CWE-287 Improper Authentication',
  cweVersion: '4.17',
  tlp: 'CLEAR',
  description: 'The login handler accepts a crafted request without checking credentials.',
  impact: 'Full administrative access.',
  cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
  fix: 'Update to version 2.4.2.',
  workaround: 'Restrict access to the admin interface to a management network.',
  refs: 'https://psirt.example.com/advisories/EX-2026-001',
  contact: 'psirt@example.com',
}
const advisory4: AdvisoryForm = { ...advisory, advisoryId: 'EX-2026-002', cvssVector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' }

const vexForm: VexForm = {
  cve: 'CVE-2026-1234',
  advisoryId: 'EX-VEX-2026-001',
  publisherName: 'Example PSIRT',
  publisherNamespace: 'https://psirt.example.com',
  published: '2026-12-02',
  summary: 'Impact of CVE-2026-1234 on the product portfolio.',
  products: [
    { name: 'Example Gateway', version: '2.4.1', status: 'known_affected', justification: '', actionCategory: 'mitigation', detail: 'Restrict the admin interface to a management network; fixed in 2.4.2.' },
    { name: 'Example Gateway', version: '2.4.2', status: 'fixed', justification: '', actionCategory: 'vendor_fix', detail: '' },
    { name: 'Example Sensor', version: '1.0', status: 'known_not_affected', justification: 'vulnerable_code_not_present', detail: 'The login handler is not included.' },
    { name: 'Example Hub', version: '3.1', status: 'under_investigation', justification: '', detail: '' },
  ],
  refs: '',
  contact: '',
  tlp: 'CLEAR',
}

async function csafResult(doc: unknown) {
  const tests = [basic.csaf_2_1_strict, ...Object.entries(basic).filter(([k]) => k.startsWith('mandatoryTest_')).map(([, v]) => v)]
  const r = await validate(tests, doc)
  const failed = (r.tests as any[]).filter((t) => !t.isValid).map((t) => ({ name: t.name, errors: t.errors }))
  return { isValid: r.isValid as boolean, failed }
}

describe('CSAF 2.1 output against the Secvisogram schema and mandatory tests', () => {
  it('advisory with CVSS v3.1', async () => {
    const doc = buildCsaf(advisory, 'en'); save('advisory-v31.csaf.json', doc)
    const r = await csafResult(doc)
    expect(r.failed).toEqual([])
  })
  it('advisory with CVSS v4.0', async () => {
    const doc = buildCsaf(advisory4, 'en'); save('advisory-v40.csaf.json', doc)
    expect((await csafResult(doc)).failed).toEqual([])
  })
  it('VEX document', async () => {
    const doc = buildCsafVex(vexForm, 'en'); save('vex.csaf.json', doc)
    expect((await csafResult(doc)).failed).toEqual([])
  })
})

describe('own checks agree with the official mandatory tests', () => {
  it('known_affected without a remediation is flagged by both', async () => {
    const bad = buildCsafVex({ ...vexForm, products: [{ name: 'Example Gateway', version: '2.4.1', status: 'known_affected', justification: '', actionCategory: 'impact', detail: '' }] }, 'en')
    const official = (await csafResult(bad)).failed.map((f) => f.name)
    expect(official).toContain('mandatoryTest_6_1_27_10')
    expect(csafChecks(bad, 'en').map((c) => c.id)).toContain('6.1.27.10')
  })
})

// A fuller sample: hash, CPE, an SPDX expression, an npm package with a purl, and a dependency.
function richForm() {
  const f = demoSbomForm('en')
  const a = newComponent({ name: 'express', version: '4.18.2', supplier: 'OpenJS Foundation', ecosystem: 'npm', type: 'framework', license: 'MIT OR Apache-2.0', hashAlg: 'SHA-256', hashValue: 'a'.repeat(64), cpe: 'cpe:2.3:a:openjsf:express:4.18.2:*:*:*:*:node.js:*:*', direct: true })
  const b = newComponent({ name: 'body-parser', version: '1.20.1', supplier: 'expressjs', ecosystem: 'npm', type: 'library', license: 'MIT', hashAlg: 'SHA-256', hashValue: 'b'.repeat(64) })
  a.dependsOn = [b.id]
  return { ...f, components: [a, b, ...f.components], statements: [] }
}

describe('CycloneDX 1.6 output against the official JSON Schema', () => {
  const v = cdxValidator()
  const check = (doc: unknown) => { v(doc); return v.errors ?? [] }
  it('SBOM from the demo data', () => {
    const doc = buildSbom(demoSbomForm('en')); save('demo.cdx.json', doc)
    expect(check(doc)).toEqual([])
  })
  it('VEX from the demo data', () => {
    const doc = buildVex(demoSbomForm('en')); save('demo.vex.cdx.json', doc)
    expect(check(doc)).toEqual([])
  })
  it('SBOM with hash, CPE, license expression and dependency', () => {
    const doc = buildSbom(richForm()); save('rich.cdx.json', doc)
    expect(check(doc)).toEqual([])
  })
  it('Japanese demo data', () => {
    expect(check(buildSbom(demoSbomForm('ja')))).toEqual([])
  })
  it('purl helper stays usable', () => {
    expect(buildPurl({ name: 'express', version: '4.18.2', ecosystem: 'npm' })).toBe('pkg:npm/express@4.18.2')
  })
})

describe('SPDX 3.0.1 samples (validated by tests/validate_spdx.py in CI)', () => {
  it('writes the sample', () => {
    const doc = buildSpdx(demoSbomForm('en')); save('demo.spdx3.json', doc)
    expect(doc).toBeTruthy()
  })
  it('writes the fuller sample', () => {
    save('rich.spdx3.json', buildSpdx(richForm()))
  })
})

// CVSS v4.0 base score calculation and vector handling.
//
// The scoring algorithm (macro vector, severity distances, mean distance) is a TypeScript port of
// the FIRST.Org reference calculator, https://github.com/FIRSTdotorg/cvss-v4-calculator
// (cvss_score.js, with the data tables in cvss4-data.ts).
//
//   Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors
//   SPDX-License-Identifier: BSD-2-Clause
//
// The full BSD-2-Clause license text is reproduced in THIRD_PARTY_NOTICES.md and must stay with this
// file when it is redistributed. CVSS is owned and managed by FIRST.Org, Inc. and used here under its
// terms. Specification: https://www.first.org/cvss/v4.0/specification-document
//
// Scope: Base metrics only (CVSS-B). Threat, Environmental and Supplemental metrics are not accepted:
// a vector that carries them is rejected rather than silently scored as a base score.
// Pure TypeScript, no Vue.

import { CVSS4_LOOKUP, CVSS4_MAX_COMPOSED, CVSS4_MAX_SEVERITY } from './cvss4-data'

export type Metrics4 = Record<string, string>

export interface Metric4Def {
  code: string
  options: string[] // allowed value codes, in display order
}

/** The eleven base metrics of CVSS v4.0, in vector order, with their allowed values. */
export const METRICS4: Metric4Def[] = [
  { code: 'AV', options: ['N', 'A', 'L', 'P'] },
  { code: 'AC', options: ['L', 'H'] },
  { code: 'AT', options: ['N', 'P'] },
  { code: 'PR', options: ['N', 'L', 'H'] },
  { code: 'UI', options: ['N', 'P', 'A'] },
  { code: 'VC', options: ['H', 'L', 'N'] },
  { code: 'VI', options: ['H', 'L', 'N'] },
  { code: 'VA', options: ['H', 'L', 'N'] },
  { code: 'SC', options: ['H', 'L', 'N'] },
  { code: 'SI', options: ['H', 'L', 'N'] },
  { code: 'SA', options: ['H', 'L', 'N'] },
]

const ORDER4 = METRICS4.map((m) => m.code)
const ALLOWED4: Record<string, string> = Object.fromEntries(METRICS4.map((m) => [m.code, m.options.join('')]))

export const DEFAULT_METRICS4: Metrics4 = {
  AV: 'N', AC: 'L', AT: 'N', PR: 'N', UI: 'N', VC: 'H', VI: 'H', VA: 'H', SC: 'N', SI: 'N', SA: 'N',
}

/** Parses a CVSS:4.0 vector that has exactly the eleven base metrics, in order. Anything else gives null. */
export function parseCvss4(vector: string): Metrics4 | null {
  const parts = vector.trim().split('/')
  if (parts[0] !== 'CVSS:4.0' || parts.length !== ORDER4.length + 1) return null
  const metrics: Metrics4 = {}
  for (let i = 0; i < ORDER4.length; i++) {
    const [k, v] = parts[i + 1].split(':')
    if (k !== ORDER4[i] || !v || v.length !== 1 || !ALLOWED4[k].includes(v)) return null
    metrics[k] = v
  }
  return metrics
}

export function buildVector4(metrics: Metrics4): string {
  if (!ORDER4.every((k) => metrics[k])) return ''
  return 'CVSS:4.0/' + ORDER4.map((k) => `${k}:${metrics[k]}`).join('/')
}

// ---- Port of the FIRST.Org reference calculator -------------------------------------------

type Sel = Record<string, string>

// Base-only input: the Threat and Environmental metrics take their "not defined" values, which the
// reference calculator scores as the worst case (E:A, CR/IR/AR:H), exactly as in a base score.
function selection(metrics: Metrics4): Sel {
  return { ...metrics, E: 'X', CR: 'X', IR: 'X', AR: 'X' }
}

function m(sel: Sel, metric: string): string {
  const selected = sel[metric]
  if (metric === 'E' && selected === 'X') return 'A'
  if ((metric === 'CR' || metric === 'IR' || metric === 'AR') && selected === 'X') return 'H'
  if (Object.keys(sel).includes('M' + metric)) {
    const modified = sel['M' + metric]
    if (modified !== 'X') return modified
  }
  return selected
}

function macroVector(sel: Sel): string {
  let eq1: string
  if (m(sel, 'AV') === 'N' && m(sel, 'PR') === 'N' && m(sel, 'UI') === 'N') eq1 = '0'
  else if (
    (m(sel, 'AV') === 'N' || m(sel, 'PR') === 'N' || m(sel, 'UI') === 'N') &&
    !(m(sel, 'AV') === 'N' && m(sel, 'PR') === 'N' && m(sel, 'UI') === 'N') &&
    !(m(sel, 'AV') === 'P')
  ) eq1 = '1'
  else eq1 = '2'

  const eq2 = m(sel, 'AC') === 'L' && m(sel, 'AT') === 'N' ? '0' : '1'

  let eq3: string
  if (m(sel, 'VC') === 'H' && m(sel, 'VI') === 'H') eq3 = '0'
  else if (m(sel, 'VC') === 'H' || m(sel, 'VI') === 'H' || m(sel, 'VA') === 'H') eq3 = '1'
  else eq3 = '2'

  let eq4: string
  if (m(sel, 'MSI') === 'S' || m(sel, 'MSA') === 'S') eq4 = '0'
  else if (m(sel, 'SC') === 'H' || m(sel, 'SI') === 'H' || m(sel, 'SA') === 'H') eq4 = '1'
  else eq4 = '2'

  const e = m(sel, 'E')
  const eq5 = e === 'A' ? '0' : e === 'P' ? '1' : '2'

  const eq6 =
    (m(sel, 'CR') === 'H' && m(sel, 'VC') === 'H') ||
    (m(sel, 'IR') === 'H' && m(sel, 'VI') === 'H') ||
    (m(sel, 'AR') === 'H' && m(sel, 'VA') === 'H')
      ? '0'
      : '1'

  return eq1 + eq2 + eq3 + eq4 + eq5 + eq6
}

const AV_LEVELS: Record<string, number> = { N: 0.0, A: 0.1, L: 0.2, P: 0.3 }
const PR_LEVELS: Record<string, number> = { N: 0.0, L: 0.1, H: 0.2 }
const UI_LEVELS: Record<string, number> = { N: 0.0, P: 0.1, A: 0.2 }
const AC_LEVELS: Record<string, number> = { L: 0.0, H: 0.1 }
const AT_LEVELS: Record<string, number> = { N: 0.0, P: 0.1 }
const VCIA_LEVELS: Record<string, number> = { H: 0.0, L: 0.1, N: 0.2 }
const SC_LEVELS: Record<string, number> = { H: 0.1, L: 0.2, N: 0.3 }
const SIA_LEVELS: Record<string, number> = { S: 0.0, H: 0.1, L: 0.2, N: 0.3 }
const REQ_LEVELS: Record<string, number> = { H: 0.0, M: 0.1, L: 0.2 }

function extractValueMetric(metric: string, str: string): string {
  const extracted = str.slice(str.indexOf(metric) + metric.length + 1)
  return extracted.indexOf('/') > 0 ? extracted.substring(0, extracted.indexOf('/')) : extracted
}

function getEQMaxes(mv: string, eq: number): readonly string[] {
  const table = CVSS4_MAX_COMPOSED[('eq' + eq) as 'eq1' | 'eq2' | 'eq4' | 'eq5'] as unknown as Record<string, readonly string[]>
  return table[mv[eq - 1]]
}

function score(sel: Sel, mv: string): number {
  const lookup = CVSS4_LOOKUP
  const at = (k: string) => (k in lookup ? lookup[k] : NaN)

  // Exception for no impact on system (shortcut)
  if (['VC', 'VI', 'VA', 'SC', 'SI', 'SA'].every((metric) => m(sel, metric) === 'N')) return 0.0

  let value = at(mv)

  const eq1 = parseInt(mv[0])
  const eq2 = parseInt(mv[1])
  const eq3 = parseInt(mv[2])
  const eq4 = parseInt(mv[3])
  const eq5 = parseInt(mv[4])
  const eq6 = parseInt(mv[5])
  const mk = (...d: number[]) => d.join('')

  const eq1Next = mk(eq1 + 1, eq2, eq3, eq4, eq5, eq6)
  const eq2Next = mk(eq1, eq2 + 1, eq3, eq4, eq5, eq6)

  // eq3 and eq6 are related
  let scoreEq3Eq6Next: number
  if (eq3 === 1 && eq6 === 1) scoreEq3Eq6Next = at(mk(eq1, eq2, eq3 + 1, eq4, eq5, eq6))
  else if (eq3 === 0 && eq6 === 1) scoreEq3Eq6Next = at(mk(eq1, eq2, eq3 + 1, eq4, eq5, eq6))
  else if (eq3 === 1 && eq6 === 0) scoreEq3Eq6Next = at(mk(eq1, eq2, eq3, eq4, eq5, eq6 + 1))
  else if (eq3 === 0 && eq6 === 0) {
    const left = at(mk(eq1, eq2, eq3, eq4, eq5, eq6 + 1))
    const right = at(mk(eq1, eq2, eq3 + 1, eq4, eq5, eq6))
    scoreEq3Eq6Next = left > right ? left : right
  } else scoreEq3Eq6Next = at(mk(eq1, eq2, eq3 + 1, eq4, eq5, eq6 + 1))

  const scoreEq1Next = at(eq1Next)
  const scoreEq2Next = at(eq2Next)
  const scoreEq4Next = at(mk(eq1, eq2, eq3, eq4 + 1, eq5, eq6))
  const scoreEq5Next = at(mk(eq1, eq2, eq3, eq4, eq5 + 1, eq6))

  // Severity distance of the vector from the highest-severity vectors of its MacroVector
  const eq1Maxes = getEQMaxes(mv, 1)
  const eq2Maxes = getEQMaxes(mv, 2)
  const eq3Table = CVSS4_MAX_COMPOSED.eq3 as unknown as Record<string, Record<string, readonly string[]>>
  const eq3Eq6Maxes = eq3Table[mv[2]][mv[5]]
  const eq4Maxes = getEQMaxes(mv, 4)
  const eq5Maxes = getEQMaxes(mv, 5)

  const maxVectors: string[] = []
  for (const a of eq1Maxes) for (const b of eq2Maxes) for (const c of eq3Eq6Maxes) for (const d of eq4Maxes) for (const e of eq5Maxes) {
    maxVectors.push(a + b + c + d + e)
  }

  let dAV = 0, dPR = 0, dUI = 0, dAC = 0, dAT = 0, dVC = 0, dVI = 0, dVA = 0, dSC = 0, dSI = 0, dSA = 0, dCR = 0, dIR = 0, dAR = 0
  for (const maxVector of maxVectors) {
    dAV = AV_LEVELS[m(sel, 'AV')] - AV_LEVELS[extractValueMetric('AV', maxVector)]
    dPR = PR_LEVELS[m(sel, 'PR')] - PR_LEVELS[extractValueMetric('PR', maxVector)]
    dUI = UI_LEVELS[m(sel, 'UI')] - UI_LEVELS[extractValueMetric('UI', maxVector)]
    dAC = AC_LEVELS[m(sel, 'AC')] - AC_LEVELS[extractValueMetric('AC', maxVector)]
    dAT = AT_LEVELS[m(sel, 'AT')] - AT_LEVELS[extractValueMetric('AT', maxVector)]
    dVC = VCIA_LEVELS[m(sel, 'VC')] - VCIA_LEVELS[extractValueMetric('VC', maxVector)]
    dVI = VCIA_LEVELS[m(sel, 'VI')] - VCIA_LEVELS[extractValueMetric('VI', maxVector)]
    dVA = VCIA_LEVELS[m(sel, 'VA')] - VCIA_LEVELS[extractValueMetric('VA', maxVector)]
    dSC = SC_LEVELS[m(sel, 'SC')] - SC_LEVELS[extractValueMetric('SC', maxVector)]
    dSI = SIA_LEVELS[m(sel, 'SI')] - SIA_LEVELS[extractValueMetric('SI', maxVector)]
    dSA = SIA_LEVELS[m(sel, 'SA')] - SIA_LEVELS[extractValueMetric('SA', maxVector)]
    dCR = REQ_LEVELS[m(sel, 'CR')] - REQ_LEVELS[extractValueMetric('CR', maxVector)]
    dIR = REQ_LEVELS[m(sel, 'IR')] - REQ_LEVELS[extractValueMetric('IR', maxVector)]
    dAR = REQ_LEVELS[m(sel, 'AR')] - REQ_LEVELS[extractValueMetric('AR', maxVector)]
    // if any is less than zero this is not the right max
    if ([dAV, dPR, dUI, dAC, dAT, dVC, dVI, dVA, dSC, dSI, dSA, dCR, dIR, dAR].some((x) => x < 0)) continue
    break
  }

  const curEq1 = dAV + dPR + dUI
  const curEq2 = dAC + dAT
  const curEq3Eq6 = dVC + dVI + dVA + dCR + dIR + dAR
  const curEq4 = dSC + dSI + dSA

  const step = 0.1
  const avail1 = value - scoreEq1Next
  const avail2 = value - scoreEq2Next
  const avail3 = value - scoreEq3Eq6Next
  const avail4 = value - scoreEq4Next
  const avail5 = value - scoreEq5Next

  let nExistingLower = 0
  let n1 = 0, n2 = 0, n3 = 0, n4 = 0, n5 = 0

  const maxSev1 = (CVSS4_MAX_SEVERITY.eq1 as Record<number, number>)[eq1] * step
  const maxSev2 = (CVSS4_MAX_SEVERITY.eq2 as Record<number, number>)[eq2] * step
  const maxSev3 = (CVSS4_MAX_SEVERITY.eq3eq6 as unknown as Record<number, Record<number, number>>)[eq3][eq6] * step
  const maxSev4 = (CVSS4_MAX_SEVERITY.eq4 as Record<number, number>)[eq4] * step

  if (!Number.isNaN(avail1)) { nExistingLower++; n1 = avail1 * (curEq1 / maxSev1) }
  if (!Number.isNaN(avail2)) { nExistingLower++; n2 = avail2 * (curEq2 / maxSev2) }
  if (!Number.isNaN(avail3)) { nExistingLower++; n3 = avail3 * (curEq3Eq6 / maxSev3) }
  if (!Number.isNaN(avail4)) { nExistingLower++; n4 = avail4 * (curEq4 / maxSev4) }
  if (!Number.isNaN(avail5)) { nExistingLower++; n5 = avail5 * 0 } // for EQ5 the percentage is always 0

  const meanDistance = nExistingLower === 0 ? 0 : (n1 + n2 + n3 + n4 + n5) / nExistingLower

  value -= meanDistance
  if (value < 0) value = 0.0
  if (value > 10) value = 10.0
  return Math.round(value * 10) / 10
}

/** CVSS v4.0 base score (CVSS-B), 0.0 to 10.0, from a full set of base metrics. */
export function cvss4Score(metrics: Metrics4): number {
  const sel = selection(metrics)
  return score(sel, macroVector(sel))
}

/** The macro vector (six equivalence-class digits) of a base vector. Exposed for tests. */
export function cvss4MacroVector(metrics: Metrics4): string {
  return macroVector(selection(metrics))
}

export type Severity4 = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

/** Qualitative rating of CVSS v4.0: None 0.0, Low 0.1-3.9, Medium 4.0-6.9, High 7.0-8.9, Critical 9.0-10.0. */
export function severity4(s: number): Severity4 {
  if (s === 0) return 'NONE'
  if (s < 4) return 'LOW'
  if (s < 7) return 'MEDIUM'
  if (s < 9) return 'HIGH'
  return 'CRITICAL'
}

export function cvss4Summary(vector: string): { version: '4.0'; score: number; severity: Severity4 } | null {
  const mt = parseCvss4(vector)
  if (!mt) return null
  const s = cvss4Score(mt)
  return { version: '4.0', score: s, severity: severity4(s) }
}

// Small, dependency-free helpers for the SBOM minimum-element fields
// (hashes, licenses, CPE, generation context). No Vue imports.
//
// Limits of a browser-only tool, stated here on purpose:
// - The SPDX license list below is a SMALL built-in subset, not the full official list.
//   An identifier that is not in it is NOT necessarily wrong; it is reported as "unverified".
// - Hash values are only checked for hex form and length per algorithm. The tool never reads
//   or hashes any artifact itself, so it cannot confirm that a hash matches a real file.

// ---- Hashes ----------------------------------------------------------------

// CycloneDX 1.6 hash algorithm names and the expected hex length of the value.
export const HASH_ALGS = {
  'SHA-256': 64,
  'SHA-384': 96,
  'SHA-512': 128,
  'SHA3-256': 64,
  'SHA3-384': 96,
  'SHA3-512': 128,
  BLAKE3: 64,
  'SHA-1': 40,
  MD5: 32,
} as const
export type HashAlg = keyof typeof HASH_ALGS

/**
 * Algorithms flagged for a second look: weak (MD5, SHA-1) or not on NIST's approved hash list (BLAKE3).
 * The CISA 2026 document asks for an algorithm "approved by a relevant authority, such as NIST".
 * They are accepted, never rejected.
 */
export const WEAK_HASH_ALGS: readonly HashAlg[] = ['SHA-1', 'MD5', 'BLAKE3']

export function isHashAlg(s: string): s is HashAlg {
  return Object.prototype.hasOwnProperty.call(HASH_ALGS, s)
}

/** Reads an algorithm name written in a loose way ("sha256", "SHA 256", "sha-256"). */
export function normalizeHashAlg(raw: string): HashAlg | '' {
  const k = raw.normalize('NFKC').trim().toUpperCase().replace(/[\s_]/g, '')
  if (!k) return ''
  const table: Record<string, HashAlg> = {
    'SHA256': 'SHA-256', 'SHA-256': 'SHA-256', 'SHA384': 'SHA-384', 'SHA-384': 'SHA-384',
    'SHA512': 'SHA-512', 'SHA-512': 'SHA-512', 'SHA3-256': 'SHA3-256', 'SHA3256': 'SHA3-256',
    'SHA3-384': 'SHA3-384', 'SHA3384': 'SHA3-384', 'SHA3-512': 'SHA3-512', 'SHA3512': 'SHA3-512',
    'BLAKE3': 'BLAKE3', 'SHA1': 'SHA-1', 'SHA-1': 'SHA-1', 'MD5': 'MD5',
  }
  return table[k] ?? ''
}

export type HashProblem = 'none' | 'bad-hex' | 'bad-length' | 'weak'

/** Form check of a hash value: hex only and the right length for the algorithm. */
export function checkHash(alg: HashAlg | '', value: string): HashProblem {
  const v = value.trim()
  if (!alg || !v) return 'none'
  if (!/^[0-9a-fA-F]+$/.test(v)) return 'bad-hex'
  if (v.length !== HASH_ALGS[alg]) return 'bad-length'
  return WEAK_HASH_ALGS.includes(alg) ? 'weak' : 'none'
}

// ---- Licenses --------------------------------------------------------------

// A small subset of commonly used SPDX license identifiers (NOT the full list).
export const COMMON_SPDX_IDS: readonly string[] = [
  '0BSD', 'AGPL-3.0-only', 'AGPL-3.0-or-later', 'Apache-2.0', 'Artistic-2.0', 'BSD-1-Clause',
  'BSD-2-Clause', 'BSD-3-Clause', 'BSL-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC0-1.0', 'CDDL-1.0',
  'EPL-1.0', 'EPL-2.0', 'GPL-2.0-only', 'GPL-2.0-or-later', 'GPL-3.0-only', 'GPL-3.0-or-later',
  'ISC', 'LGPL-2.1-only', 'LGPL-2.1-or-later', 'LGPL-3.0-only', 'LGPL-3.0-or-later', 'MIT',
  'MIT-0', 'MPL-2.0', 'OpenSSL', 'PostgreSQL', 'Python-2.0', 'Unlicense', 'Zlib', 'curl',
  'BlueOak-1.0.0', 'OFL-1.1', 'WTFPL', 'Libpng', 'IJG', 'BSD-4-Clause', 'Beerware',
]
const SPDX_LOWER = new Map(COMMON_SPDX_IDS.map((id) => [id.toLowerCase(), id]))

export type LicenseKind = 'none' | 'id' | 'expression' | 'unverified'

export interface LicenseResolved {
  kind: LicenseKind
  value: string // canonical id / expression / the text as typed
}

/**
 * Classifies a license entry:
 * - a known common SPDX id (case is normalized)            -> kind "id"
 * - an expression using AND / OR / WITH of known ids        -> kind "expression"
 * - anything else (could still be a valid SPDX id)          -> kind "unverified"
 * Never invents a license: empty stays "none".
 */
export function resolveLicense(raw: string): LicenseResolved {
  const v = raw.normalize('NFKC').trim()
  if (!v) return { kind: 'none', value: '' }
  const direct = SPDX_LOWER.get(v.toLowerCase())
  if (direct) return { kind: 'id', value: direct }
  const parts = v.replace(/[()]/g, ' ').split(/\s+/).filter(Boolean)
  const ops = new Set(['AND', 'OR', 'WITH'])
  if (parts.length > 1 && parts.some((p) => ops.has(p.toUpperCase()))) {
    const canon = parts.map((p) => (ops.has(p.toUpperCase()) ? p.toUpperCase() : SPDX_LOWER.get(p.toLowerCase()) ?? p))
    const allKnown = parts.every((p) => ops.has(p.toUpperCase()) || SPDX_LOWER.has(p.toLowerCase()))
    return { kind: allKnown ? 'expression' : 'unverified', value: canon.join(' ') }
  }
  return { kind: 'unverified', value: v }
}

// ---- CPE -------------------------------------------------------------------

/** Loose form check of a CPE name (2.3 formatted string or 2.2 URI). */
export function isCpe(s: string): boolean {
  const v = s.trim()
  return /^cpe:2\.3:[aho*\-](?::[^:\s]*){10}$/i.test(v) || /^cpe:\/[aho]:[^\s]*$/i.test(v)
}

// ---- Generation context ----------------------------------------------------

// The 2026 CISA document names "before build", "build" and "after build" as general references
// and also accepts more specific lifecycle identifiers (which this tool does not offer).
export const GENERATION_CONTEXTS = ['before_build', 'build', 'after_build'] as const
export type GenerationContext = (typeof GENERATION_CONTEXTS)[number]

/** CycloneDX 1.5+ `metadata.lifecycles[].phase` values. */
export const CDX_PHASE: Record<GenerationContext, string> = {
  before_build: 'pre-build',
  build: 'build',
  after_build: 'post-build',
}

// ---- Gaps ("unknown" vs "withheld") ----------------------------------------

export const GAP_FIELDS = ['version', 'producer', 'identifier', 'hash', 'license'] as const
export type GapField = (typeof GAP_FIELDS)[number]
export type GapKind = 'unknown' | 'withheld'

// ---- Timestamp --------------------------------------------------------------

/** RFC 3339 form (a valid RFC 9557 timestamp without the optional suffix). */
export function isRfc3339(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i.test(s.trim()) && !Number.isNaN(Date.parse(s))
}

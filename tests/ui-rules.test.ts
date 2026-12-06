// Rules from docs/STYLE.md that can be checked from the source files.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { I18N_EN } from '../src/lib/i18n-en'
import { I18N_JA } from '../src/lib/i18n-ja'

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
const files = walk('src')
const vue = files.filter((f) => f.endsWith('.vue'))
const css = files.filter((f) => f.endsWith('.css'))
const read = (f: string) => readFileSync(f, 'utf8')
const styleFiles = [...vue, ...css.filter((f) => !f.endsWith('tokens.css'))]

describe('Style guide rules', () => {
  it('colours come from tokens: no hex colours outside styles/tokens.css', () => {
    const bad = styleFiles.filter((f) => /#[0-9a-fA-F]{3,8}\b/.test(read(f).replace(/&#\d+;/g, '')))
    expect(bad).toEqual([])
  })

  it('every var(--x) is defined, in tokens.css or in the same file', () => {
    const tokens = read('src/styles/tokens.css')
    const defined = (src: string) => new Set([...src.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]))
    const global = defined(tokens)
    const undefinedVars: string[] = []
    for (const f of styleFiles) {
      const src = read(f)
      const local = defined(src)
      for (const m of src.matchAll(/var\((--[a-z0-9-]+)/g)) {
        if (!global.has(m[1]) && !local.has(m[1])) undefinedVars.push(`${f}: ${m[1]}`)
      }
    }
    expect(undefinedVars).toEqual([])
  })

  it('no emoji or pictographs in screens or dictionaries', () => {
    const re = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u
    const bad = [...vue, ...files.filter((f) => /i18n.*\.ts$/.test(f))].filter((f) => re.test(read(f)))
    expect(bad).toEqual([])
  })

  it('no inline style attributes in templates', () => {
    const bad = vue.filter((f) => /<[^>]+\s:?style\s*=/.test(read(f).split('<style')[0]))
    expect(bad).toEqual([])
  })

  it('no identical consecutive text lines in templates (e.g. a paragraph shown twice)', () => {
    const dup: string[] = []
    for (const f of vue) {
      const lines = read(f).split('<style')[0].split('\n').map((l) => l.trim())
      lines.forEach((l, i) => {
        if (i > 0 && l.includes('{{') && l === lines[i - 1]) dup.push(`${f}:${i + 1}: ${l.slice(0, 60)}`)
      })
    }
    expect(dup).toEqual([])
  })

  it('no dictionary string repeats a sentence within itself', () => {
    const bad: string[] = []
    const visit = (v: unknown, path: string) => {
      if (typeof v === 'string') {
        const parts = v.split(/(?<=[.!?。！？])\s*/).map((s) => s.trim()).filter((s) => s.length > 25)
        if (new Set(parts).size !== parts.length) bad.push(path)
      } else if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${path}[${i}]`))
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, `${path}.${k}`)
    }
    visit(I18N_EN, 'en')
    visit(I18N_JA, 'ja')
    expect(bad).toEqual([])
  })

  it('ratchet: shadows and gradients may only decrease (phase 1 removes them)', () => {
    let n = 0
    for (const f of styleFiles) n += (read(f).match(/gradient|box-shadow|text-shadow/g) || []).length
    expect(n).toBeLessThanOrEqual(5)
  })
})

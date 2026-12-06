<!-- src/modes/SbomMode.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from '../lib/i18n'
import {
  type SbomForm,
  type Ecosystem,
  type ComponentType,
  type RootType,
  type VexState,
  type Justification,
  ECOSYSTEMS,
  COMPONENT_TYPES,
  ROOT_TYPES,
  VEX_STATES,
  JUSTIFICATIONS,
  defaultForm,
  loadDemoForm,
  parseComponents,
  inspectComponents,
  COMPONENT_FIELDS,
  type Field,
  parseStatements,
  toTsv,
  componentsTemplateTsv,
  statementsTemplateTsv,
  newComponent,
  newStatement,
  buildSbom,
  buildVex,
  sbomChecks,
  applyDependencies,
  dependenciesTemplateTsv,
  emptyFields
} from '../lib/sbom'
import { buildSpdx, spdxChecks, spdxAmbiguities, spdxLimits } from '../lib/spdx'
import { cisaChecks, cisaAmbiguities, cisaLimits } from '../lib/sbom-cisa'
import { HASH_ALGS, GENERATION_CONTEXTS, GAP_FIELDS } from '../lib/sbom-elements'
import OutputPanel from '../components/OutputPanel.vue'
import ColumnMapper from '../components/ColumnMapper.vue'
import { downloadText } from '../lib/output'
import { tsvToExcelCsv } from '../lib/table'
import type { OutputTab } from '../lib/output'

const { lang, t } = useI18n()

const form = ref<SbomForm>(defaultForm())
const pasteText = ref('')
const toastMsg = ref('')
let toastTimer: number | null = null

const showToast = (msg: string) => {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => { toastMsg.value = '' }, 2800)
}

const loadDemo = () => {
  form.value = loadDemoForm(lang.value)
  showToast(t.value.sbomUi.loadedDemo)
}

const addComp = () => {
  form.value.components.push(newComponent())
}

const removeComp = (idx: number) => {
  form.value.components.splice(idx, 1)
}

// Never pre-fill a judgment: a new statement starts as "under investigation".
const addStmt = () => {
  form.value.statements.push(newStatement({ componentId: form.value.components[0]?.id || '' }))
}

const removeStmt = (idx: number) => {
  form.value.statements.splice(idx, 1)
}

const importWarnings = ref<string[]>([])

const inspection = computed(() => (pasteText.value.trim() ? inspectComponents(pasteText.value) : null))
const colMap = ref<string[]>([])
const colHeader = ref(false)
watch(inspection, (i) => {
  if (i) { colMap.value = [...i.mapping]; colHeader.value = i.hasHeader }
})
const canImport = computed(() => !!inspection.value && colMap.value.includes('name'))

const importComps = (replace: boolean) => {
  if (!pasteText.value.trim() || !canImport.value) return
  const { components, warnings } = parseComponents(pasteText.value, lang.value, {
    mapping: colMap.value as Field[], hasHeader: colHeader.value, delimiter: inspection.value!.delimiter,
  })
  importWarnings.value = warnings
  if (components.length === 0) return
  if (replace) {
    form.value.components = components
    form.value.statements = []
  } else {
    form.value.components.push(...components)
  }
  pasteText.value = ''
  showToast(t.value.sbomUi.importedComponents.replace('{n}', String(components.length)))
}

const stmtPasteText = ref('')
const importStmts = (replace: boolean) => {
  if (!stmtPasteText.value.trim()) return
  const { statements, warnings } = parseStatements(stmtPasteText.value, form.value.components, lang.value)
  importWarnings.value = warnings
  if (statements.length === 0) return
  if (replace) form.value.statements = statements
  else form.value.statements.push(...statements)
  stmtPasteText.value = ''
  showToast(t.value.sbomUi.importedStatements.replace('{n}', String(statements.length)))
}

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    showToast(t.value.sbomUi.copied)
  } catch {
    showToast(t.value.out.copyFail)
  }
}

const depPasteText = ref('')
const importDeps = () => {
  if (!depPasteText.value.trim()) return
  const { applied, warnings } = applyDependencies(depPasteText.value, form.value.components, lang.value)
  importWarnings.value = warnings
  if (applied === 0) return
  depPasteText.value = ''
  showToast(t.value.sbomUi.importedDeps.replace('{n}', String(applied)))
}

const ctxLabel = (c: string) => ({ before_build: t.value.sbomUi.ctxBeforeBuild, build: t.value.sbomUi.ctxBuild, after_build: t.value.sbomUi.ctxAfterBuild } as Record<string, string>)[c]
const gapName = (f: string) => (t.value.sbomUi as Record<string, string>)['gap' + f.charAt(0).toUpperCase() + f.slice(1)]
const statusLabel = (s: string) => (t.value.sbomUi as Record<string, string>)['status' + s.charAt(0).toUpperCase() + s.slice(1)]
const groupLabel = (g: string) => (t.value.sbomUi as Record<string, string>)['group' + g.charAt(0).toUpperCase() + g.slice(1)]
const others = (id: string) => form.value.components.filter((c) => c.id !== id && c.name.trim())

const checks = computed(() => sbomChecks(form.value, lang.value))
const cisa = computed(() => cisaChecks(form.value, lang.value))
const ambiguities = computed(() => cisaAmbiguities(lang.value))
const limits = computed(() => cisaLimits(lang.value))
const spdxNotes = computed(() => spdxChecks(form.value, lang.value))
const spdxAmb = computed(() => spdxAmbiguities(lang.value))
const spdxLim = computed(() => spdxLimits(lang.value))
const spdxJson = computed(() => JSON.stringify(buildSpdx(form.value), null, 2))
const sbomJson = computed(() => JSON.stringify(buildSbom(form.value), null, 2))
const vexJson = computed(() => JSON.stringify(buildVex(form.value), null, 2))

const tabs = computed<OutputTab[]>(() => [
  {
    id: 'sbom_cdx',
    label: 'CycloneDX SBOM (.cdx.json)',
    content: sbomJson.value,
    ext: '.cdx.json',
    mime: 'application/json;charset=utf-8'
  },
  {
    id: 'sbom_spdx',
    label: 'SPDX 3.0.1 SBOM (.spdx3.json)',
    content: spdxJson.value,
    ext: '.spdx3.json',
    mime: 'application/ld+json;charset=utf-8',
    note: t.value.sbomUi.spdxTabNote
  },
  {
    id: 'vex_cdx',
    label: 'CycloneDX VEX (.vex.json)',
    content: vexJson.value,
    ext: '.vex.json',
    mime: 'application/json;charset=utf-8'
  }
])
</script>

<template>
  <div class="cols">
    <section class="panel" aria-label="SBOM / VEX Inputs">
      <h2>SBOM / VEX (CycloneDX 1.6) {{ t.sbomUi.authoring }}</h2>
      
      <div class="demo">
        <span>{{ t.sbomUi.trySampleData }}</span>
        <button type="button" @click="loadDemo">{{ t.sbomUi.loadDemoData }}</button>
      </div>

      <div v-if="toastMsg" class="bar toast-bar">
        <span class="status toast-text">{{ toastMsg }}</span>
      </div>

      <!-- 基本情報 -->
      <fieldset class="section-box">
        <legend>{{ t.sbomUi.targetProductInfo }}</legend>
        <div class="row">
          <label>{{ t.sbomUi.productName }}
            <input type="text" v-model="form.appName" placeholder="e.g., SafeGate-X1" />
          </label>
          <label>{{ t.sbomUi.version }}
            <input type="text" v-model="form.appVersion" placeholder="e.g., v2.1.0" />
          </label>
        </div>
        <div class="row">
          <label>{{ t.sbomUi.productType }}
            <select v-model="form.appType">
              <option v-for="tCode in ROOT_TYPES" :key="tCode" :value="tCode">{{ tCode }}</option>
            </select>
          </label>
          <label>{{ t.sbomUi.authorOrganization }}
            <input type="text" v-model="form.author" placeholder="e.g., PSIRT Team" />
          </label>
        </div>
      </fieldset>

      <!-- SBOM document information (CISA 2026 elements) -->
      <fieldset class="section-box">
        <legend>{{ t.sbomUi.docInfoLegend }}</legend>
        <div class="row">
          <label>{{ t.sbomUi.sbomVersionLabel }}
            <input type="number" min="1" step="1" v-model.number="form.sbomVersion" />
          </label>
          <label>{{ t.sbomUi.contextLabel }}
            <select v-model="form.generationContext">
              <option value="">{{ t.sbomUi.ctxNone }}</option>
              <option v-for="g in GENERATION_CONTEXTS" :key="g" :value="g">{{ ctxLabel(g) }}</option>
            </select>
          </label>
        </div>
        <label>{{ t.sbomUi.sourceToolLabel }}</label>
        <div class="row">
          <input type="text" v-model="form.sourceToolName" :placeholder="t.sbomUi.sourceToolPh" />
          <input type="text" v-model="form.sourceToolVersion" :placeholder="t.sbomUi.sourceToolVersionPh" />
        </div>
      </fieldset>

      <!-- 部品表 (SBOM Components) -->
      <fieldset class="section-box">
        <legend>{{ t.sbomUi.componentsLegend }}</legend>

        <div v-for="(c, idx) in form.components" :key="c.id" class="comp">
          <div class="r1">
            <input type="text" v-model="c.name" :placeholder="t.sbomUi.componentNamePh" />
            <input type="text" v-model="c.version" :placeholder="t.sbomUi.componentVersionPh" />
            <button type="button" @click="removeComp(idx)">{{ t.sbomUi.deleteRow }}</button>
          </div>
          <div class="r2">
            <input type="text" v-model="c.supplier" :placeholder="t.sbomUi.supplierPh" />
            <select v-model="c.ecosystem" :aria-label="t.out.fld_ecosystem">
              <option v-for="e in ECOSYSTEMS" :key="e" :value="e">{{ e }}</option>
            </select>
            <select v-model="c.type" :aria-label="t.out.fld_type">
              <option v-for="ct in COMPONENT_TYPES" :key="ct" :value="ct">{{ ct }}</option>
            </select>
          </div>
          <details class="comp-more">
            <summary>{{ t.sbomUi.moreFields }}</summary>
            <div class="r2">
              <input type="text" v-model="c.license" :placeholder="t.sbomUi.licensePh" :aria-label="t.sbomUi.licenseLabel" />
              <input type="text" v-model="c.licenseUrl" :placeholder="t.sbomUi.licenseUrlPh" />
              <input type="text" v-model="c.cpe" :placeholder="t.sbomUi.cpePh" />
            </div>
            <div class="r4">
              <select v-model="c.hashAlg" :aria-label="t.sbomUi.hashAlgLabel">
                <option value="">{{ t.sbomUi.hashAlgLabel }}</option>
                <option v-for="(len, alg) in HASH_ALGS" :key="alg" :value="alg">{{ alg }}</option>
              </select>
              <input type="text" v-model="c.hashValue" :placeholder="t.sbomUi.hashPh" />
            </div>
            <label class="inline-check">
              <input type="checkbox" v-model="c.direct" /> {{ t.sbomUi.directLabel }}
            </label>
            <label>{{ t.sbomUi.dependsOnLabel }}
              <select multiple v-model="c.dependsOn" class="deps-select">
                <option v-for="o in others(c.id)" :key="o.id" :value="o.id">{{ o.name }} {{ o.version }}</option>
              </select>
            </label>
            <p class="hint">{{ t.sbomUi.gapLabel }}</p>
            <div class="gap-grid">
              <label v-for="f in GAP_FIELDS" :key="f" v-show="emptyFields(c).includes(f)">{{ gapName(f) }}
                <select v-model="c.gaps[f]">
                  <option :value="undefined">{{ t.sbomUi.gapNone }}</option>
                  <option value="unknown">{{ t.sbomUi.gapUnknown }}</option>
                  <option value="withheld">{{ t.sbomUi.gapWithheld }}</option>
                </select>
              </label>
            </div>
          </details>
        </div>

        <button type="button" class="primary" @click="addComp">{{ t.sbomUi.addComponent }}</button>

        <!-- Excel / TSV bulk paste -->
        <details class="tsv-details">
          <summary>{{ t.sbomUi.bulkImportSummary }}</summary>
          <p class="hint">{{ t.sbomUi.pasteGuide }}</p>
          <textarea v-model="pasteText" rows="4" :placeholder="t.sbomUi.pasteHeaderPh"></textarea>
          <ColumnMapper
            v-if="inspection"
            v-model:mapping="colMap"
            v-model:has-header="colHeader"
            :delimiter="inspection.delimiter"
            :preview="inspection.preview"
            :fields="COMPONENT_FIELDS"
            :row-count="inspection.rowCount"
          />
          <div class="tsv-actions">
            <button type="button" class="tsv-btn" :disabled="!canImport" @click="importComps(false)">{{ t.vex?.btnImportAppend }}</button>
            <button type="button" class="tsv-btn" :disabled="!canImport" @click="importComps(true)">{{ t.vex?.btnImportReplace }}</button>
            <button type="button" class="tsv-btn" @click="copyText(componentsTemplateTsv(lang))">{{ t.sbomUi.copyTemplate }}</button>
            <button type="button" class="tsv-btn" @click="downloadText('sbom-components-template.csv', tsvToExcelCsv(componentsTemplateTsv(lang)), 'text/csv;charset=utf-8')">{{ t.out.downloadCsv }}</button>
            <button type="button" class="tsv-btn" :disabled="form.components.length === 0" @click="copyText(toTsv(form.components, lang))">{{ t.sbomUi.copyTable }}</button>
          </div>
        </details>

        <details class="tsv-details">
          <summary>{{ t.sbomUi.depImportSummary }}</summary>
          <p class="hint">{{ t.sbomUi.depPasteGuide }}</p>
          <textarea v-model="depPasteText" rows="3" :placeholder="t.sbomUi.depPastePh"></textarea>
          <div class="tsv-actions">
            <button type="button" class="tsv-btn" @click="importDeps">{{ t.vex?.btnImportAppend }}</button>
            <button type="button" class="tsv-btn" @click="copyText(dependenciesTemplateTsv(lang))">{{ t.sbomUi.copyTemplate }}</button>
          </div>
        </details>
      </fieldset>

      <!-- VEX 判定 (Vulnerability Statements) -->
      <fieldset class="section-box">
        <legend>{{ t.sbomUi.vexLegend }}</legend>

        <div v-for="(s, idx) in form.statements" :key="s.id" class="stmt">
          <div class="r1">
            <input type="text" v-model="s.cve" placeholder="e.g., CVE-2026-1234" />
            <select v-model="s.componentId" :aria-label="t.out.aria_component">
              <option v-for="c in form.components" :key="c.id" :value="c.id">
                {{ c.name || '(Unnamed)' }} ({{ c.version || '?' }})
              </option>
            </select>
            <button type="button" @click="removeStmt(idx)">{{ t.sbomUi.deleteRow }}</button>
          </div>
          <div class="r2">
            <select v-model="s.state" :aria-label="t.out.fld_status">
              <option v-for="st in VEX_STATES" :key="st" :value="st">
                {{ t.vex?.status[st] || st }}
              </option>
            </select>
            <select v-if="s.state === 'not_affected'" v-model="s.justification" :aria-label="t.out.fld_justification">
              <option value="">{{ t.sbomUi.selectReason }}</option>
              <option v-for="j in JUSTIFICATIONS" :key="j" :value="j">
                {{ t.vex?.justification[j] || j }}
              </option>
            </select>
          </div>
          <div class="r3">
            <input type="text" v-model="s.detail" :placeholder="t.sbomUi.detailPh" />
          </div>
        </div>

        <button type="button" class="primary" @click="addStmt">{{ t.sbomUi.addVexStatement }}</button>

        <details class="tsv-details">
          <summary>{{ t.sbomUi.stmtImportSummary }}</summary>
          <p class="hint">{{ t.sbomUi.stmtPasteGuide }}</p>
          <textarea v-model="stmtPasteText" rows="4" :placeholder="t.sbomUi.stmtPastePh"></textarea>
          <div class="tsv-actions">
            <button type="button" class="tsv-btn" @click="importStmts(false)">{{ t.vex?.btnImportAppend }}</button>
            <button type="button" class="tsv-btn" @click="importStmts(true)">{{ t.vex?.btnImportReplace }}</button>
            <button type="button" class="tsv-btn" @click="copyText(statementsTemplateTsv(lang))">{{ t.sbomUi.copyTemplate }}</button>
          </div>
        </details>

        <ul v-if="importWarnings.length" class="check-list import-warnings">
          <li v-for="(w, i) in importWarnings" :key="i" class="ng">{{ w }}</li>
        </ul>
      </fieldset>

      <!-- バリデーションチェック一覧 -->
      <fieldset class="section-box">
        <legend>{{ t.sbomUi.qualityChecklist }}</legend>
        <ul class="check-list">
          <li v-for="(chk, idx) in checks" :key="idx" :class="{ ng: !chk.ok }">
            [{{ chk.ok ? t.sbomUi.okMark : t.sbomUi.ngMark }}] [{{ chk.scope.toUpperCase() }}] {{ chk.label }}
          </li>
        </ul>
      </fieldset>

      <!-- CISA 2026 minimum elements: self-check, ambiguities and limits -->
      <fieldset class="section-box cisa-box">
        <legend>{{ t.sbomUi.cisaLegend }}</legend>
        <p class="hint">{{ t.sbomUi.cisaIntro }}</p>
        <template v-for="g in ['sbom', 'component', 'practice']" :key="g">
          <h4 class="cisa-group">{{ groupLabel(g) }}</h4>
          <table class="cisa-table">
            <tbody>
              <tr v-for="e in cisa.filter((x) => x.group === g)" :key="e.id" :class="'st-' + e.status">
                <td class="st">{{ statusLabel(e.status) }}</td>
                <td>
                  <div class="el">{{ e.label }}</div>
                  <div v-if="e.note" class="note">{{ e.note }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </template>

        <h4 class="cisa-group">{{ t.sbomUi.ambiguitiesTitle }}</h4>
        <ul class="notice-list">
          <li v-for="a in ambiguities" :key="a.id">{{ a.text }}</li>
        </ul>
        <h4 class="cisa-group">{{ t.sbomUi.limitsTitle }}</h4>
        <ul class="notice-list">
          <li v-for="l in limits" :key="l.id">{{ l.text }}</li>
        </ul>
      </fieldset>

      <!-- SPDX 3.0.1 output: notes, ambiguities and limits -->
      <fieldset class="section-box cisa-box">
        <legend>{{ t.sbomUi.spdxLegend }}</legend>
        <p class="hint">{{ t.sbomUi.spdxIntro }}</p>
        <ul class="notice-list">
          <li v-for="n in spdxNotes" :key="n.id">{{ n.text }}</li>
        </ul>
        <h4 class="cisa-group">{{ t.sbomUi.ambiguitiesTitle }}</h4>
        <ul class="notice-list">
          <li v-for="a in spdxAmb" :key="a.id">{{ a.text }}</li>
        </ul>
        <h4 class="cisa-group">{{ t.sbomUi.limitsTitle }}</h4>
        <ul class="notice-list">
          <li v-for="l in spdxLim" :key="l.id">{{ l.text }}</li>
        </ul>
      </fieldset>
    </section>

    <OutputPanel class="out" :tabs="tabs" base-name="sbom-vex" />
  </div>
</template>

<style scoped>
.demo { border: 1px dashed var(--accent); border-radius: 2px; padding: 8px 12px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; }
.toast-bar { margin-bottom: 12px; }
.toast-text { color: var(--accent); font-weight: 600; }
.section-box { border: 1px solid var(--line); border-radius: 2px; padding: 12px 14px; margin-bottom: 16px; }
.comp, .stmt { border: 1px solid var(--line); border-radius: 2px; padding: 8px 10px; margin-bottom: 8px; background: var(--bg); }
.comp .r1 { display: grid; grid-template-columns: 1.6fr 1fr auto; gap: 8px; margin-bottom: 6px; }
.comp .r2 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.stmt .r1 { display: grid; grid-template-columns: 1fr 1.4fr auto; gap: 8px; margin-bottom: 6px; }
.stmt .r2 { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; margin-bottom: 6px; }
.stmt .r3 { display: grid; grid-template-columns: 1fr; gap: 8px; }
.comp-more { margin-top: 6px; }
.comp-more .r2 { margin-top: 6px; }
.comp-more .r4 { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; margin-top: 6px; }
.inline-check { display: flex; align-items: center; gap: 6px; font-weight: 400; }
.inline-check input { width: auto; }
.deps-select { min-height: 5.5em; }
.gap-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.cisa-group { margin: 12px 0 4px; font-size: 0.9rem; }
.cisa-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.cisa-table td { border-top: 1px solid var(--line); padding: 4px 6px; vertical-align: top; }
.cisa-table td.st { width: 9em; font-weight: 600; white-space: nowrap; }
.cisa-table .note { color: var(--sub); }
.cisa-table .st-missing td.st, .cisa-table .st-partial td.st { color: var(--warn); }
.cisa-table .st-unsupported td.st { color: var(--sub); }
.notice-list { margin: 4px 0 0; padding-left: 1.2em; font-size: 0.86rem; }
.notice-list li { margin-bottom: 4px; }
.tsv-details { margin-top: 10px; }
.tsv-btn { margin-top: 4px; }
.tsv-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.hint { font-size: 0.85rem; color: var(--sub); margin: 6px 0; }
.check-list { list-style: none; margin: 0; padding: 0; font-size: 0.88rem; }
.check-list li { margin-bottom: 4px; }
.check-list li.ng { color: var(--warn); font-weight: 600; }
</style>

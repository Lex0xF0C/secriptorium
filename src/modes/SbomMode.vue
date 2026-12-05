<!-- src/modes/SbomMode.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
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
  parseStatements,
  toTsv,
  componentsTemplateTsv,
  statementsTemplateTsv,
  newComponent,
  newStatement,
  buildSbom,
  buildVex,
  sbomChecks
} from '../lib/sbom'
import OutputPanel from '../components/OutputPanel.vue'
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
  form.value = loadDemoForm()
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

const importComps = (replace: boolean) => {
  if (!pasteText.value.trim()) return
  const { components, warnings } = parseComponents(pasteText.value, lang.value)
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

const checks = computed(() => sbomChecks(form.value, lang.value))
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
    id: 'vex_cdx',
    label: 'CycloneDX VEX (.vex.json)',
    content: vexJson.value,
    ext: '.vex.json',
    mime: 'application/json;charset=utf-8'
  }
])
</script>

<template>
  <main class="cols">
    <section class="panel" aria-label="SBOM / VEX Inputs">
      <h2>SBOM / VEX (CycloneDX 1.6) {{ t.sbomUi.authoring }}</h2>
      
      <div class="demo">
        <span>💡 {{ t.sbomUi.trySampleData }}</span>
        <button type="button" @click="loadDemo">{{ t.sbomUi.loadDemoData }}</button>
      </div>

      <div v-if="toastMsg" class="bar toast-bar">
        <span class="status toast-text">{{ toastMsg }}</span>
      </div>

      <!-- 基本情報 -->
      <fieldset class="section-box">
        <legend>📦 {{ t.sbomUi.targetProductInfo }}</legend>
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

      <!-- 部品表 (SBOM Components) -->
      <fieldset class="section-box">
        <legend>🧩 {{ t.sbomUi.componentsLegend }}</legend>

        <div v-for="(c, idx) in form.components" :key="c.id" class="comp">
          <div class="r1">
            <input type="text" v-model="c.name" :placeholder="t.sbomUi.componentNamePh" />
            <input type="text" v-model="c.version" :placeholder="t.sbomUi.componentVersionPh" />
            <button type="button" @click="removeComp(idx)">{{ t.vex?.btnDelProd || '削除' }}</button>
          </div>
          <div class="r2">
            <input type="text" v-model="c.supplier" :placeholder="t.sbomUi.supplierPh" />
            <select v-model="c.ecosystem">
              <option v-for="e in ECOSYSTEMS" :key="e" :value="e">{{ e }}</option>
            </select>
            <select v-model="c.type">
              <option v-for="ct in COMPONENT_TYPES" :key="ct" :value="ct">{{ ct }}</option>
            </select>
          </div>
        </div>

        <button type="button" class="primary" @click="addComp">+ {{ t.vex?.btnAddProd || '部品を追加' }}</button>

        <!-- Excel / TSV bulk paste -->
        <details class="tsv-details">
          <summary>📋 {{ t.sbomUi.bulkImportSummary }}</summary>
          <p class="hint">{{ t.sbomUi.pasteGuide }}</p>
          <textarea v-model="pasteText" rows="4" :placeholder="t.sbomUi.pasteHeaderPh"></textarea>
          <div class="tsv-actions">
            <button type="button" class="tsv-btn" @click="importComps(false)">{{ t.vex?.btnImportAppend }}</button>
            <button type="button" class="tsv-btn" @click="importComps(true)">{{ t.vex?.btnImportReplace }}</button>
            <button type="button" class="tsv-btn" @click="copyText(componentsTemplateTsv(lang))">{{ t.sbomUi.copyTemplate }}</button>
            <button type="button" class="tsv-btn" :disabled="form.components.length === 0" @click="copyText(toTsv(form.components, lang))">{{ t.sbomUi.copyTable }}</button>
          </div>
        </details>
      </fieldset>

      <!-- VEX 判定 (Vulnerability Statements) -->
      <fieldset class="section-box">
        <legend>🛡️ {{ t.sbomUi.vexLegend }}</legend>

        <div v-for="(s, idx) in form.statements" :key="s.id" class="stmt">
          <div class="r1">
            <input type="text" v-model="s.cve" placeholder="e.g., CVE-2026-1234" />
            <select v-model="s.componentId">
              <option v-for="c in form.components" :key="c.id" :value="c.id">
                {{ c.name || '(Unnamed)' }} ({{ c.version || '?' }})
              </option>
            </select>
            <button type="button" @click="removeStmt(idx)">{{ t.vex?.btnDelProd || '削除' }}</button>
          </div>
          <div class="r2">
            <select v-model="s.state">
              <option v-for="st in VEX_STATES" :key="st" :value="st">
                {{ t.vex?.status[st] || st }}
              </option>
            </select>
            <select v-if="s.state === 'not_affected'" v-model="s.justification">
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

        <button type="button" class="primary" @click="addStmt">+ {{ t.sbomUi.addVexStatement }}</button>

        <details class="tsv-details">
          <summary>📋 {{ t.sbomUi.stmtImportSummary }}</summary>
          <p class="hint">{{ t.sbomUi.stmtPasteGuide }}</p>
          <textarea v-model="stmtPasteText" rows="4" :placeholder="t.sbomUi.stmtPastePh"></textarea>
          <div class="tsv-actions">
            <button type="button" class="tsv-btn" @click="importStmts(false)">{{ t.vex?.btnImportAppend }}</button>
            <button type="button" class="tsv-btn" @click="importStmts(true)">{{ t.vex?.btnImportReplace }}</button>
            <button type="button" class="tsv-btn" @click="copyText(statementsTemplateTsv(lang))">{{ t.sbomUi.copyTemplate }}</button>
          </div>
        </details>

        <ul v-if="importWarnings.length" class="check-list import-warnings">
          <li v-for="(w, i) in importWarnings" :key="i" class="ng">⚠️ {{ w }}</li>
        </ul>
      </fieldset>

      <!-- バリデーションチェック一覧 -->
      <fieldset class="section-box">
        <legend>🔍 {{ t.sbomUi.qualityChecklist }}</legend>
        <ul class="check-list">
          <li v-for="(chk, idx) in checks" :key="idx" :class="{ ng: !chk.ok }">
            {{ chk.ok ? '✅' : '⚠️' }} [{{ chk.scope.toUpperCase() }}] {{ chk.label }}
          </li>
        </ul>
      </fieldset>
    </section>

    <OutputPanel class="out" :tabs="tabs" base-name="sbom-vex" />
  </main>
</template>

<style scoped>
.demo { border: 1px dashed var(--accent); border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; }
.toast-bar { margin-bottom: 12px; }
.toast-text { color: var(--accent); font-weight: 600; }
.section-box { border: 1px solid var(--line); border-radius: 6px; padding: 12px 14px; margin-bottom: 16px; }
.comp, .stmt { border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: var(--bg); }
.comp .r1 { display: grid; grid-template-columns: 1.6fr 1fr auto; gap: 8px; margin-bottom: 6px; }
.comp .r2 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.stmt .r1 { display: grid; grid-template-columns: 1fr 1.4fr auto; gap: 8px; margin-bottom: 6px; }
.stmt .r2 { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; margin-bottom: 6px; }
.stmt .r3 { display: grid; grid-template-columns: 1fr; gap: 8px; }
.tsv-details { margin-top: 10px; }
.tsv-btn { margin-top: 4px; }
.tsv-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.hint { font-size: 0.85rem; opacity: 0.8; margin: 6px 0; }
.check-list { list-style: none; margin: 0; padding: 0; font-size: 0.88rem; }
.check-list li { margin-bottom: 4px; }
.check-list li.ng { color: var(--warn); font-weight: 600; }
</style>

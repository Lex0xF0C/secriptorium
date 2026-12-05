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
  parseTsvComponents,
  parseTsvStatements,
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
  form.value.components.push({
    id: Math.random().toString(36).substring(2, 9),
    name: '',
    version: '',
    supplier: '',
    ecosystem: 'npm',
    type: 'library'
  })
}

const removeComp = (idx: number) => {
  form.value.components.splice(idx, 1)
}

const addStmt = () => {
  form.value.statements.push({
    id: Math.random().toString(36).substring(2, 9),
    cve: '',
    componentId: form.value.components[0]?.id || '',
    state: 'not_affected',
    justification: 'code_not_present',
    detail: ''
  })
}

const removeStmt = (idx: number) => {
  form.value.statements.splice(idx, 1)
}

const importTsvComps = () => {
  if (!pasteText.value.trim()) return
  const parsed = parseTsvComponents(pasteText.value)
  if (parsed.length > 0) {
    form.value.components.push(...parsed)
    pasteText.value = ''
    showToast(t.value.sbomUi.importedComponents.replace('{n}', String(parsed.length)))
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

        <!-- TSV 一括コピペ -->
        <details class="tsv-details">
          <summary>📋 {{ t.sbomUi.bulkImportSummary }}</summary>
          <textarea v-model="pasteText" rows="3" :placeholder="t.sbomUi.pasteHeaderPh"></textarea>
          <button type="button" class="tsv-btn" @click="importTsvComps">{{ t.vex?.btnImportAppend || '一括追加' }}</button>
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
              <option v-for="j in JUSTIFICATIONS" :key="j" :value="j">
                {{ t.vex?.justification[j] || j }}
              </option>
            </select>
          </div>
        </div>

        <button type="button" class="primary" @click="addStmt">+ {{ t.sbomUi.addVexStatement }}</button>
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
.stmt .r2 { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; }
.tsv-details { margin-top: 10px; }
.tsv-btn { margin-top: 4px; }
.check-list { list-style: none; margin: 0; padding: 0; font-size: 0.88rem; }
.check-list li { margin-bottom: 4px; }
.check-list li.ng { color: var(--warn); font-weight: 600; }
</style>

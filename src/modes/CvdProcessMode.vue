<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '../lib/i18n'
import {
  defaultCvdProcessForm,
  calculateProgress,
  cvdProcessWarnings,
  generateCvdProcessMarkdown,
  generateCvdProcessJson,
  parseCvdProcessJson,
  type CvdProcessForm,
  type CvdProcessItem
} from '../lib/cvd-process'
import OutputPanel from '../components/OutputPanel.vue'
import type { OutputTab } from '../lib/output'

const { lang, t } = useI18n()

const ui = computed(() => t.value.cvdProcessUi || {})
const fields = computed(() => t.value.cvdProcessFields || {})

const form = ref<CvdProcessForm>(defaultCvdProcessForm(lang.value))
const filterStatus = ref<'all' | 'pending' | 'done'>('all')

const toastMsg = ref('')
let toastTimer: number | null = null

const showToast = (msg: string) => {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => { toastMsg.value = '' }, 2800)
}

const progress = computed(() => calculateProgress(form.value))

const todayStr = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Unchecking clears the date, so a report never shows a completion date for an open step.
const toggleItem = (item: CvdProcessItem) => {
  item.completed = !item.completed
  item.completedDate = item.completed ? item.completedDate || todayStr() : ''
}

// The phase buttons act on the stored phase, not on the localized copy used for display.
const setPhaseState = (phaseId: string, completed: boolean) => {
  const phase = form.value.phases.find((p) => p.id === phaseId)
  if (!phase) return
  const today = todayStr()
  phase.items.forEach((item) => {
    item.completed = completed
    item.completedDate = completed ? item.completedDate || today : ''
  })
}

// Resetting asks for a second click instead of opening a browser dialog.
const confirmReset = ref(false)
const resetForm = () => {
  form.value = defaultCvdProcessForm(lang.value)
  confirmReset.value = false
  showToast(ui.value.resetToast)
}

const fileInput = ref<HTMLInputElement | null>(null)
const importProblems = ref<string[]>([])
const openCopy = async (ev: Event) => {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const { form: f, problems } = parseCvdProcessJson(await file.text(), lang.value)
  importProblems.value = problems
  if (f) {
    form.value = f
    showToast(ui.value.openedToast)
  }
}

// 言語切替に応じてフェーズ名と項目定義を動的ローカライズ
const localizedPhases = computed(() => {
  const defs = t.value.cvdProcessPhases || []
  return form.value.phases.map((phase) => {
    const pDef = defs.find((d) => d.id === phase.id)
    return {
      ...phase,
      title: pDef ? pDef.title : phase.title,
      description: pDef ? pDef.description : phase.description,
      items: phase.items.map((item) => {
        const iDef = pDef?.items.find((it) => it.id === item.id)
        return {
          ...item,
          title: iDef ? iDef.title : item.title,
          description: iDef ? iDef.description : item.description,
        }
      })
    }
  })
})

const markdownOutput = computed<string>(() => generateCvdProcessMarkdown(form.value, lang.value))
const jsonOutput = computed<string>(() => generateCvdProcessJson(form.value))
const warnings = computed<string[]>(() => cvdProcessWarnings(form.value, lang.value))

const tabs = computed<OutputTab[]>(() => [
  {
    id: 'markdown',
    label: ui.value.tabMarkdown,
    content: markdownOutput.value,
    ext: '.md',
    mime: 'text/markdown;charset=utf-8',
    warnings: warnings.value
  },
  {
    id: 'json',
    label: ui.value.tabJson,
    content: jsonOutput.value,
    ext: '.json',
    mime: 'application/json;charset=utf-8'
  }
])
</script>

<template>
  <div class="cols">
    <!-- 左側：入力＆チェックリストフォーム -->
    <section class="panel" :aria-label="ui.title">
      <h2>{{ ui.title }}</h2>
      <p class="sub-intro">{{ ui.subtitle }}</p>

      <!-- トースト通知 -->
      <div v-if="toastMsg" class="bar toast-bar">
        <span class="status toast-text">{{ toastMsg }}</span>
      </div>

      <!-- 完全ブラウザ完結・データ不保持の警告バッジ -->
      <div class="notice-box">
        <p class="notice-text">{{ ui.noticeBadge }}</p>
      </div>

      <!-- 案件基本情報 -->
      <fieldset class="section-box">
        <legend>{{ ui.legendBasic }}</legend>
        <div class="row">
          <label>{{ fields.cveId?.split('|')[0] }}
            <span class="hint">{{ fields.cveId?.split('|')[1] }}</span>
            <input type="text" v-model="form.cveId" placeholder="e.g., CVE-2026-0001 / CVD-2026-001" />
          </label>
          <label>{{ fields.title?.split('|')[0] }}
            <span class="hint">{{ fields.title?.split('|')[1] }}</span>
            <input type="text" v-model="form.title" placeholder="e.g., Auth Bypass Flaw" />
          </label>
        </div>

        <div class="row">
          <label>{{ fields.reporter?.split('|')[0] }}
            <span class="hint">{{ fields.reporter?.split('|')[1] }}</span>
            <input type="text" v-model="form.reporter" placeholder="e.g., CERT/CC, Researcher" />
          </label>
          <label>{{ fields.assignee?.split('|')[0] }}
            <span class="hint">{{ fields.assignee?.split('|')[1] }}</span>
            <input type="text" v-model="form.assignee" placeholder="e.g., PSIRT Dev Team" />
          </label>
        </div>

        <div class="row">
          <label>{{ fields.receivedDate?.split('|')[0] }}
            <span class="hint">{{ fields.receivedDate?.split('|')[1] }}</span>
            <input type="date" v-model="form.receivedDate" />
          </label>
          <label>{{ fields.targetReleaseDate?.split('|')[0] }}
            <span class="hint">{{ fields.targetReleaseDate?.split('|')[1] }}</span>
            <input type="date" v-model="form.targetReleaseDate" />
          </label>
        </div>
      </fieldset>

      <!-- 進捗状況の可視化バー -->
      <div class="progress-box">
        <div class="progress-header">
          <span class="progress-title">{{ ui.progressLabel }}: <strong>{{ progress.percent }}%</strong> ({{ progress.completed }} / {{ progress.total }})</span>
          <span class="reset-box">
            <button type="button" @click="fileInput?.click()">{{ ui.btnOpen }}</button>
            <input ref="fileInput" type="file" accept="application/json,.json" class="file-hidden" :aria-label="ui.btnOpen" tabindex="-1" @change="openCopy" />
            <template v-if="!confirmReset">
              <button type="button" class="btn-reset" @click="confirmReset = true">{{ ui.btnReset }}</button>
            </template>
            <template v-else>
              <span class="hint">{{ ui.resetConfirm }}</span>
              <button type="button" class="primary" @click="resetForm">{{ ui.btnResetYes }}</button>
              <button type="button" @click="confirmReset = false">{{ ui.btnCancel }}</button>
            </template>
          </span>
        </div>
        <progress class="cvd-progress-bar" max="100" :value="progress.percent" :aria-label="ui.progressLabel"></progress>
        <ul v-if="importProblems.length" class="import-warnings">
          <li v-for="(w, i) in importProblems" :key="i">{{ w }}</li>
        </ul>

        <!-- フィルタリングボタン -->
        <div class="filter-bar">
          <span class="filter-label">{{ ui.filterLabel }}</span>
          <button
            type="button"
            class="filter-btn"
            :class="{ active: filterStatus === 'all' }"
            @click="filterStatus = 'all'"
          >
            {{ ui.filterAll }}
          </button>
          <button
            type="button"
            class="filter-btn"
            :class="{ active: filterStatus === 'pending' }"
            @click="filterStatus = 'pending'"
          >
            {{ ui.filterPending }}
          </button>
          <button
            type="button"
            class="filter-btn"
            :class="{ active: filterStatus === 'done' }"
            @click="filterStatus = 'done'"
          >
            {{ ui.filterDone }}
          </button>
        </div>
      </div>

      <!-- フェーズ別チェックリスト -->
      <div class="phases-container">
        <h3 class="section-title">{{ ui.phaseTitle }}</h3>

        <div v-for="phase in localizedPhases" :key="phase.id" class="phase-card">
          <div class="phase-header">
            <div>
              <h4 class="phase-title">{{ phase.title }}</h4>
              <p class="phase-desc">{{ phase.description }}</p>
            </div>
            <div class="phase-actions">
              <button type="button" class="btn-phase-action" :aria-label="ui.btnAllDone + ': ' + phase.title" @click="setPhaseState(phase.id, true)">
                {{ ui.btnAllDone }}
              </button>
              <button type="button" class="btn-phase-action" :aria-label="ui.btnAllClear + ': ' + phase.title" @click="setPhaseState(phase.id, false)">
                {{ ui.btnAllClear }}
              </button>
            </div>
          </div>

          <div class="checklist-items">
            <div
              v-for="item in phase.items"
              :key="item.id"
              v-show="filterStatus === 'all' || (filterStatus === 'pending' && !item.completed) || (filterStatus === 'done' && item.completed)"
              class="item-row"
              :class="{ completed: item.completed }"
            >
              <div class="item-main">
                <label class="checkbox-container">
                  <input
                    type="checkbox"
                    :checked="item.completed"
                    @change="toggleItem(item)"
                  />
                  <span class="item-title">{{ item.title }}</span>
                </label>
                <p class="item-desc">{{ item.description }}</p>
              </div>

              <div class="item-meta">
                <div class="item-date-input">
                  <span class="meta-label">{{ ui.completedDateLabel }}</span>
                  <input
                    type="date"
                    :aria-label="ui.completedDateLabel"
                    v-model="item.completedDate"
                    :disabled="!item.completed"
                  />
                </div>
                <div class="item-notes-input">
                  <input
                    type="text"
                    :aria-label="ui.notesPh"
                    v-model="item.notes"
                    :placeholder="ui.notesPh"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 全体備考 -->
      <fieldset class="section-box">
        <legend>{{ fields.generalNotes?.split('|')[0] }}</legend>
        <p class="hint">{{ fields.generalNotes?.split('|')[1] }}</p>
        <textarea
          v-model="form.generalNotes"
          rows="3"
          :placeholder="ui.generalNotesPh"
        ></textarea>
      </fieldset>
    </section>

    <!-- 右側：共通 OutputPanel によるリアルタイムプレビュー＆保存出力 -->
    <OutputPanel class="out" :tabs="tabs" base-name="cvd-process-report" />
  </div>
</template>

<style scoped>
.sub-intro {
  margin: 0 0 16px;
  color: var(--sub);
  font-size: 0.9rem;
}
.toast-bar {
  margin-bottom: 12px;
}
.toast-text {
  color: var(--accent);
  font-weight: 600;
}
.notice-box {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 10px 12px;
  margin-bottom: 16px;
  display: flex;
  gap: 8px;
  align-items: flex-start;
}
.file-hidden { position: absolute; left: -9999px; width: 1px; height: 1px; }
.reset-box { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.notice-text {
  margin: 0;
  font-size: 0.82rem;
  color: var(--ink);
  line-height: 1.4;
}
.section-box {
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 12px 14px;
  margin-bottom: 16px;
}
.section-title {
  font-size: 1.05rem;
  margin: 20px 0 12px 0;
  color: var(--ink);
}

.progress-box {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 12px 14px;
  margin-bottom: 16px;
}
.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.progress-title {
  font-size: 0.95rem;
  color: var(--ink);
}
.btn-reset {
  background: transparent;
  border: 1px solid var(--line);
  padding: 4px 8px;
  font-size: 0.75rem;
  cursor: pointer;
  border-radius: 2px;
  color: var(--sub);
}
.btn-reset:hover {
  color: var(--ink);
  border-color: var(--ink);
}
.cvd-progress-bar {
  width: 100%;
  height: 8px;
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 10px;
}
.cvd-progress-bar::-webkit-progress-bar {
  background-color: var(--line);
}
.cvd-progress-bar::-webkit-progress-value {
  background-color: var(--accent);
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.filter-label {
  font-size: 0.8rem;
  color: var(--sub);
  margin-right: 4px;
}
.filter-btn {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 3px 8px;
  font-size: 0.78rem;
  border-radius: 2px;
  cursor: pointer;
  color: var(--sub);
}
.filter-btn.active {
  background: var(--accent);
  color: var(--accent-ink);
  border-color: var(--accent);
}

.phases-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 16px;
}
.phase-card {
  border: 1px solid var(--line);
  border-radius: 2px;
  background: var(--bg);
  padding: 12px;
}
.phase-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--line);
  padding-bottom: 8px;
  gap: 12px;
}
.phase-title {
  margin: 0 0 2px 0;
  font-size: 0.95rem;
  color: var(--ink);
}
.phase-desc {
  margin: 0;
  font-size: 0.78rem;
  color: var(--sub);
}
.phase-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.btn-phase-action {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 2px 6px;
  font-size: 0.72rem;
  border-radius: 2px;
  cursor: pointer;
  color: var(--sub);
}
.btn-phase-action:hover {
  color: var(--ink);
  border-color: var(--ink);
}

.checklist-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.item-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 2px;

}
.item-row.completed {
  border-color: var(--accent);
  background: rgba(76, 184, 203, 0.05);
}
.item-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.checkbox-container {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  margin: 0 !important;
}
.checkbox-container input[type="checkbox"] {
  width: auto;
  margin: 0;
}
.item-title {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--ink);
}
.item-desc {
  margin: 0 0 0 22px;
  font-size: 0.78rem;
  color: var(--sub);
  line-height: 1.3;
}
.item-meta {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-left: 22px;
  flex-wrap: wrap;
}
.item-date-input {
  display: flex;
  align-items: center;
  gap: 4px;
}
.meta-label {
  font-size: 0.75rem;
  color: var(--sub);
}
.item-date-input input[type="date"] {
  padding: 2px 6px;
  font-size: 0.78rem;
  height: auto;
}
.item-notes-input {
  flex: 1;
  min-width: 180px;
}
.item-notes-input input[type="text"] {
  padding: 3px 6px;
  font-size: 0.78rem;
  height: auto;
}
</style>

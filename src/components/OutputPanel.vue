<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '../lib/i18n'
import type { OutputTab } from '../lib/output'

const props = defineProps<{ tabs: OutputTab[]; baseName: string }>()
const { lang, t } = useI18n()

const outTexts = computed(() => t.value.out)

const counts = computed(() => {
  const a = active.value
  const f = a.findings || []
  return {
    m: f.filter(x => x.level === 'mandatory').length,
    r: f.filter(x => x.level !== 'mandatory').length,
    w: a.warnings ? a.warnings.length : 0
  }
})
const checked = computed(() => !!(active.value.findings || active.value.warnings))
const clean = computed(() => checked.value && counts.value.m + counts.value.r + counts.value.w === 0)

const current = ref(0)
const msg = ref('')
const active = computed(() => props.tabs[Math.min(current.value, props.tabs.length - 1)])

function flash(text: string) {
  msg.value = text
  window.setTimeout(() => (msg.value = ''), 2500)
}

async function copy() {
  try {
    await navigator.clipboard.writeText(active.value.content)
    flash(outTexts.value.copied)
  } catch {
    flash(outTexts.value.copyFail)
  }
}

function download() {
  const tab = active.value
  const name = props.baseName.trim().replace(/[^\w.-]+/g, '_') || 'advisory'
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([tab.content], { type: tab.mime }))
  a.download = name + tab.ext
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  flash(outTexts.value.saved)
}
</script>

<template>
  <section class="panel out" :aria-label="outTexts.label">
    <div v-if="checked" class="summary" role="status">
      <p class="summary-head">
        <strong>{{ outTexts.statusHead }}:</strong>
        <span v-if="clean"> {{ outTexts.statusClean }}</span>
        <span v-else :class="{ warn: counts.m + counts.w > 0 }"> {{ outTexts.statusCounts.replace('{m}', String(counts.m)).replace('{r}', String(counts.r)).replace('{w}', String(counts.w)) }}</span>
      </p>
      <p v-if="active.warnings && active.warnings.length" class="warn">
        {{ outTexts.missing }}{{ active.warnings.join(outTexts.listSep) }}
      </p>
      <div v-if="active.findings && active.findings.length" class="findings">
        <p class="hint">{{ outTexts.findingsHead }}</p>
        <ul>
          <li v-for="(f, i) in active.findings" :key="i" :class="f.level">
            [{{ f.id }}, {{ f.level === 'mandatory' ? outTexts.mandatory : outTexts.recommended }}] {{ f.text }}
          </li>
        </ul>
      </div>
    </div>
    <div class="tabs" role="tablist">
      <button
        v-for="(tabItem, i) in tabs"
        :key="tabItem.id"
        type="button"
        role="tab"
        :aria-selected="i === current"
        :class="{ on: i === current }"
        @click="current = i"
      >{{ tabItem.label }}</button>
    </div>
    <p v-if="active.note" class="hint">{{ active.note }}</p>
    <pre>{{ active.content }}</pre>
    <div class="bar sticky-bar">
      <button type="button" class="primary" @click="copy">{{ outTexts.copy }}</button>
      <button type="button" @click="download">{{ outTexts.saveAs.replace('{ext}', active.ext) }}</button>
      <span class="status" role="status">{{ msg }}</span>
    </div>
  </section>
</template>

<style scoped>
.summary { border: 1px solid var(--line); background: var(--bg); padding: 8px 10px; margin-bottom: 10px; }
.summary p { margin: 0 0 4px; }
.findings ul { margin: 0; padding-left: 1.2em; font-size: 0.85rem; }
.findings li.mandatory { color: var(--warn); }
.out { padding-bottom: 0; }
.sticky-bar { position: sticky; bottom: 0; background: var(--panel); border-top: 1px solid var(--line); padding: 8px 0 14px; margin: 10px 0 0; }
</style>

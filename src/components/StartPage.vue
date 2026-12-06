<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '../lib/i18n'
import type { ModeKey } from '../lib/modes'

const emit = defineEmits<{ (e: 'open', key: ModeKey): void }>()
const { t } = useI18n()
const nav = computed(() => t.value.nav)

const groups = computed(() => [
  { id: 'prepare', label: nav.value.prepare, items: ['securitytxt', 'cvd', 'sbdattestation'] as ModeKey[] },
  { id: 'inventory', label: nav.value.inventory, items: ['sbom'] as ModeKey[] },
  { id: 'disclose', label: nav.value.disclose, items: ['advisory', 'vex', 'cvdprocess'] as ModeKey[] },
  { id: 'reference', label: nav.value.reference, items: ['cvss'] as ModeKey[] }
])

function title(key: ModeKey): string {
  const u = t.value.ui
  switch (key) {
    case 'securitytxt': return u.securityTxtTitle
    case 'cvd': return t.value.cvdUi?.cvdTitle ?? ''
    case 'sbdattestation': return u.modeSbdAttestation
    case 'sbom': return t.value.sbomUi?.titleShort ?? ''
    case 'advisory': return u.h1
    case 'vex': return t.value.vex?.title ?? ''
    case 'cvdprocess': return u.modeCvdProcess
    default: return u.cvssl
  }
}
</script>

<template>
  <section class="start" :aria-labelledby="'start-title'">
    <h2 id="start-title">{{ nav.startTitle }}</h2>
    <p class="lead">{{ nav.startLead }}</p>
    <div v-for="g in groups" :key="g.id" class="start-group">
      <h3>{{ g.label }}</h3>
      <ul>
        <li v-for="k in g.items" :key="k">
          <div class="txt">
            <strong>{{ title(k) }}</strong>
            <span>{{ nav['desc' + k.charAt(0).toUpperCase() + k.slice(1)] }}</span>
          </div>
          <button type="button" @click="emit('open', k)">{{ nav.open }}</button>
        </li>
      </ul>
    </div>
    <p class="limits">{{ nav.startLimits }}</p>
  </section>
</template>

<style scoped>
.start { max-width: 760px; padding: 16px 20px 40px; }
h2 { font-size: 1.2rem; margin: 0 0 6px; }
.lead { margin: 0 0 16px; color: var(--sub); }
.start-group { margin-bottom: 16px; }
.start-group h3 { font-size: 0.9rem; margin: 0 0 6px; border-bottom: 1px solid var(--line); padding-bottom: 4px; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line); }
.txt { display: flex; flex-direction: column; }
.txt span { color: var(--sub); font-size: 0.85rem; }
.limits { margin: 20px 0 0; padding: 8px 12px; border: 1px solid var(--line); background: var(--panel); font-size: 0.85rem; color: var(--sub); }
</style>

<script setup lang="ts">
import { ref, shallowRef, computed } from 'vue'
import AdvisoryMode from './modes/AdvisoryMode.vue'
import SbomMode from './modes/SbomMode.vue'
import VexMode from './modes/VexMode.vue'
import CvssCalculatorMode from './modes/CvssCalculatorMode.vue'
import SecurityTxtMode from './modes/SecurityTxtMode.vue'
import CvdPolicyMode from './modes/CvdPolicyMode.vue'
import CvdProcessMode from './modes/CvdProcessMode.vue'
import SbdAttestationMode from './modes/SbdAttestationMode.vue'
import CraGuide from './components/CraGuide.vue'
import StartPage from './components/StartPage.vue'
import { useI18n } from './lib/i18n'

import type { PageKey } from './lib/modes'

const { lang, setLanguage, t } = useI18n()

// GNA / BCP-06 mode stays disabled (see AGENTS.md); it is not offered in the navigation.
const components: Record<string, any> = {
  start: StartPage,
  cra: CraGuide,
  advisory: AdvisoryMode,
  vex: VexMode,
  sbom: SbomMode,
  cvss: CvssCalculatorMode,
  securitytxt: SecurityTxtMode,
  cvd: CvdPolicyMode,
  cvdprocess: CvdProcessMode,
  sbdattestation: SbdAttestationMode
}

const page = ref<PageKey>('start')
const currentComponent = shallowRef<any>(components.start)

const groups = computed(() => {
  const n = t.value.nav
  const u = t.value.ui
  return [
    { id: 'start', label: n.start, items: [
      { key: 'start' as PageKey, label: n.startPage },
      { key: 'cra' as PageKey, label: n.craPath }
    ] },
    { id: 'prepare', label: n.prepare, items: [
      { key: 'securitytxt' as PageKey, label: u.securityTxtTitle },
      { key: 'cvd' as PageKey, label: t.value.cvdUi?.cvdTitle },
      { key: 'sbdattestation' as PageKey, label: u.modeSbdAttestation }
    ] },
    { id: 'inventory', label: n.inventory, items: [
      { key: 'sbom' as PageKey, label: t.value.sbomUi?.titleShort }
    ] },
    { id: 'disclose', label: n.disclose, items: [
      { key: 'advisory' as PageKey, label: u.h1 },
      { key: 'vex' as PageKey, label: t.value.vex?.title },
      { key: 'cvdprocess' as PageKey, label: u.modeCvdProcess }
    ] },
    { id: 'reference', label: n.reference, items: [
      { key: 'cvss' as PageKey, label: u.cvssl }
    ] }
  ]
})

const go = (key: PageKey) => {
  if (!components[key]) return
  page.value = key
  currentComponent.value = components[key]
}
</script>

<template>
  <a class="skip" href="#main">{{ t.nav.skip }}</a>
  <header class="top">
    <div class="header-main-bar">
      <h1>Secriptorium</h1>
      <div class="lang-switcher" role="group" aria-label="Language">
        <button type="button" class="btn-lang" :class="{ active: lang === 'en' }" :aria-pressed="lang === 'en'" @click="setLanguage('en')">English</button>
        <button type="button" class="btn-lang" :class="{ active: lang === 'ja' }" :aria-pressed="lang === 'ja'" @click="setLanguage('ja')">日本語</button>
      </div>
    </div>
  </header>

  <div class="shell">
    <nav class="side" :aria-label="t.nav.label">
      <div v-for="g in groups" :key="g.id" class="side-group">
        <p class="side-head">{{ g.label }}</p>
        <ul>
          <li v-for="m in g.items" :key="m.key">
            <button
              type="button"
              :class="{ on: page === m.key }"
              :aria-current="page === m.key ? 'page' : undefined"
              @click="go(m.key)"
            >{{ m.label }}</button>
          </li>
        </ul>
      </div>
    </nav>

    <main id="main" tabindex="-1">
      <KeepAlive>
        <component :is="currentComponent" @open="go" @select-mode="go" />
      </KeepAlive>
    </main>
  </div>
</template>

<style scoped>
.header-main-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.header-main-bar h1 { margin: 0; }
.lang-switcher { display: flex; gap: 6px; align-items: center; }
.btn-lang { padding: 4px 10px; font-size: 0.85rem; background: var(--panel); }
.btn-lang.active { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); font-weight: 600; }
</style>

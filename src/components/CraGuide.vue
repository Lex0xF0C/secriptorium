<!-- src/components/CraGuide.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '../lib/i18n'

import type { ModeKey } from '../lib/modes'

const emit = defineEmits<{
  (e: 'select-mode', key: ModeKey): void
}>()

const { t } = useI18n()
const ui = computed(() => t.value.craGuideUi || {})
const nav = computed(() => t.value.nav)

const selectMode = (key: ModeKey) => {
  emit('select-mode', key)
}
</script>

<template>
  <section class="cra-guide-panel" :aria-label="ui.title">
    <h2>{{ ui.title }}</h2>
    <div class="cra-guide-body">
      <p class="cra-intro">{{ nav.craLead }}</p>

      <div class="cra-steps-grid">
        <!-- ステップ1 -->
        <div class="cra-step-card">
          <div class="step-badge">{{ ui.step }} 1</div>
          <h3 class="step-title">{{ ui.step1Title }}</h3>
          <p class="step-desc">
            {{ ui.step1Desc }}
          </p>
          <div class="step-cra-ref">{{ ui.step1Ref }}</div>
          <button
            type="button"
            class="btn-step-action"
            @click="selectMode('securitytxt')"
          >
            {{ ui.step1Btn }}
          </button>
        </div>

        <!-- ステップ2 -->
        <div class="cra-step-card">
          <div class="step-badge">{{ ui.step }} 2</div>
          <h3 class="step-title">{{ ui.step2Title }}</h3>
          <p class="step-desc">
            {{ ui.step2Desc }}
          </p>
          <div class="step-cra-ref">{{ ui.step2Ref }}</div>
          <button
            type="button"
            class="btn-step-action"
            @click="selectMode('cvd')"
          >
            {{ ui.step2Btn }}
          </button>
        </div>

        <!-- ステップ3 -->
        <div class="cra-step-card">
          <div class="step-badge">{{ ui.step }} 3</div>
          <h3 class="step-title">{{ ui.step3Title }}</h3>
          <p class="step-desc">
            {{ ui.step3Desc }}
          </p>
          <div class="step-cra-ref">{{ ui.step3Ref }}</div>
          <button
            type="button"
            class="btn-step-action"
            @click="selectMode('sbom')"
          >
            {{ ui.step3Btn }}
          </button>
        </div>

        <!-- ステップ4 -->
        <div class="cra-step-card">
          <div class="step-badge">{{ ui.step }} 4</div>
          <h3 class="step-title">{{ ui.step4Title }}</h3>
          <p class="step-desc">
            {{ ui.step4Desc }}
          </p>
          <div class="step-cra-ref">{{ ui.step4Ref }}</div>
          <div class="step-multi-buttons">
            <button type="button" class="btn-step-sub" @click="selectMode('cvdprocess')">{{ ui.btnInternal }}</button>
            <button type="button" class="btn-step-sub" @click="selectMode('vex')">{{ ui.btnVex }}</button>
            <button type="button" class="btn-step-sub" @click="selectMode('advisory')">{{ ui.btnAdvisory }}</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cra-guide-panel { max-width: 1100px; padding: 16px 20px 40px; }
.cra-guide-panel h2 { font-size: 1.2rem; margin: 0 0 6px; }
.cra-intro { margin: 0 0 12px 0; font-size: 0.88rem; color: var(--sub); }
.cra-steps-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
.cra-step-card { background: var(--panel); border: 1px solid var(--line); border-radius: 2px; padding: 12px; display: flex; flex-direction: column; }
.step-badge { font-size: 0.78rem; font-weight: 600; color: var(--accent); margin-bottom: 4px; }
.step-title { font-size: 0.95rem; margin: 0 0 6px 0; color: var(--ink); }
.step-desc { font-size: 0.85rem; color: var(--sub); margin: 0 0 8px 0; flex-grow: 1; }
.step-cra-ref { font-size: 0.78rem; color: var(--sub); margin-bottom: 8px; }
.btn-step-action { width: 100%; background: var(--accent); color: var(--accent-ink); border-color: var(--accent); font-weight: 600; }
.step-multi-buttons { display: flex; gap: 4px; flex-wrap: wrap; }
.btn-step-sub { flex: 1; font-size: 0.85rem; background: var(--panel); }
</style>

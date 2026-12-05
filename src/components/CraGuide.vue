<!-- src/components/CraGuide.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '../lib/i18n'

import type { ModeKey } from '../lib/modes'

const props = defineProps<{
  currentMode: ModeKey
}>()

const emit = defineEmits<{
  (e: 'select-mode', key: ModeKey): void
}>()

const { t } = useI18n()
const ui = computed(() => t.value.craGuideUi || {})
const isOpen = ref(true)

const toggleGuide = () => {
  isOpen.value = !isOpen.value
}

const selectMode = (key: ModeKey) => {
  emit('select-mode', key)
}
</script>

<template>
  <aside class="cra-guide-panel" :aria-label="ui.title">
    <div class="cra-guide-header" @click="toggleGuide">
      <div class="cra-guide-title">
        <span class="cra-icon">🇪🇺</span>
        <h3>{{ ui.title }}</h3>
        <span class="cra-badge">{{ ui.badge }}</span>
      </div>
      <button type="button" class="btn-toggle" :aria-expanded="isOpen">
        {{ isOpen ? ui.collapse : ui.expand }}
      </button>
    </div>

    <div v-if="isOpen" class="cra-guide-body">
      <p class="cra-intro">
        {{ ui.subtitle }}
      </p>

      <div class="cra-steps-grid">
        <!-- ステップ1 -->
        <div class="cra-step-card" :class="{ active: props.currentMode === 'securitytxt' }">
          <div class="step-badge">{{ ui.step }} 1</div>
          <h4 class="step-title">{{ ui.step1Title }}</h4>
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
        <div class="cra-step-card" :class="{ active: props.currentMode === 'cvd' }">
          <div class="step-badge">{{ ui.step }} 2</div>
          <h4 class="step-title">{{ ui.step2Title }}</h4>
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
        <div class="cra-step-card" :class="{ active: props.currentMode === 'sbom' }">
          <div class="step-badge">{{ ui.step }} 3</div>
          <h4 class="step-title">{{ ui.step3Title }}</h4>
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
        <div class="cra-step-card" :class="{ active: ['cvdprocess', 'vex', 'advisory', 'cvss'].includes(props.currentMode) }">
          <div class="step-badge">{{ ui.step }} 4</div>
          <h4 class="step-title">{{ ui.step4Title }}</h4>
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
  </aside>
</template>

<style scoped>
.cra-guide-panel {
  max-width: 1280px;
  margin: 12px auto 0;
  padding: 0 20px;
}
.cra-guide-header {
  background: var(--panel);
  border: 1px solid var(--accent);
  border-radius: 8px 8px 0 0;
  padding: 10px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  flex-wrap: wrap;
  gap: 8px;
}
.cra-guide-panel:has(.cra-guide-body:not(*)) .cra-guide-header {
  border-radius: 8px;
}
.cra-guide-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cra-icon {
  font-size: 1.2rem;
}
.cra-guide-title h3 {
  margin: 0;
  font-size: 0.98rem;
  color: var(--ink);
}
.cra-badge {
  font-size: 0.72rem;
  background: rgba(76, 184, 203, 0.15);
  color: var(--accent);
  border: 1px solid var(--accent);
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}
.btn-toggle {
  font-size: 0.8rem;
  padding: 4px 10px;
  background: var(--bg);
  border-color: var(--line);
}
.cra-guide-body {
  background: var(--panel);
  border: 1px solid var(--accent);
  border-top: none;
  border-radius: 0 0 8px 8px;
  padding: 14px 16px 18px;
}
.cra-intro {
  margin: 0 0 12px 0;
  font-size: 0.85rem;
  color: var(--sub);
}
.cra-steps-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 12px;
}
.cra-step-card {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  transition: all 0.2s ease;
}
.cra-step-card.active {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.step-badge {
  font-size: 0.72rem;
  font-weight: bold;
  color: var(--accent);
  text-transform: uppercase;
  margin-bottom: 4px;
}
.step-title {
  font-size: 0.92rem;
  margin: 0 0 6px 0;
  color: var(--ink);
}
.step-desc {
  font-size: 0.8rem;
  color: var(--sub);
  margin: 0 0 8px 0;
  line-height: 1.35;
  flex-grow: 1;
}
.step-cra-ref {
  font-size: 0.72rem;
  color: var(--sub);
  margin-bottom: 8px;
  opacity: 0.85;
}
.btn-step-action {
  width: 100%;
  font-size: 0.8rem;
  padding: 6px 10px;
  background: var(--accent);
  color: var(--accent-ink);
  border-color: var(--accent);
  font-weight: 600;
  text-align: center;
}
.step-multi-buttons {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.btn-step-sub {
  flex: 1;
  font-size: 0.75rem;
  padding: 4px 6px;
  background: var(--panel);
  border-color: var(--line);
}
.btn-step-sub:hover {
  border-color: var(--accent);
  color: var(--accent);
}
</style>

<!-- src/modes/CvssCalculatorMode.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '../lib/i18n'
import { 
  METRICS, 
  cvssScore, 
  severityOf, 
  type CvssAnyVersion,
  type Metrics, 
  parseCvss,
  buildVector 
} from '../lib/cvss'
import { METRICS4, DEFAULT_METRICS4, parseCvss4, buildVector4, cvss4Score } from '../lib/cvss4'
import OutputPanel from '../components/OutputPanel.vue'
import type { OutputTab } from '../lib/output'

const { lang, t } = useI18n()

const version = ref<CvssAnyVersion>('3.1')
const metrics = ref<Metrics>({
  AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U',
  C: 'H', I: 'H', A: 'H'
})

const vectorInput = ref('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')
const parseError = ref('')

const V3_DEFAULT: Metrics = { AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'H', I: 'H', A: 'H' }
const buildAny = (v: CvssAnyVersion, m: Metrics) => (v === '4.0' ? buildVector4(m) : buildVector(v, m))
// A vector of either family: v4.0 (base metrics only) or v3.0 / v3.1
const parseAny = (s: string): { version: CvssAnyVersion; metrics: Metrics } | null => {
  const m4 = parseCvss4(s)
  return m4 ? { version: '4.0', metrics: m4 } : parseCvss(s)
}

const currentVector = computed(() => buildAny(version.value, metrics.value))

const selectOption = (metricCode: string, optionCode: string) => {
  metrics.value = { ...metrics.value, [metricCode]: optionCode }
  vectorInput.value = buildAny(version.value, metrics.value)
  parseError.value = ''
}

const setVersion = (v: CvssAnyVersion) => {
  // v3.x and v4.0 have different metric sets: switching between the two families restarts from that family's defaults
  if ((v === '4.0') !== (version.value === '4.0')) metrics.value = { ...(v === '4.0' ? DEFAULT_METRICS4 : V3_DEFAULT) }
  version.value = v
  vectorInput.value = buildAny(v, metrics.value)
  parseError.value = ''
}

const applyVector = () => {
  const val = vectorInput.value
  if (typeof val !== 'string') {
    parseError.value = 'Invalid input'
    return
  }
  const parsed = parseAny(val.trim())
  if (parsed) {
    version.value = parsed.version
    metrics.value = parsed.metrics
    parseError.value = ''
  } else {
    parseError.value = t.value.cvssUi.invalidFormat
  }
}

const applyPreset = (presetVector: string) => {
  vectorInput.value = presetVector
  const parsed = parseAny(presetVector)
  if (parsed) {
    version.value = parsed.version
    metrics.value = parsed.metrics
    parseError.value = ''
  }
}

const score = computed(() => (version.value === '4.0' ? cvss4Score(metrics.value) : cvssScore(version.value, metrics.value)))
const severity = computed(() => severityOf(score.value))

// 言語に応じた深刻度ラベルの取得
const severityLabel = computed(() => {
  const key = severity.value.toLowerCase()
  return t.value.sev[key] || severity.value
})

// 言語に応じた各メトリック定義の動的生成
const localizedMetrics = computed(() => {
  if (version.value === '4.0') {
    const d4 = t.value.cvss4 || {}
    return METRICS4.map((m) => {
      const e = d4[m.code]
      return {
        code: m.code,
        name: e ? e[0] : m.code,
        desc: e ? e[1] : '',
        options: m.options.map((o) => ({ code: o, label: e?.[2]?.[o]?.[0] ?? o, desc: e?.[2]?.[o]?.[1] ?? '' })),
      }
    })
  }
  const i18nCvss = t.value.cvss || {}
  return METRICS.map((m) => {
    const loc = i18nCvss[m.code]
    const name = loc ? loc[0] : m.name
    const desc = loc ? loc[1] : m.desc
    const optMap = loc ? loc[2] : {}
    const options = m.options.map((opt) => {
      const oLoc = optMap[opt.code]
      return {
        code: opt.code,
        label: oLoc ? oLoc[0] : opt.label,
        desc: oLoc ? oLoc[1] : opt.desc
      }
    })
    return {
      code: m.code,
      name,
      desc,
      options
    }
  })
})

const tabs = computed<OutputTab[]>(() => [
  {
    id: 'markdown',
    label: 'Markdown',
    content: `### CVSS v${version.value} Assessment Result\n- **Score**: ${score.value.toFixed(1)} (${severityLabel.value})\n- **Vector**: \`${currentVector.value}\`\n`,
    ext: '.md',
    mime: 'text/markdown;charset=utf-8'
  },
  {
    id: 'json',
    label: 'JSON',
    content: JSON.stringify({
      version: version.value,
      vector: currentVector.value,
      score: score.value,
      severity: severity.value,
      metrics: metrics.value
    }, null, 2),
    ext: '.json',
    mime: 'application/json;charset=utf-8'
  }
])
</script>

<template>
  <div class="cols">
    <div class="panel calculator-main-panel">
      <h2>{{ t.ui.cvssl || 'CVSS v3.x Calculator' }}</h2>
      <p class="hint">{{ t.ui.cvsss || 'Select metrics or apply vector string directly.' }}</p>

      <!-- バージョン切替 -->
      <div class="bar version-bar">
        <div class="version-switch">
          <label class="radio-label">
            <input 
              type="radio" 
              name="cvss-ver" 
              class="radio-input"
              :checked="version === '3.1'" 
              @change="setVersion('3.1')" 
            /> CVSS v3.1
          </label>
          <label class="radio-label">
            <input 
              type="radio" 
              name="cvss-ver" 
              class="radio-input"
              :checked="version === '3.0'" 
              @change="setVersion('3.0')" 
            /> CVSS v3.0
          </label>
          <label class="radio-label">
            <input 
              type="radio" 
              name="cvss-ver" 
              class="radio-input"
              :checked="version === '4.0'" 
              @change="setVersion('4.0')" 
            /> CVSS v4.0
          </label>
        </div>
      </div>

      <!-- ベクトル直接入力 -->
      <div class="row vector-row">
        <div class="vector-input-wrap">
          <input 
            type="text" 
            v-model="vectorInput" 
            placeholder="CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H" 
            @keyup.enter="applyVector"
            class="vector-input"
          />
          <button type="button" class="primary" @click="applyVector">
            {{ t.cvssUi.apply }}
          </button>
        </div>
      </div>
      <p v-if="parseError" class="hint warn parse-error">{{ parseError }}</p>
      <p v-if="version === '4.0'" class="hint">{{ t.cvssUi.v4Scope }} {{ t.cvssUi.v4Credit }} <a href="./THIRD_PARTY_NOTICES.md" target="_blank" rel="noopener">{{ t.cvssUi.noticesLink }}</a></p>

      <!-- スコアタワー -->
      <div class="score-tower" :data-severity="severity">
        <div class="score-number">{{ score.toFixed(1) }}</div>
        <div class="score-badge">{{ severityLabel }} ({{ severity }})</div>
      </div>

      <!-- お助けシナリオプリセット -->
      <div class="preset-section">
        <label class="scenario-title">{{ t.cvssUi.scenariosTitle }}</label>
        <div class="preset-cards">
          <div class="preset-card" @click="applyPreset('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')">
            <div class="preset-header">{{ t.cvssUi.scenarioRceTitle }}</div>
            <div class="preset-desc">{{ t.cvssUi.scenarioRceDesc }}</div>
          </div>

          <div class="preset-card" @click="applyPreset('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N')">
            <div class="preset-header">{{ t.cvssUi.scenarioXssTitle }}</div>
            <div class="preset-desc">{{ t.cvssUi.scenarioXssDesc }}</div>
          </div>

          <div class="preset-card" @click="applyPreset('CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')">
            <div class="preset-header">{{ t.cvssUi.scenarioAdjTitle }}</div>
            <div class="preset-desc">{{ t.cvssUi.scenarioAdjDesc }}</div>
          </div>

          <div class="preset-card" @click="applyPreset('CVSS:3.1/AV:L/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H')">
            <div class="preset-header">{{ t.cvssUi.scenarioPrivTitle }}</div>
            <div class="preset-desc">{{ t.cvssUi.scenarioPrivDesc }}</div>
          </div>
        </div>
      </div>

      <!-- メトリック選択カード群 -->
      <div class="metrics-grid">
        <fieldset v-for="def in localizedMetrics" :key="def.code">
          <legend>{{ def.name }}</legend>
          <p class="mdesc">{{ def.desc }}</p>
          <div class="opt-list">
            <label
              v-for="opt in def.options"
              :key="opt.code"
              class="opt metric-opt-label"
              :class="{ 'active-opt': metrics[def.code] === opt.code }"
              @click="selectOption(def.code, opt.code)"
            >
              <input
                type="radio"
                :name="def.code"
                :value="opt.code"
                :checked="metrics[def.code] === opt.code"
                @change.stop="selectOption(def.code, opt.code)"
              />
              <span :class="{ on: metrics[def.code] === opt.code }" class="mono-code">[{{ opt.code }}] {{ opt.label }}</span>
              <span class="od opt-desc">{{ opt.desc }}</span>
            </label>
          </div>
        </fieldset>
      </div>
    </div>

    <!-- 右側：共通 OutputPanel -->
    <div class="panel out">
      <OutputPanel :tabs="tabs" base-name="cvss-assessment" />
    </div>
  </div>
</template>

<style scoped>
.version-bar {
  margin-top: 14px;
}
.version-switch {
  display: flex;
  gap: 12px;
  align-items: center;
}
.radio-label {
  margin: 0;
  cursor: pointer;
}
.radio-input {
  width: auto;
  margin-right: 4px;
}
.vector-row {
  margin-top: 8px;
}
.vector-input-wrap {
  display: flex;
  gap: 8px;
  width: 100%;
  grid-column: span 2;
}
.vector-input {
  font-family: monospace;
  flex: 1;
}
.parse-error {
  margin-top: 4px;
}
.scenario-title {
  margin-top: 0;
}
.opt-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
}
.metric-opt-label {
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 2px;
  margin: 2px 0;
}
.mono-code {
  font-family: monospace;
}
.opt-desc {
  color: var(--sub);
  font-size: 0.8rem;
}

.score-tower {
  margin-top: 14px;
  padding: 16px;
  border-radius: 2px;
  background: var(--bg);
  border: 1px solid var(--line);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.score-number {
  font-size: 2.5rem;
  font-weight: bold;
  line-height: 1;
  color: var(--ink);
}
.score-badge {
  padding: 3px 10px;
  border-radius: 2px;
  font-weight: 600;
  font-size: 0.85rem;
  background: var(--line);
  color: var(--ink);
}
.score-tower[data-severity="CRITICAL"] .score-badge { background: var(--sev-critical); color: var(--sev-critical-ink); }
.score-tower[data-severity="HIGH"] .score-badge { background: var(--sev-high); color: var(--sev-high-ink); }
.score-tower[data-severity="MEDIUM"] .score-badge { background: var(--sev-medium); color: var(--sev-medium-ink); }
.score-tower[data-severity="LOW"] .score-badge { background: var(--sev-low); color: var(--sev-low-ink); }
.score-tower[data-severity="NONE"] .score-badge { background: var(--sev-none); color: var(--sev-none-ink); }

.preset-section {
  margin-top: 14px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.preset-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 8px;
}
.preset-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 8px 10px;
  cursor: pointer;

  display: flex;
  flex-direction: column;
  gap: 3px;
}
.preset-card:hover {
  border-color: var(--accent);
  background: rgba(76, 184, 203, 0.08);
}
.preset-header {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--ink);
}
.preset-desc {
  font-size: 0.75rem;
  color: var(--sub);
  line-height: 1.3;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.opt.active-opt {
  background: rgba(76, 184, 203, 0.12);
  border: 1px solid var(--accent);
}
</style>

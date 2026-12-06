<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '../lib/i18n'
import { DELIMITER_NAME, type Delimiter } from '../lib/table'

const props = defineProps<{
  delimiter: Delimiter
  preview: string[][]
  fields: string[]
  mapping: string[]
  hasHeader: boolean
  rowCount: number
}>()
const emit = defineEmits<{
  (e: 'update:mapping', v: string[]): void
  (e: 'update:hasHeader', v: boolean): void
}>()

const { t } = useI18n()
const o = computed(() => t.value.out)
const columns = computed(() => Math.max(props.mapping.length, ...props.preview.map((r) => r.length), 0))
const delimName = computed(() => o.value['delim_' + DELIMITER_NAME[props.delimiter]])

function setColumn(i: number, v: string) {
  const m = [...props.mapping]
  while (m.length < columns.value) m.push('')
  m[i] = v
  emit('update:mapping', m)
}
const used = computed(() => new Set(props.mapping.filter(Boolean)))
const duplicate = computed(() => props.mapping.filter(Boolean).length !== used.value.size)
const noName = computed(() => !used.value.has('name'))
</script>

<template>
  <div class="mapper" role="group" :aria-label="o.mapHead">
    <p class="hint">
      {{ o.mapDelim.replace('{d}', delimName).replace('{n}', String(rowCount)) }}
    </p>
    <label class="chk">
      <input type="checkbox" :checked="hasHeader" @change="emit('update:hasHeader', ($event.target as HTMLInputElement).checked)" />
      {{ o.mapHeader }}
    </label>
    <div class="scroll">
      <table>
        <caption class="sr">{{ o.mapPreview }}</caption>
        <thead>
          <tr>
            <th v-for="i in columns" :key="i" scope="col">
              <select
                :aria-label="o.mapColumn.replace('{n}', String(i))"
                :value="mapping[i - 1] || ''"
                @change="setColumn(i - 1, ($event.target as HTMLSelectElement).value)"
              >
                <option value="">{{ o.mapIgnore }}</option>
                <option v-for="f in fields" :key="f" :value="f">{{ o['fld_' + f] }}</option>
              </select>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, ri) in preview" :key="ri" :class="{ head: hasHeader && ri === 0 }">
            <td v-for="i in columns" :key="i">{{ r[i - 1] ?? '' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="noName" class="warn">{{ o.mapNoName }}</p>
    <p v-if="duplicate" class="warn">{{ o.mapDup }}</p>
  </div>
</template>

<style scoped>
.mapper { margin: 8px 0; }
.chk { display: flex; gap: 6px; align-items: center; font-weight: 400; margin: 4px 0; }
.chk input { width: auto; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; font-size: 0.85rem; width: 100%; }
th, td { border: 1px solid var(--line); padding: 3px 6px; text-align: left; vertical-align: top; max-width: 16em; overflow-wrap: anywhere; }
th { background: var(--bg); font-weight: 400; }
th select { width: 100%; min-width: 8em; }
tr.head td { color: var(--sub); font-style: italic; }
.sr { position: absolute; left: -999px; }
</style>

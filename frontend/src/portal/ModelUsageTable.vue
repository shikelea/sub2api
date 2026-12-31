<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, type ChartOptions } from 'chart.js'
import type { ModelStat } from '@/types'
import { formatCostFixed, formatNumberLocaleString } from '@/utils/format'
import BaseDialog from '@/components/common/BaseDialog.vue'
import MyModelTrend from './MyModelTrend.vue'
import { usePortal } from './portal'
ChartJS.register(ArcElement, Tooltip, Legend)
const props = defineProps<{
  models: ModelStat[]
  startDate: string
  endDate: string
  keyId?: number
  groupId?: number
  granularity: 'hour' | 'day'
}>()
const { tr } = usePortal()
const { t } = useI18n()
const metric = ref<'requests' | 'total_tokens'>('requests')
const selected = ref<ModelStat>()
const columns = computed(
  () =>
    [
      { id: 'requests', label: tr('调用次数', 'Requests') },
      { id: 'total_tokens', label: tr('全部 Token', 'Total tokens') },
      { id: 'input_tokens', label: t('dashboard.input') },
      { id: 'cache_creation_tokens', label: tr('缓存创建', 'Cache writes') },
      { id: 'cache_read_tokens', label: tr('缓存命中', 'Cache reads') },
      { id: 'hitRate', label: tr('缓存命中率', 'Cache hit rate') },
      { id: 'output_tokens', label: t('dashboard.output') },
      { id: 'actual_cost', label: t('dashboard.actual') },
      { id: 'cost', label: t('dashboard.standard') },
    ] as const,
)
type Column = (typeof columns.value)[number]['id']
const sort = ref<Column>('requests')
const descending = ref(true)
function value(row: ModelStat, id: Column) {
  if (id !== 'hitRate') return row[id] ?? 0
  const total = row.input_tokens + row.cache_read_tokens + row.cache_creation_tokens
  return total ? (100 * row.cache_read_tokens) / total : 0
}
function format(row: ModelStat, id: Column) {
  const n = value(row, id)
  if (id === 'hitRate') return n.toFixed(2) + '%'
  if (id === 'cost' || id === 'actual_cost') return '$' + formatCostFixed(n)
  return formatNumberLocaleString(n)
}
function orderBy(id: Column) {
  descending.value = sort.value === id ? !descending.value : true
  sort.value = id
}
const rows = computed(() =>
  [...props.models].sort(
    (a, b) => (value(a, sort.value) - value(b, sort.value)) * (descending.value ? -1 : 1),
  ),
)
const chart = computed(() => ({
  labels: props.models.map((m) => m.model),
  datasets: [
    {
      data: props.models.map((m) => m[metric.value]),
      backgroundColor: [
        '#304dff',
        '#5386fd',
        '#83b9ff',
        '#96d8ff',
        '#8988fa',
        '#6092ba',
        '#39bcb9',
        '#efba5d',
      ],
    },
  ],
}))
const options: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: { legend: { display: false } },
  onClick: (_, elements) => {
    if (elements.length) selected.value = props.models[elements[0].index]
  },
}
</script>
<template>
  <div v-if="!models.some((m) => m.requests || m.total_tokens)" class="empty">
    {{ t('dashboard.noDataAvailable') }}
  </div>
  <div v-else class="distribution">
    <section class="model-ring">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold">{{ t('dashboard.modelDistribution') }}</h3>
        <div class="flex rounded-lg bg-gray-100 p-1 text-xs dark:bg-dark-700">
          <button
            v-for="mode in ['requests', 'total_tokens'] as const"
            :key="mode"
            :aria-pressed="metric === mode"
            class="rounded-md px-3 py-1"
            :class="{ 'bg-white shadow-sm dark:bg-dark-900': metric === mode }"
            @click="metric = mode"
          >
            {{ mode === 'requests' ? tr('按次数', 'Requests') : tr('按 Token', 'Tokens') }}
          </button>
        </div>
      </div>

      <div class="mx-auto mt-4 h-44 w-44 shrink-0">
        <Doughnut v-if="models.some((m) => m[metric] > 0)" :data="chart" :options="options" />
        <div v-else class="grid h-full place-items-center text-xs text-gray-500">
          {{ t('dashboard.noDataAvailable') }}
        </div>
      </div>
    </section>
    <div class="model-rows max-h-72 w-full min-w-0 overflow-auto">
      <table class="w-full text-right text-xs">
        <thead>
          <tr>
            <th class="left-0 z-10 text-left">{{ t('dashboard.model') }}</th>
            <th
              v-for="col in columns"
              :key="col.id"
              :aria-sort="sort === col.id ? (descending ? 'descending' : 'ascending') : 'none'"
            >
              <button @click="orderBy(col.id)">
                {{ col.label }} {{ sort === col.id ? (descending ? '↓' : '↑') : '↕' }}
              </button>
            </th>
            <th class="right-0 z-10">{{ tr('操作', 'Action') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.model">
            <td class="sticky left-0 max-w-40 truncate text-left" :title="row.model">
              <button @click="selected = row">{{ row.model }}</button>
            </td>
            <td v-for="col in columns" :key="col.id">{{ format(row, col.id) }}</td>
            <td class="sticky right-0">
              <button class="text-blue-600 dark:text-blue-300" @click="selected = row">
                {{ tr('详情', 'Details') }} ›
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <BaseDialog :show="!!selected" :title="selected?.model || ''" width="wide" @close="selected = undefined"
      ><template v-if="selected"
        ><p class="text-xs text-gray-500">{{ startDate }} — {{ endDate }}</p>
        <dl class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div v-for="col in columns" :key="col.id" class="rounded-xl bg-gray-50 p-3 dark:bg-dark-700">
            <dt class="text-xs text-gray-500 dark:text-gray-300">{{ col.label }}</dt>
            <dd class="mt-2 font-semibold">{{ format(selected, col.id) }}</dd>
          </div>
        </dl>
        <MyModelTrend
          :model="selected.model"
          :range="{
            start_date: startDate,
            end_date: endDate,
            granularity,
            api_key_id: keyId,
            group_id: groupId,
          }" /></template
    ></BaseDialog>
  </div>
</template>
<style scoped>
.distribution {
  display: grid;
  grid-template-columns: 268px minmax(0, 1fr);
  gap: 10px;
}
.model-ring,
.model-rows,
.empty {
  border-radius: 11px;
  background: var(--sheet);
  padding: 12px;
}
.empty {
  display: grid;
  place-items: center;
  min-height: 215px;
  color: var(--muted);
}
.model-ring button {
  padding: 4px 7px;
}
.model-rows {
  padding: 0 10px;
}
.model-rows td button:hover {
  text-decoration: underline;
}
.model-rows tr:hover td {
  background: var(--frame);
}
@media (max-width: 920px) {
  .distribution {
    grid-template-columns: minmax(0, 1fr);
  }
}
th,
td.sticky {
  background: var(--sheet, #fff);
}
th {
  position: sticky;
  top: 0;
  font-weight: 500;
  color: #8290a6;
}
td {
  border-top: 1px solid #8e9ab322;
  font-variant-numeric: tabular-nums;
}
th button:hover {
  color: #3456ff;
}
</style>

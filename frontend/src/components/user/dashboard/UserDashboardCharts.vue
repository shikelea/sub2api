<script setup lang="ts">
import Select from '@/components/common/Select.vue'
import { computed, ref } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  type ChartOptions,
} from 'chart.js'
import type { TrendDataPoint, ModelStat } from '@/types'
import { usePortal } from '@/portal/portal'
import { comparisonRange, usageSeries } from '@/portal/usageRange'
import ModelUsageTable from '@/portal/ModelUsageTable.vue'
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)
const props = defineProps<{
  loading: boolean
  startDate: string
  endDate: string
  granularity: 'day' | 'hour'
  trend: TrendDataPoint[]
  previous?: TrendDataPoint[]
  models: ModelStat[]
  keyId?: number
  groupId?: number
}>()
defineEmits<{ 'update:granularity': [value: 'hour' | 'day'] }>()
const { tr } = usePortal()
const metric = ref<'requests' | 'total_tokens'>('requests')
const span = computed(() => comparisonRange(props.startDate, props.endDate))
const current = computed(() =>
  usageSeries(props.startDate, span.value.days, props.granularity === 'hour', props.trend, metric.value),
)
const previous = computed(() =>
  usageSeries(
    span.value.start_date,
    span.value.days,
    props.granularity === 'hour',
    props.previous ?? [],
    metric.value,
  ),
)
const data = computed(() => ({
  labels: current.value.labels,
  datasets: [
    {
      label: tr('本期', 'Current'),
      data: current.value.values,
      borderColor: '#4166f5',
      backgroundColor: '#4166f5',
      borderWidth: 1.7,
    },
    ...(props.previous
      ? [
          {
            label: tr('上期', 'Previous'),
            data: previous.value.values,
            borderColor: '#99a4b9',
            backgroundColor: '#99a4b9',
            borderDash: [5, 5],
            borderWidth: 1.4,
          },
        ]
      : []),
  ],
}))
const options = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { mode: 'index', intersect: false },
  elements: {
    point: { radius: current.value.labels.length < 16 ? 2.5 : 0, hoverRadius: 4 },
    line: { tension: 0.15 },
  },
  scales: {
    x: {
      border: { display: false },
      grid: { display: false },
      ticks: {
        color: '#858c99',
        maxRotation: 0,
        maxTicksLimit: 10,
        callback: (_, index) => current.value.labels[index]?.slice(5),
      },
    },
    y: {
      beginAtZero: true,
      suggestedMax: 1,
      border: { display: false },
      grid: { color: '#8793ab17' },
      ticks: { color: '#858c99', precision: 0, maxTicksLimit: 6 },
    },
  },
  plugins: {
    legend: { position: 'bottom', labels: { color: '#858c99', boxHeight: 2, boxWidth: 16, padding: 16 } },
    tooltip: {
      callbacks: {
        title: (items) => {
          const i = items[0]?.dataIndex
          return props.previous
            ? current.value.labels[i] + ' / ' + previous.value.labels[i]
            : current.value.labels[i]
        },
      },
    },
  },
}))
</script>
<template>
  <section class="panel">
    <header>
      <h3>{{ tr('使用趋势', 'Usage trend') }}</h3>
      <small>{{ startDate }} — {{ endDate }}</small>
      <div class="trend-options">
        <Select
          :model-value="granularity"
          :aria-label="tr('时间粒度', 'Interval')"
          :options="[
            { value: 'day', label: tr('按日', 'Daily') },
            { value: 'hour', label: tr('按小时', 'Hourly') },
          ]"
          @change="$emit('update:granularity', $event === 'hour' ? 'hour' : 'day')"
        />
        <div class="metric-toggle">
          <button
            v-for="mode in ['requests', 'total_tokens'] as const"
            :key="mode"
            :aria-pressed="metric === mode"
            @click="metric = mode"
          >
            {{ mode === 'requests' ? tr('请求次数', 'Requests') : 'Token' }}
          </button>
        </div>
      </div>
    </header>
    <div class="graph">
      <span v-if="loading">{{ tr('加载中…', 'Loading…') }}</span
      ><Line
        v-else
        :data="data"
        :options="options"
        :aria-label="tr('本期与上期用量趋势', 'Current and previous usage')"
      />
    </div>
  </section>
  <section class="panel">
    <header>
      <h3>{{ tr('模型用量', 'Model usage') }}</h3>
      <small v-if="models.length && !loading">{{
        tr('点击模型查看用量详情', 'Select a model for details')
      }}</small>
    </header>
    <div v-if="loading" class="graph">{{ tr('加载中…', 'Loading…') }}</div>
    <ModelUsageTable
      v-else
      :models="models"
      :start-date="startDate"
      :end-date="endDate"
      :granularity="granularity"
      :key-id="keyId"
      :group-id="groupId"
    />
  </section>
</template>
<style scoped>
.panel {
  background: var(--frame);
  padding: 4px;
  border-radius: 14px;
  min-width: 0;
}
header,
.trend-options,
.metric-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
}
header {
  padding: 7px 12px 10px;
  min-height: 42px;
  flex-wrap: wrap;
}
h3 {
  font-weight: 600;
}
small {
  color: var(--muted);
  font-size: 12px;
}
.trend-options {
  margin-left: auto;
  font-size: 12px;
}
.trend-options :deep(.select-trigger) {
  background: var(--sheet);
  padding: 4px 7px;
  border: 1px solid var(--edge);
  border-radius: 7px;
}
.metric-toggle {
  white-space: nowrap;
  background: var(--edge);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}
.metric-toggle button {
  padding: 4px 11px;
  border-radius: 6px;
  color: var(--muted);
}
.metric-toggle button[aria-pressed='true'] {
  background: var(--sheet);
  color: var(--ink);
  font-weight: 550;
  box-shadow: 0 1px 3px #0001;
}
.graph {
  height: clamp(234px, 29vh, 320px);
  padding: 14px 14px 4px;
  background: var(--sheet);
  border-radius: 11px;
  display: grid;
  place-items: center;
  min-width: 0;
  position: relative;
  color: var(--muted);
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}
@media (max-width: 650px) {
  header small {
    display: none;
  }
  .trend-options {
    gap: 4px;
  }
  .metric-toggle button {
    padding: 4px 7px;
  }
  .graph {
    padding: 8px;
  }
}
</style>

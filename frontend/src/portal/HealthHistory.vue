<script setup lang="ts">
import { computed } from 'vue'
import type { HealthRow } from './modelHealth'
import { usePortal } from './portal'
const props = defineProps<{ row: HealthRow; v2: boolean }>()
const { tr } = usePortal()
const charts = computed(() => {
  const specs = [
    { key: 'latency', label: props.v2 ? 'TTFT · P50' : tr('响应时间', 'Response time'), unit: 'ms' },
    { key: 'duration', label: tr('端到端延迟 · P50', 'Duration · P50'), unit: 'ms' },
    { key: 'cache', label: tr('缓存命中率', 'Cache hit rate'), unit: '%' },
    { key: 'success', label: tr('请求成功率', 'Request success rate'), unit: '%' },
  ] as const
  return specs
    .map((spec) => {
      const samples = props.row.points.map((p) => p[spec.key])
      const values = samples.filter((v): v is number => v != null && Number.isFinite(v))
      const max = spec.unit === '%' ? 100 : Math.max(1, ...values)
      const line = samples
        .map((v, i) =>
          v == null
            ? ''
            : (samples[i - 1] == null ? 'M' : 'L') +
              (i * 500) / (samples.length - 1) +
              ',' +
              (100 - (96 * v) / max),
        )
        .join(' ')
      return { ...spec, line, max, latest: samples.at(-1), count: values.length }
    })
    .filter((s) => s.count > 1)
})
</script>
<template>
  <div class="grid gap-4 md:grid-cols-2">
    <figure
      v-for="chart in charts"
      :key="chart.key"
      class="rounded-xl border border-gray-100 p-5 dark:border-dark-700"
    >
      <figcaption class="flex flex-wrap justify-between gap-2">
        {{ chart.label
        }}<b>{{ chart.latest == null ? '—' : Number(chart.latest.toFixed(2)) + chart.unit }}</b>
      </figcaption>
      <small>{{ chart.max.toFixed(0) }} {{ chart.unit }}</small>
      <svg
        viewBox="0 0 500 102"
        preserveAspectRatio="none"
        class="h-28 w-full"
        role="img"
        :aria-label="row.name + ' ' + chart.label"
      >
        <path d="M0 3H500 M0 52H500 M0 100H500" stroke="#98a4b62b" stroke-dasharray="5 4" />
        <path
          :d="chart.line"
          stroke="#4977f6"
          stroke-width="2"
          fill="none"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <div class="flex justify-between">
        <small>{{ new Date(row.points[0].time).toLocaleString() }}</small
        ><small>{{ new Date(row.points[row.points.length - 1].time).toLocaleString() }}</small>
      </div>
    </figure>
  </div>
</template>
<style scoped>
small {
  font-size: 11px;
  opacity: 0.65;
}
</style>

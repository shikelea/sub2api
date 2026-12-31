<script setup lang="ts">
import { ref, watch } from 'vue'
import { getDashboardTrend, type TrendResponse } from '@/api/usage'
import { formatDateLocalInput } from '@/utils/format'
import { usePortal } from './portal'
import TokenUsageTrend from '@/components/charts/TokenUsageTrend.vue'
const props = defineProps<{
  model: string
  range?: {
    start_date: string
    end_date: string
    granularity: 'hour' | 'day'
    api_key_id?: number
    group_id?: number
  }
}>()
const { tr } = usePortal()
const days = ref(7)
const loading = ref(false)
const failed = ref(false)
const trend = ref<TrendResponse['trend']>([])
watch(
  () => [props.model, days.value, props.range],
  async (_, __, invalidate) => {
    let stale = false
    invalidate(() => {
      stale = true
    })
    loading.value = true
    failed.value = false
    trend.value = []
    const start = new Date()
    start.setDate(start.getDate() - days.value + 1)
    try {
      const data = await getDashboardTrend({
        model: props.model,
        start_date: formatDateLocalInput(start),
        end_date: formatDateLocalInput(new Date()),
        granularity: days.value === 1 ? 'hour' : 'day',
        ...props.range,
      })
      if (!stale) trend.value = data.trend || []
    } catch {
      if (!stale) failed.value = true
    } finally {
      if (!stale) loading.value = false
    }
  },
  { immediate: true },
)
</script>
<template>
  <section class="my-8">
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-lg font-semibold">{{ tr('我的调用趋势', 'My usage trend') }}</h2>
      <select
        v-if="!range"
        v-model="days"
        class="rounded-lg border border-gray-200 bg-transparent px-3 py-2 dark:border-dark-700"
        :aria-label="tr('统计范围', 'Date range')"
      >
        <option v-for="n in [1, 7, 30]" :key="n" :value="n">
          {{ n === 1 ? tr('今天', 'Today') : tr('近' + n + '天', 'Last ' + n + ' days') }}
        </option>
      </select>
    </div>
    <p v-if="failed">{{ tr('暂时无法读取用量。', 'Usage unavailable.') }}</p>
    <TokenUsageTrend v-else :trend-data="trend" :loading="loading" allow-requests />
  </section>
</template>

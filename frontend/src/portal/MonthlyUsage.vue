<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { getDashboardModels } from '@/api/usage'
import type { ModelStat } from '@/types'
import { usePortal } from './portal'
const { tr } = usePortal()
const now = new Date()
const pad = (n: number) => String(n).padStart(2, '0')
const current = now.getFullYear() + '-' + pad(now.getMonth() + 1)
const month = ref(current)
const expanded = ref(false)
const rows = ref<ModelStat[]>([])
const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })
const totals = computed(() =>
  rows.value.reduce(
    (sum, row) => ({
      requests: sum.requests + row.requests,
      total_tokens: sum.total_tokens + row.total_tokens,
      cost: sum.cost + row.cost,
      actual_cost: sum.actual_cost + row.actual_cost,
    }),
    { requests: 0, total_tokens: 0, cost: 0, actual_cost: 0 },
  ),
)
watch(
  [month, retry],
  async ([value], _, cleanup) => {
    let active = true
    cleanup(() => {
      active = false
    })
    rows.value = []
    failed.value = false
    loading.value = false
    if (!/^\d{4}-(0[1-9]|1[012])$/.test(value) || value > current) return
    const [year, m] = value.split('-').map(Number)
    const day = value === current ? now.getDate() : new Date(year, m, 0).getDate()
    loading.value = true
    try {
      const result = await getDashboardModels({
        start_date: value + '-01',
        end_date: value + '-' + pad(day),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      if (active) rows.value = result.models ?? []
    } catch {
      if (active) failed.value = true
    } finally {
      if (active) loading.value = false
    }
  },
  { immediate: true },
)
</script>
<template>
  <section class="card p-5">
    <div class="flex flex-wrap items-center gap-3">
      <h2 class="font-semibold">{{ tr('每月用量费用', 'Monthly usage') }} · USD</h2>
      <input
        type="month"
        class="rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-dark-600"
        :aria-label="tr('月份', 'Month')"
        v-model="month"
        :max="current"
      />
      <button
        v-if="rows.length"
        class="ml-auto text-sm"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ tr('按模型查看', 'By model') }} {{ expanded ? '−' : '+' }}
      </button>
    </div>
    <div v-if="loading" class="py-6" role="status">{{ tr('正在统计…', 'Loading…') }}</div>
    <button v-else-if="failed" class="py-6" @click="retry++">
      {{ tr('统计加载失败，点击重试', 'Could not load usage. Retry') }}
    </button>
    <p v-else-if="!rows.length" class="py-6 text-sm opacity-70">
      {{
        !month || month > current
          ? tr('请选择本月或更早月份', 'Choose this month or earlier')
          : tr('本月暂无调用记录', 'No requests for this month')
      }}
    </p>
    <template v-else>
      <dl class="my-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          v-for="[label, amount] in [
            [tr('实际扣除', 'Actual cost'), money.format(totals.actual_cost)],
            [tr('标准费用', 'Standard cost'), money.format(totals.cost)],
            [tr('请求数', 'Requests'), totals.requests.toLocaleString()],
            ['Tokens', totals.total_tokens.toLocaleString()],
          ]"
          :key="label"
          class="rounded-xl bg-gray-50 p-4 dark:bg-dark-700"
        >
          <dt class="text-xs opacity-70">{{ label }}</dt>
          <dd class="mt-2 break-all text-xl font-semibold tabular-nums">{{ amount }}</dd>
        </div>
      </dl>
      <div v-if="expanded" class="mb-4 overflow-x-auto">
        <table class="w-full whitespace-nowrap text-right text-sm">
          <thead>
            <tr>
              <th class="text-left">{{ tr('模型', 'Model') }}</th>
              <th>{{ tr('请求数', 'Requests') }}</th>
              <th>Tokens</th>
              <th>{{ tr('标准费用', 'Standard cost') }}</th>
              <th>{{ tr('实际扣除', 'Actual cost') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.model">
              <td class="text-left">{{ row.model }}</td>
              <td>{{ row.requests.toLocaleString() }}</td>
              <td>{{ row.total_tokens.toLocaleString() }}</td>
              <td>{{ money.format(row.cost) }}</td>
              <td>{{ money.format(row.actual_cost) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
    <p class="text-xs opacity-70">
      {{
        tr(
          '按本地时区汇总模型调用费用。下方订单单独列出，切换月份不会筛选订单。',
          'Usage is grouped by local time. The month selection does not filter orders below.',
        )
      }}
    </p>
  </section>
</template>
<style scoped>
td,
th {
  padding: 10px 12px;
  border-bottom: 1px solid var(--edge);
}
</style>

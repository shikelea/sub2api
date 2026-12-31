<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import DateRangePicker from '@/components/common/DateRangePicker.vue'
import Icon from '@/components/icons/Icon.vue'
import UserDashboardStats from '@/components/user/dashboard/UserDashboardStats.vue'
import UserDashboardCharts from '@/components/user/dashboard/UserDashboardCharts.vue'
import { usageAPI, type UserDashboardStats as AccountStats } from '@/api/usage'
import { list as listKeys } from '@/api/keys'
import { getMyPlatformQuotas } from '@/api/user'
import type { TrendDataPoint, ModelStat, PlatformQuotaItem } from '@/types'
import { formatCompactNumber, formatDateLocalInput } from '@/utils/format'
import { usePortal } from '@/portal/portal'
import { comparisonRange, usageSummary, change } from '@/portal/usageRange'
const { tr, auth } = usePortal()
const today = new Date()
const end = ref(formatDateLocalInput(today))
today.setDate(today.getDate() - 6)
const start = ref(formatDateLocalInput(today))
const granularity = ref<'day' | 'hour'>('day')
const groupId = ref<number>(),
  keyId = ref<number>()
const keys = ref<{ id: number; name: string; group: number | null; groupName?: string }[]>([])
const groups = computed(() => [
  ...new Map(
    keys.value.filter((k) => k.group != null).map((k) => [k.group!, k.groupName || '#' + k.group]),
  ).entries(),
])
const available = computed(() => keys.value.filter((k) => !groupId.value || k.group === groupId.value))
const stats = ref<AccountStats>()
const quotas = ref<PlatformQuotaItem[]>([])
const loading = ref(true),
  failed = ref(false),
  filtersFailed = ref(false)
const models = ref<ModelStat[]>([]),
  priorModels = ref<ModelStat[]>()
const trend = ref<TrendDataPoint[]>([]),
  prior = ref<TrendDataPoint[]>()
const range = computed(() => comparisonRange(start.value, end.value))
const labels = computed(() => [
  tr('调用模型数', 'Models used'),
  tr('请求次数', 'Requests'),
  tr('Token 总数', 'Total tokens'),
  tr('平均每次请求', 'Tokens per request'),
])
const icons = ['cube', 'chartBar', 'database', 'bolt'] as const
const cards = computed(() => {
  const current = usageSummary(models.value)
  const previous = priorModels.value ? usageSummary(priorModels.value) : undefined
  return current.map((n, i) => ({
    label: labels.value[i],
    value: n >= 100000 ? formatCompactNumber(n) : Math.round(n).toLocaleString(),
    full: Math.round(n).toLocaleString(),
    change: previous ? change(n, previous[i]) : '—',
    icon: icons[i],
  }))
})
let revision = 0
async function load() {
  const id = ++revision
  const span = range.value
  failed.value = false
  if (!Number.isFinite(span.days) || span.days < 1) {
    loading.value = false
    failed.value = true
    return
  }
  loading.value = true
  const filters = { api_key_id: keyId.value, group_id: groupId.value }
  const params = { ...filters, start_date: start.value, end_date: end.value }
  const last = { ...filters, start_date: span.start_date, end_date: span.end_date }
  const unit = granularity.value
  try {
    const [m, t, pm, pt] = await Promise.all([
      usageAPI.getDashboardModels(params),
      usageAPI.getDashboardTrend({ ...params, granularity: unit }),
      usageAPI.getDashboardModels(last).catch(() => null),
      usageAPI.getDashboardTrend({ ...last, granularity: unit }).catch(() => null),
    ])
    if (id !== revision) return
    models.value = m.models ?? []
    trend.value = t.trend ?? []
    priorModels.value = pm?.models
    prior.value = pt?.trend
  } catch {
    if (id === revision) failed.value = true
  } finally {
    if (id === revision) loading.value = false
  }
}
async function account() {
  void auth.refreshUser().catch(() => {})
  void usageAPI
    .getDashboardStats()
    .then((result) => (stats.value = result))
    .catch(() => (stats.value = undefined))
  void getMyPlatformQuotas()
    .then((result) => (quotas.value = result.platform_quotas ?? []))
    .catch(() => (quotas.value = []))
  filtersFailed.value = false
  const list: typeof keys.value = []
  try {
    for (let page = 1; ; page++) {
      const data = await listKeys(page, 100)
      if (!data.items?.length) break
      list.push(
        ...data.items.map((k) => ({ id: k.id, name: k.name, group: k.group_id, groupName: k.group?.name })),
      )
      if (!data.pages || page >= data.pages) break
    }
    keys.value = list
  } catch {
    filtersFailed.value = true
  }
}
function refresh() {
  void load()
  void account()
}
watch([start, end], () => {
  granularity.value = range.value.days <= 2 ? 'hour' : 'day'
})
watch([start, end, granularity, keyId, groupId], load, { flush: 'post' })
onMounted(refresh)
</script>
<template>
  <AppLayout
    ><section class="usage-board">
      <header>
        <div class="title">
          <h2>{{ tr('用量', 'Usage') }}</h2>
          <small>{{ tr('按模型查看请求和 Token 用量', 'Requests and tokens by model') }}</small>
        </div>
        <DateRangePicker
          :two-day-label="tr('近 2 天', 'Last 2 days')"
          v-model:start-date="start"
          v-model:end-date="end"
        />
        <select
          v-if="groups.length"
          v-model="groupId"
          :aria-label="tr('分组', 'Group')"
          @change="keyId = undefined"
        >
          <option :value="undefined">{{ tr('全部分组', 'All groups') }}</option>
          <option v-for="[id, name] in groups" :key="id" :value="id">{{ name }}</option>
        </select>
        <select v-model="keyId" aria-label="API Key">
          <option :value="undefined">{{ tr('全部 API 密钥', 'All API keys') }}</option>
          <option v-for="k in available" :key="k.id" :value="k.id">{{ k.name || '#' + k.id }}</option>
        </select>
        <button class="reload" :disabled="loading" :aria-label="tr('刷新', 'Refresh')" @click="refresh">
          <Icon name="refresh" size="sm" :class="{ 'animate-spin': loading }" />
        </button>
      </header>
      <p v-if="filtersFailed" role="alert">
        {{ tr('密钥清单加载失败，请刷新。', 'Unable to list API keys. Please refresh.') }}
      </p>
      <p v-if="failed" role="alert" class="py-12 text-center">
        {{ tr('用量加载失败，请检查日期范围后重试。', 'Check the selected dates and retry.') }}
        <button @click="load">{{ tr('重试', 'Retry') }}</button>
      </p>
      <template v-else>
        <div class="numbers">
          <article v-for="(card, i) in cards" :key="card.label">
            <div class="number">
              <span>{{ card.label }}<Icon :name="card.icon" size="sm" /></span
              ><strong :title="loading ? undefined : card.full">{{ loading ? '—' : card.value }}</strong
              ><small v-if="i === 3"> Token</small>
            </div>
            <footer :title="range.start_date + ' — ' + range.end_date">
              <span>{{ loading ? '—' : card.change }}</span
              >{{ tr('较上期', 'vs previous') }}
            </footer>
          </article>
        </div>
        <UserDashboardCharts
          :loading="loading"
          :start-date="start"
          :end-date="end"
          :trend="trend"
          :previous="prior"
          :models="models"
          :key-id="keyId"
          :group-id="groupId"
          v-model:granularity="granularity"
        />
      </template>
      <details v-if="stats" class="account-data">
        <summary>
          <b>{{ tr('账户概览', 'Account overview') }}</b
          ><span
            >{{ tr('活跃密钥', 'Active keys') }} {{ stats.active_api_keys ?? 0 }} /
            {{ stats.total_api_keys ?? 0 }}</span
          ><span>RPM {{ stats.rpm ?? 0 }}</span
          ><span>TPM {{ stats.tpm ?? 0 }}</span
          ><span
            >{{ tr('平均耗时', 'Avg. duration') }} {{ Math.round(stats.average_duration_ms ?? 0) }} ms</span
          >
        </summary>
        <p class="my-4 text-xs opacity-70">
          {{
            tr(
              '以下为账户级统计，不受上方筛选影响。RPM、TPM 取近 5 分钟平均值。',
              'Account-wide results. RPM and TPM are five-minute averages.',
            )
          }}
        </p>
        <div class="space-y-4">
          <UserDashboardStats
            :stats="stats"
            :balance="auth.user?.balance || 0"
            :is-simple="auth.isSimpleMode"
            :platform-quotas="quotas"
          />
        </div>
      </details></section
  ></AppLayout>
</template>
<style scoped>
.usage-board {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  font-size: 13px;
}
header,
.title,
.number span,
footer,
summary {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.title {
  margin-right: auto;
}
h2 {
  font-size: 18px;
  font-weight: 600;
}
small,
footer,
summary span {
  color: var(--muted);
  font-size: 12px;
}
header select,
.reload {
  border: 1px solid var(--edge);
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--sheet);
  max-width: 185px;
  height: 37px;
}
.numbers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.numbers article {
  background: var(--frame);
  border-radius: 14px;
  padding: 4px;
  min-width: 0;
}
.number {
  background: var(--sheet);
  padding: 13px 15px;
  border-radius: 11px;
  white-space: nowrap;
  overflow: auto;
}
.number span,
footer {
  justify-content: space-between;
  color: var(--muted);
}
.number svg {
  color: var(--ink);
  background: var(--frame);
  border-radius: 8px;
  padding: 6px;
  width: 27px;
  height: 27px;
}
.number strong {
  font-size: clamp(20px, 2vw, 29px);
  font-weight: 620;
  letter-spacing: -0.03em;
  display: inline-block;
  margin-top: 10px;
  font-variant-numeric: tabular-nums;
}
footer {
  padding: 7px 13px 4px;
}
footer span {
  color: var(--ink);
}
.account-data {
  border: 1px solid var(--edge);
  border-radius: 12px;
  padding: 14px 18px;
}
summary {
  cursor: pointer;
  gap: 16px;
}
summary:after {
  content: '+';
  margin-left: auto;
  font-size: 18px;
}
details[open] summary:after {
  content: '−';
}
@media (max-width: 900px) {
  .numbers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .number {
    padding: 10px;
  }
  .title {
    width: calc(100% - 50px);
    order: -2;
  }
  .reload {
    order: -1;
  }
  header {
    gap: 7px;
  }
  header select {
    flex: 1;
    min-width: 0;
    padding-inline: 6px;
  }
  header :deep(.date-picker-trigger) {
    padding-inline: 8px;
  }
  .number span {
    font-size: 12px;
    gap: 2px;
  }
  .number svg {
    width: 20px;
    height: 20px;
    padding: 3px;
  }
  header select {
    max-width: 150px;
  }
  footer {
    padding: 5px 8px;
  }
  .account-data summary {
    gap: 10px;
  }
}
</style>

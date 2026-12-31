<template>
  <AppLayout>
    <div class="usage-board space-y-4">
      <div v-if="loading" class="flex items-center justify-center py-12"><LoadingSpinner /></div>
      <template v-else-if="stats">
        <UserDashboardStats
          :stats="stats"
          :balance="user?.balance || 0"
          :is-simple="authStore.isSimpleMode"
          :platform-quotas="platformQuotas"
        />
        <UserDashboardCharts
          v-model:key-id="keyId"
          :keys="keyOptions"
          v-model:startDate="startDate"
          v-model:endDate="endDate"
          v-model:granularity="granularity"
          :loading="loadingCharts"
          :trend="trendData"
          :models="modelStats"
          @refresh="refreshAll"
        />
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div class="lg:col-span-2">
            <UserDashboardRecentUsage
              :range="startDate + ' — ' + endDate"
              :data="recentUsage"
              :loading="loadingUsage"
            />
          </div>
          <div class="lg:col-span-1"><UserDashboardQuickActions /></div>
        </div>
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { list as listKeys } from '@/api/keys'
import { ref, computed, onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { usageAPI, type UserDashboardStats as UserStatsType } from '@/api/usage'
import AppLayout from '@/components/layout/AppLayout.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import UserDashboardStats from '@/components/user/dashboard/UserDashboardStats.vue'
import UserDashboardCharts from '@/components/user/dashboard/UserDashboardCharts.vue'
import UserDashboardRecentUsage from '@/components/user/dashboard/UserDashboardRecentUsage.vue'
import UserDashboardQuickActions from '@/components/user/dashboard/UserDashboardQuickActions.vue'
import type { UsageLog, TrendDataPoint, ModelStat, PlatformQuotaItem } from '@/types'
import { getMyPlatformQuotas } from '@/api/user'
import { formatDateLocalInput } from '@/utils/format'

const authStore = useAuthStore()
const user = computed(() => authStore.user)
const stats = ref<UserStatsType | null>(null)
const loading = ref(false)
const loadingUsage = ref(false)
const loadingCharts = ref(false)
const trendData = ref<TrendDataPoint[]>([])
const modelStats = ref<ModelStat[]>([])
const recentUsage = ref<UsageLog[]>([])
const platformQuotas = ref<PlatformQuotaItem[] | null>(null)

const startDate = ref(formatDateLocalInput(new Date(Date.now() - 6 * 86400000)))
const endDate = ref(formatDateLocalInput(new Date()))
const granularity = ref<'day' | 'hour'>('day')
const keyId = ref<number>()
const keyOptions = ref<{ id: number; name: string }[]>([])
async function loadKeys() {
  try {
    for (let page = 1; ; page++) {
      const data = await listKeys(page, 100)
      if (!data.items?.length) break
      keyOptions.value.push(...data.items.map(({ id, name }) => ({ id, name })))
      if (!data.pages || page >= data.pages) break
    }
  } catch {
    keyOptions.value = []
  }
}

const loadStats = async () => {
  loading.value = true
  try {
    await authStore.refreshUser()
    stats.value = await usageAPI.getDashboardStats()
  } catch (error) {
    console.error('Failed to load dashboard stats:', error)
  } finally {
    loading.value = false
  }
}
let chartsRequest = 0
const loadCharts = async () => {
  const current = ++chartsRequest
  loadingCharts.value = true
  const params = { start_date: startDate.value, end_date: endDate.value, api_key_id: keyId.value }
  try {
    const [trend, models] = await Promise.all([
      usageAPI.getDashboardTrend({ ...params, granularity: granularity.value }),
      usageAPI.getDashboardModels(params),
    ])
    if (current !== chartsRequest) return
    trendData.value = trend.trend || []
    modelStats.value = models.models || []
  } catch (error) {
    if (current === chartsRequest) {
      trendData.value = []
      modelStats.value = []
    }
    console.error('Failed to load charts:', error)
  } finally {
    if (current === chartsRequest) loadingCharts.value = false
  }
}
let recentRequest = 0
const loadRecent = async () => {
  const current = ++recentRequest
  loadingUsage.value = true
  try {
    const res = await usageAPI.getByDateRange(startDate.value, endDate.value, keyId.value)
    if (current === recentRequest) recentUsage.value = res.items.slice(0, 5)
  } catch (error) {
    if (current === recentRequest) recentUsage.value = []
    console.error('Failed to load recent usage:', error)
  } finally {
    if (current === recentRequest) loadingUsage.value = false
  }
}
const loadPlatformQuotas = async () => {
  try {
    const data = await getMyPlatformQuotas()
    platformQuotas.value = data.platform_quotas ?? []
  } catch (error) {
    console.warn('Failed to load platform quotas:', error)
    platformQuotas.value = []
  }
}
const refreshAll = () => {
  loadStats()
  loadCharts()
  loadRecent()
  loadPlatformQuotas()
}

watch([startDate, endDate, keyId, granularity], loadCharts)
watch([startDate, endDate, keyId], loadRecent)
onMounted(() => {
  refreshAll()
  void loadKeys()
})
</script>

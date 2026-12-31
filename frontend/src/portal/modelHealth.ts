import { computed, ref, watch } from 'vue'
import { list, type UserMonitorView } from '@/api/channelMonitor'
import { getMatrix, getModels, type MonitorRange, type MonitorMatrixRow } from '@/api/channelMonitorV2'
import { usePortal } from './portal'

export interface HealthRow {
  groupId?: number
  name: string
  platform: string
  model: string
  state: string
  latency: number | null
  percent: number | null
  points: { time: string; state: string; latency: number | null; duration?:number|null; cache?:number|null; success?:number|null }[]
}
export function monitorRows(items: UserMonitorView[]): HealthRow[] {
  return items.flatMap((item) => {
    const common = {
      name: [item.name, item.group_name].filter(Boolean).join(' · '),
      platform: item.provider,
    }
    const primary: HealthRow = {
      ...common,
      model: item.primary_model,
      state: item.primary_status,
      latency: item.primary_latency_ms,
      percent: item.primary_status ? item.availability_7d : null,
      points: (item.timeline ?? [])
        .map((p) => ({ time: p.checked_at, state: p.status, latency: p.latency_ms }))
        .sort((a, b) => Date.parse(a.time) - Date.parse(b.time)),
    }
    return [
      primary,
      ...(item.extra_models ?? []).map((m) => ({
        ...common,
        model: m.model,
        state: m.status,
        latency: m.latency_ms,
        percent: null,
        points: [],
      })),
    ]
  })
}
export function matrixRows(items: MonitorMatrixRow[]): HealthRow[] {
  return items.map((r) => ({
    name: r.group_name || (r.group_id ? '#' + r.group_id : r.platform),
    groupId: r.group_id,
    model: r.model || '',
    platform: r.platform,
    state: r.health.overall,
    latency: r.metrics.ttft?.p50_ms ?? null,
    percent: r.metrics.request_count ? 100 * r.metrics.error_rate : null,
    points: (r.buckets ?? []).map((b) => ({
      time: b.bucket_start,
      state: b.health.overall,
      latency: b.metrics.ttft?.p50_ms ?? null,
      duration:b.metrics.duration?.p50_ms??null,
      cache:b.metrics.cache_rate_denominator>0?b.metrics.cache_rate*100:null,
      success:b.metrics.request_count>0?100*b.metrics.success_requests/b.metrics.request_count:null,
    })),
  }))
}
export function tone(state: string) {
  if (['healthy', 'operational'].includes(state)) return 'good'
  if (['degraded', 'warning'].includes(state)) return 'warn'
  if (['failed', 'error', 'critical'].includes(state)) return 'bad'
  return 'unknown'
}
export function useModelHealth(model?: () => string) {
  const { auth, settings, tr } = usePortal()
  const enabled = computed(
    () => auth.isAuthenticated && !!settings.value && settings.value.channel_monitor_enabled !== false,
  )
  const v2 = computed(() => settings.value?.channel_monitor_mode === 'v2')
  const range = ref<MonitorRange>('24h')
  const rows = ref<HealthRow[]>([])
  const failed = ref(false),
    loading = ref(false),
    revision = ref(0)
  const refresh = () => revision.value++
  const label = (state: string) =>
    ({
      good: tr('正常', 'Healthy'),
      warn: tr('波动', 'Degraded'),
      bad: tr('异常', 'Critical'),
      unknown: tr('样本不足', 'Insufficient data'),
    })[tone(state)]
  watch(
    [enabled, v2, range, revision, () => model?.()],
    async ([allowed, modern, period, , name], _, cleanup) => {
      const controller = new AbortController()
      const signal = controller.signal
      cleanup(() => controller.abort())
      failed.value = false
      rows.value = []
      loading.value = allowed
      if (!allowed) return
      try {
        let result: HealthRow[]
        if (modern) {
          const filter = { range: period, platforms: [], groupIds: [], models: name ? [name] : [] }
          result = matrixRows(
            name
              ? (await getMatrix(filter, 'platform_group_model', false, signal)).items
              : (await getModels(filter, false, signal)).items.map((m) => ({ ...m, buckets: [] })),
          )
        } else result = monitorRows((await list({ signal })).items ?? [])
        if (!signal.aborted) rows.value = result.filter((r) => r.model && (!name || r.model === name))
      } catch {
        if (!signal.aborted) failed.value = true
      } finally {
        if (!signal.aborted) loading.value = false
      }
    },
    { immediate: true },
  )
  return { enabled, v2, range, rows, failed, loading, refresh, label }
}

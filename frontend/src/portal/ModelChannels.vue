<script setup lang="ts">
import { usePortal } from './portal'
import { watch, ref, computed } from 'vue'
import HealthHistory from './HealthHistory.vue'
import { useModelHealth, tone, type HealthRow } from './modelHealth'
import type { MonitorRange } from '@/api/channelMonitorV2'
const props = defineProps<{ name: string }>()
const { auth, tr } = usePortal()
const { enabled, v2, range, rows, failed, loading, refresh, label } = useModelHealth(() => props.name)
const emit = defineEmits<{ health: [rows: HealthRow[]] }>()
watch(rows, (value) => emit('health', value), { immediate: true })
const index = ref(0)
const sampled = computed(() => rows.value.filter((r) => r.points.length > 1))
watch(rows, () => {
  index.value = 0
})
const ranges: MonitorRange[] = ['90m', '24h', '7d', '30d']
const ms = (n: number | null) => (n == null ? '—' : Math.round(n) + ' ms')
</script>
<template>
  <section id="channels" class="health-panel">
    <div class="controls">
      <h2>{{ tr('渠道状态', 'Channel health') }}</h2>
      <template v-if="enabled"
        ><div v-if="v2" class="flex gap-1">
          <button
            v-for="period in ranges"
            :key="period"
            :aria-pressed="period === range"
            @click="range = period"
          >
            {{ period }}
          </button>
        </div>
        <button :disabled="loading" @click="refresh">↻ {{ tr('刷新', 'Refresh') }}</button
        ><router-link to="/monitor">{{ tr('所有渠道', 'All channels') }} ↗</router-link></template
      >
    </div>
    <div v-if="!auth.isAuthenticated" class="empty">
      <router-link :to="{ path: '/login', query: { redirect: $route.fullPath } }"
        >{{ tr('登录后查看该模型的渠道状态', 'Sign in to view channel health') }} →</router-link
      >
    </div>
    <p v-else-if="!enabled" class="empty">{{ tr('站点未开启渠道监测', 'Monitoring is disabled') }}</p>
    <p v-else-if="loading" role="status" class="empty">
      {{ tr('正在读取监测结果…', 'Loading channel data…') }}
    </p>
    <p v-else-if="failed" class="empty">
      {{ tr('暂时无法获取渠道状态，请刷新重试。', 'Unable to load channel data. Please retry.') }}
    </p>
    <div v-else-if="!rows.length" class="empty">
      <strong>{{ tr('暂无该模型的监测记录', 'No monitoring data for this model') }}</strong>
      <p>
        {{
          tr(
            '没有匹配到当前账号可见的渠道，无法判断可用性。',
            'No matching channel is visible to your account. Availability is unknown.',
          )
        }}
      </p>
    </div>
    <template v-else>
      <div v-for="(r, i) in rows" :key="i" class="channel">
        <div>
          <b>{{ r.name }}</b
          ><small>{{ r.platform }}</small>
        </div>
        <span class="state" :class="tone(r.state)">● {{ label(r.state) }}</span>
        <div>
          <small>{{ v2 ? tr('首 Token 中位数', 'Median TTFT') : tr('响应时间', 'Latency') }}</small
          >{{ ms(r.latency) }}
        </div>
        <div>
          <small>{{ v2 ? tr('错误率', 'Error rate') : tr('7 天可用率', '7d availability') }}</small
          >{{ r.percent == null ? '—' : r.percent.toFixed(2) + '%' }}
        </div>
        <div class="history" v-if="r.points.length">
          <div class="bars">
            <i
              v-for="(p, index) in r.points.slice(-60)"
              :key="index"
              :class="tone(p.state)"
              :title="new Date(p.time).toLocaleString() + ' · ' + label(p.state) + ' · ' + ms(p.latency)"
            />
          </div>
          <small
            >{{ new Date(r.points.slice(-60)[0].time).toLocaleString() }} →
            {{ new Date(r.points[r.points.length - 1].time).toLocaleString() }}</small
          >
        </div>
        <span v-else class="history opacity-60">{{ tr('暂无历史采样', 'No history') }}</span>
      </div>
      <div v-if="sampled.length" class="my-5">
        <select
          v-if="sampled.length > 1"
          v-model="index"
          class="mb-4 rounded-lg border bg-transparent px-3 py-2"
          :aria-label="tr('监测渠道', 'Channel')"
        >
          <option v-for="(r, i) in sampled" :key="i" :value="i">{{ r.name }}</option>
        </select>
        <HealthHistory v-if="sampled[index]" :row="sampled[index]" :v2="v2" />
      </div>
      <p class="mt-4 text-xs opacity-60">
        {{
          tr(
            '按模型 ID 匹配可见渠道。灰色表示样本不足，横条按时间从左至右排列。',
            'Matches visible channels by model ID. Gray indicates insufficient data. Samples run oldest to newest.',
          )
        }}
      </p></template
    >
  </section>
</template>
<style scoped>
.health-panel {
  scroll-margin-top: 140px;
  border: 1px solid #8899b329;
  border-radius: 20px;
  padding: clamp(16px, 3vw, 30px);
  background: white;
  margin: 20px 0 36px;
  font-size: 14px;
}
.dark .health-panel {
  background: #162033;
}
.controls {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
h2 {
  font-size: 20px;
  font-weight: 600;
  margin-right: auto;
}
.controls button,
.controls a {
  background: #8390a713;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 13px;
}
.controls button[aria-pressed='true'] {
  background: #171a23;
  color: #fff;
}
.empty {
  padding: 42px 10px;
  text-align: center;
  background: #8c9abb0c;
  border-radius: 12px;
  margin-top: 20px;
}
.empty p {
  margin-top: 8px;
  opacity: 0.65;
}
.channel {
  display: grid;
  align-items: center;
  gap: 18px;
  grid-template-columns: 1fr 0.65fr 0.8fr 0.8fr 2fr;
  padding: 22px 0;
  border-bottom: 1px solid #8294aa29;
  font-variant-numeric: tabular-nums;
}
.channel small {
  display: block;
  opacity: 0.65;
  margin: 5px 0;
  font-size: 12px;
}
.bars {
  display: flex;
  gap: 2px;
  overflow: hidden;
}
.bars i {
  height: 28px;
  flex: 1;
  max-width: 16px;
  border-radius: 3px;
  background: currentColor;
}
.good {
  color: #099e79;
}
.bad {
  color: #e35454;
}
.warn {
  color: #e49a24;
}
.unknown {
  color: #9da9bc;
}
.state {
  font-weight: 500;
}
@media (max-width: 800px) {
  .channel {
    grid-template-columns: 1fr 1fr;
  }
  .history {
    grid-column: 1/-1;
  }
  .controls {
    gap: 6px;
  }
  .controls button,
  .controls a {
    padding: 6px;
  }
}
</style>

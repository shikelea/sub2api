<script setup lang="ts">
import Select from '@/components/common/Select.vue'
import { computed, ref, watch } from 'vue'
import { usePortal } from './portal'
import { getAvailable, type UserAvailableChannel } from '@/api/channels'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import { offer, usd } from './marketData'
import PlazaGroupSection from '@/components/modelPlaza/PlazaGroupSection.vue'
import type { HealthRow } from './modelHealth'
const props = defineProps<{ groups: ModelPlazaGroup[]; name: string; health: HealthRow[] }>()
const { auth, settings, tr } = usePortal()
const channels = ref<UserAvailableChannel[]>([])
const selected = ref<number>()
const sort = ref<'input' | 'output' | 'rate' | 'estimate'>('rate')
const input = ref<number>(100000),
  output = ref<number>(10000)
watch(
  () => auth.isAuthenticated && settings.value?.available_channels_enabled,
  async (enabled, _, cleanup) => {
    const controller = new AbortController()
    cleanup(() => controller.abort())
    channels.value = []
    if (enabled)
      try {
        const data = await getAvailable({ signal: controller.signal })
        if (!controller.signal.aborted) channels.value = data
      } catch {
        /* Group prices remain available independently. */
      }
  },
  { immediate: true },
)
const rows = computed(() =>
  props.groups
    .map((g) => {
      const row = offer(g, props.name, channels.value)
      const estimate =
        row.mode === 'token' &&
        row.input != null &&
        row.output != null &&
        Number.isFinite(input.value) &&
        Number.isFinite(output.value) &&
        input.value >= 0 &&
        output.value >= 0
          ? (row.input * input.value + row.output * output.value) / 1e6
          : null
      const monitor = props.health.find(
        (h) => h.model === props.name && h.groupId === g.id && h.platform === g.platform,
      )
      return { ...row, estimate, monitor }
    })
    .sort((a, b) => (a[sort.value] ?? Infinity) - (b[sort.value] ?? Infinity)),
)
const detail = computed(() => props.groups.find((g) => g.id === selected.value))
</script>
<template>
  <section id="offers">
    <div class="heading">
      <h2>{{ tr('渠道与分组报价', 'Channels and rates') }}</h2>
      <Select
        v-model="sort"
        :aria-label="tr('排序', 'Sort')"
        :options="[
          { value: 'rate', label: tr('倍率从低到高', 'Lowest multiplier') },
          { value: 'input', label: tr('输入价最低', 'Lowest input') },
          { value: 'output', label: tr('输出价最低', 'Lowest output') },
          { value: 'estimate', label: tr('预估成本最低', 'Lowest estimate') },
        ]"
      />
    </div>
    <div class="calc">
      <b>{{ tr('费用试算', 'Cost estimate') }}</b
      ><label>{{ tr('输入', 'Input') }} <input type="number" min="0" v-model.number="input" /> Tokens</label
      ><label
        >{{ tr('输出', 'Output') }} <input type="number" min="0" v-model.number="output" /> Tokens</label
      >
    </div>
    <p>
      {{
        tr(
          '标准时段，美元 / 百万 Token。试算不含缓存、阶梯、推理和高峰附加倍率。非 Token 模型单列计费单位。',
          'USD per million tokens at standard rates. Estimates exclude cache, tiers, reasoning and peak modifiers. Other units are listed separately.',
        )
      }}
    </p>
    <div class="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>{{ tr('渠道 / 分组', 'Channel / Group') }}</th>
            <th>{{ tr('生效倍率', 'Multiplier') }}</th>
            <th>{{ tr('输入', 'Input') }}</th>
            <th>{{ tr('输出', 'Output') }}</th>
            <th>{{ tr('缓存读 / 写', 'Cache read / write') }}</th>
            <th>{{ tr('预估费用', 'Estimate') }}</th>
            <th v-if="health.some((h) => h.groupId != null)">TTFT · P50</th>
            <th>{{ tr('计费规则', 'Rules') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in rows" :key="o.group.id">
            <td>
              <b>{{ o.names.join(' · ') || o.group.name }}</b
              ><small
                >{{ o.names.length ? o.group.name : o.group.platform }} ·
                {{
                  o.group.subscription_type === 'subscription' ? tr('订阅', 'Plan') : tr('按量', 'Usage')
                }}</small
              >
            </td>
            <td>
              <del v-if="o.rate !== o.group.rate_multiplier">×{{ o.group.rate_multiplier }}</del> ×{{
                o.rate
              }}<small v-if="o.media">{{ tr('独立倍率', 'Media rate') }}</small
              ><small v-else-if="o.group.user_rate_multiplier != null">{{
                tr('专属倍率', 'Custom rate')
              }}</small>
            </td>
            <template v-if="o.mode === 'token' && !o.tiered"
              ><td>{{ usd(o.input) }}</td>
              <td>{{ usd(o.output) }}</td>
              <td>{{ usd(o.read) }} / {{ usd(o.write) }}</td></template
            >
            <td v-else colspan="3">
              {{ o.tiered ? tr('阶梯定价', 'Tiered') : usd(o.unit) + ' / ' + o.mode }}
            </td>
            <td class="cost">{{ usd(o.estimate) }}</td>
            <td v-if="health.some((h) => h.groupId != null)">
              {{ o.monitor?.latency != null ? o.monitor.latency + ' ms' : '—' }}
            </td>
            <td>
              <button @click="selected = selected === o.group.id ? undefined : o.group.id">
                {{
                  o.group.peak_rate_enabled || o.model.time_pricing
                    ? tr('分时价格', 'Time rates')
                    : tr('价格明细', 'Details')
                }}
                {{ selected === o.group.id ? '−' : '+' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <PlazaGroupSection v-if="detail" :key="detail.id" :group="detail" />
  </section>
</template>
<style scoped>
.heading,
.calc {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}
.heading {
  justify-content: space-between;
}
.calc {
  margin: 16px 0 10px;
  background: #8397ac0d;
  padding: 14px 18px;
  border-radius: 10px;
  font-size: 13px;
}
h2 {
  font-size: 19px;
  font-weight: 600;
}
input {
  padding: 7px 10px;
  background: var(--paper);
  border: 1px solid #8899aa36;
  border-radius: 7px;
  font-size: 13px;
}
input {
  width: 108px;
  margin: 0 5px;
}
table {
  width: 100%;
  white-space: nowrap;
  text-align: left;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 15px 12px;
  border-bottom: 1px solid #8899aa30;
}
th {
  font-weight: 500;
  color: var(--muted);
}
p,
small,
del {
  font-size: 12px;
  color: var(--muted);
}
small {
  display: block;
  margin-top: 5px;
}
p {
  margin-bottom: 12px;
}
button {
  color: #4873ef;
}
.cost {
  font-weight: 600;
  color: #10977e;
}
</style>

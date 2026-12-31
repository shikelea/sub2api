<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getModelsByPlatform } from '@/composables/useModelWhitelist'
import type { ModelPlazaGroup, PlazaOfficialPricing } from '@/api/modelPlaza'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import ModelDetail from './ModelDetail.vue'
import { usePortal } from './portal'
import { useModelHealth, tone } from './modelHealth'
const props = defineProps<{ groups: ModelPlazaGroup[]; reference?: boolean }>()
defineEmits<{ table: [] }>()
const { tr, auth } = usePortal()
const { enabled, rows, loading, failed, refresh, label } = useModelHealth()
const route = useRoute(),
  router = useRouter()
const vendors: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  qwen: 'Qwen',
  kimi: 'Kimi',
  zhipu: 'GLM',
  grok: 'xAI',
  mistral: 'Mistral',
  meta: 'Meta',
}
const colors = ['#3778f6', '#da7340', '#7564f5', '#14a1aa', '#b558da']
const defaultCatalog = Object.keys(vendors).flatMap((platform) =>
  getModelsByPlatform(platform).map((name) => ({ name, platform })),
)
const items = computed(() => {
  const map = new Map<
    string,
    { name: string; platform: string; groups: ModelPlazaGroup[]; price?: PlazaOfficialPricing | null }
  >()
  if (props.reference) {
    for (const { model: name, platform } of rows.value) map.set(name, { name, platform, groups: [] })
    for (const { name, platform } of defaultCatalog)
      if (!map.has(name)) map.set(name, { name, platform, groups: [] })
  } else
    for (const g of props.groups)
      for (const m of g.models) {
        const item = map.get(m.name) ?? {
          name: m.name,
          platform: m.platform || g.platform,
          groups: [] as ModelPlazaGroup[],
          price: m.official_pricing,
        }
        item.groups.push(g)
        map.set(m.name, item)
      }
  return [...map.values()]
})
const health = computed(() => {
  const map = new Map<string, string>()
  const ranks = { bad: 3, warn: 2, good: 1, unknown: 0 }
  for (const r of rows.value) {
    const prev = map.get(r.model)
    if (!prev || ranks[tone(r.state)] > ranks[tone(prev)]) map.set(r.model, r.state)
  }
  return map
})
const platforms = computed(() => [...new Set(items.value.map((m) => m.platform))])
const search = ref(''),
  vendor = ref(''),
  monitored = ref(false),
  group = ref(''),
  limit = ref(24)
const selected = computed(() => items.value.find((m) => m.name === route.query.model))
const results = computed(() =>
  items.value.filter(
    (m) =>
      (!vendor.value || vendor.value === m.platform) &&
      (!monitored.value || health.value.has(m.name)) &&
      (!group.value || m.groups.some((g) => String(g.id) === group.value)) &&
      m.name.toLowerCase().includes(search.value.trim().toLowerCase()),
  ),
)
function selectVendor(platform: string) {
  vendor.value = platform
  limit.value = 24
}
function reset() {
  search.value = ''
  vendor.value = ''
  group.value = ''
  monitored.value = false
  limit.value = 24
}
function open(name: string) {
  void router.push({ path: '/market', query: { model: name } })
}
const price = (n: number) => Number((n * 1e6).toPrecision(6))
</script>
<template>
  <ModelDetail
    v-if="reference && selected"
    :groups="[]"
    :name="selected.name"
    :platform="selected.platform"
    :suggestions="
      items
        .filter((x) => x.platform === selected?.platform && x.name !== selected?.name)
        .slice(0, 6)
        .map((x) => x.name)
    "
  />
  <div v-else class="market">
    <header>
      <div>
        <h1>{{ tr('模型市场', 'Model market') }}</h1>
        <p>
          {{
            reference
              ? tr(
                  '参考目录 · 站点未开放价目表，收录名称不代表可调用。',
                  'Reference catalog · Pricing is private. Listings do not imply access.',
                )
              : tr(
                  '选择模型，查看分组价格、渠道状态和接入方式。',
                  'Select a model for pricing, channel health and integration.',
                )
          }}
        </p>
      </div>
      <form @submit.prevent="results[0] && open(results[0].name)">
        <span>⌕</span
        ><input
          type="search"
          :aria-label="tr('搜索模型', 'Search models')"
          :placeholder="tr('搜索模型名称或 ID', 'Search model name or ID')"
          v-model="search"
        />
      </form>
    </header>
    <slot />
    <div class="layout">
      <aside>
        <strong>{{ tr('模型厂商', 'Providers') }}</strong>
        <div class="vendors">
          <button
            v-for="p in ['', ...platforms]"
            :key="p"
            :aria-pressed="vendor === p"
            @click="selectVendor(p)"
          >
            <PlatformIcon v-if="p" :platform="p" size="md" /><span v-else>◫</span
            >{{ p ? vendors[p] || p : tr('全部模型', 'All models')
            }}<small>{{ p ? items.filter((x) => x.platform === p).length : items.length }}</small>
          </button>
        </div>
        <template v-if="groups.length"
          ><strong>{{ tr('计费分组', 'Pricing group') }}</strong
          ><select v-model="group" :aria-label="tr('计费分组', 'Pricing group')">
            <option value="">{{ tr('全部分组', 'All groups') }}</option>
            <option v-for="g in groups" :key="g.id" :value="String(g.id)">
              {{ g.name }} · ×{{ g.user_rate_multiplier ?? g.rate_multiplier }}
            </option>
          </select></template
        >
      </aside>
      <section class="min-w-0">
        <div class="tools">
          <b>{{ tr('模型', 'Models') }} · {{ results.length }}</b
          ><label v-if="enabled"
            ><input type="checkbox" v-model="monitored" /> {{ tr('仅看已监测', 'Monitored only') }}</label
          ><router-link v-if="enabled" to="/monitor">{{ tr('渠道状态', 'Channels') }} ↗</router-link
          ><button v-if="!reference" @click="$emit('table')">
            {{ tr('分组价目表', 'Pricing table') }} →
          </button>
        </div>
        <p v-if="failed" class="mb-4">
          <button @click="refresh">
            {{ tr('监测加载失败，点击重试', 'Monitoring unavailable. Retry') }}
          </button>
        </p>
        <div class="grid-list">
          <router-link
            v-for="m in results.slice(0, limit)"
            :key="m.name"
            :style="{ '--accent': colors[platforms.indexOf(m.platform) % colors.length] }"
            :to="{ path: '/market', query: { model: m.name } }"
          >
            <div class="meta">
              <span class="seal"><PlatformIcon :platform="m.platform" size="lg" /></span
              >{{ vendors[m.platform] || m.platform }}<span class="arrow">↗</span>
            </div>
            <h2>{{ m.name }}</h2>
            <p v-if="m.groups.length">{{ m.groups.map((g) => g.name).join(' · ') }}</p>
            <p
              v-if="
                m.price?.input_price != null && m.price.output_price != null && !m.price.intervals?.length
              "
            >
              {{ tr('参考价', 'Reference') }} ${{ price(m.price.input_price) }} / ${{
                price(m.price.output_price)
              }}
              · 1M Token
            </p>
            <footer>
              <span v-if="health.has(m.name)" :class="tone(health.get(m.name)!)"
                >● {{ label(health.get(m.name)!) }}</span
              ><span v-else>{{
                !auth.isAuthenticated
                  ? tr('登录查看监测', 'Sign in for health')
                  : !enabled
                    ? tr('监测未开启', 'Monitoring off')
                    : loading
                      ? tr('监测加载中', 'Loading')
                      : failed
                        ? tr('状态未知', 'Unknown')
                        : tr('暂无监测', 'No monitoring')
              }}</span
              ><span>{{ tr('模型详情', 'Details') }} →</span>
            </footer>
          </router-link>
        </div>
        <div v-if="!results.length" class="py-24 text-center">
          {{ tr('暂无匹配模型', 'No matching models') }}
          <button class="text-blue-500" @click="reset">{{ tr('清除筛选', 'Reset filters') }}</button>
        </div>
        <button
          v-if="results.length > limit"
          class="mx-auto my-8 block rounded-full border px-8 py-3"
          @click="limit += 24"
        >
          {{ tr('加载更多', 'Load more') }} · {{ results.length - limit }}
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.market {
  --paper: white;
  --muted: #647086;
  --ink: #121a2f;
  color: var(--ink);
  font-size: 14px;
  min-height: 75vh;
}
.dark .market {
  --paper: #192232;
  --muted: #a5b4c8;
  --ink: #eff5ff;
}
header,
.tools,
.meta,
footer,
.vendors button,
form {
  display: flex;
  align-items: center;
  gap: 12px;
}
header {
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 24px;
  padding: 32px;
  border-radius: 20px;
  background:
    radial-gradient(ellipse at 90% 100%, #9acfff50, transparent 60%),
    linear-gradient(110deg, var(--paper), #bfbaff40);
}
h1 {
  font-size: 34px;
  font-weight: 650;
  letter-spacing: -1px;
}
p {
  color: var(--muted);
  margin-top: 7px;
  line-height: 1.65;
}
form {
  background: var(--paper);
  padding: 8px 18px;
  border-radius: 14px;
  width: min(100%, 440px);
  box-shadow: 0 6px 30px #1832850a;
}
form span {
  font-size: 24px;
}
form input {
  width: 100%;
  background: transparent;
  border: 0;
  outline: 0;
}
form:focus-within {
  outline: 2px solid #718cff;
}
.layout {
  display: grid;
  grid-template-columns: 218px minmax(0, 1fr);
  gap: 30px;
}
aside {
  padding: 12px 20px 16px 0;
  border-right: 1px solid #8094aa26;
}
aside strong {
  display: block;
  margin-bottom: 14px;
}
.vendors {
  margin-bottom: 26px;
}
.vendors button {
  padding: 11px 12px;
  width: 100%;
  border-radius: 9px;
  white-space: nowrap;
  margin-bottom: 4px;
}
.vendors button[aria-pressed='true'] {
  color: #4b70fa;
  background: #7387ff1c;
}
.vendors button:hover {
  background: #8795a815;
}
small,
.arrow {
  margin-left: auto;
}
select {
  width: 100%;
  background: var(--paper);
  padding: 10px;
  border: 1px solid #8191aa33;
  border-radius: 9px;
}
.tools {
  min-height: 46px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  font-size: 13px;
}
.tools b {
  font-size: 17px;
  margin-right: auto;
}
.tools a,
.tools button {
  padding: 8px 12px;
  border: 1px solid #8899aa33;
  border-radius: 10px;
  background: var(--paper);
}
.grid-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 292px), 1fr));
  gap: 16px;
}
.grid-list a {
  display: flex;
  flex-direction: column;
  padding: 22px;
  border: 1px solid #8997ad2c;
  border-radius: 18px;
  background:
    linear-gradient(155deg, color-mix(in srgb, var(--accent) 6%, transparent), transparent 58%),
    var(--paper);
  overflow-wrap: anywhere;
  transition: 0.2s;
  min-height: 208px;
}
.grid-list a:hover {
  transform: translateY(-3px);
  border-color: var(--accent);
  box-shadow: 0 12px 24px #3050a20c;
}
.seal {
  display: grid;
  place-items: center;
  color: var(--accent);
  background: var(--paper);
  border: 1px solid #8193aa25;
  border-radius: 12px;
  width: 42px;
  height: 42px;
}
.meta,
.grid-list p,
footer {
  font-size: 13px;
  color: var(--muted);
}
.arrow {
  font-size: 19px;
}
h2 {
  font-size: 19px;
  font-weight: 600;
  margin: 20px 0 8px;
}
.grid-list p {
  margin: 0 0 14px;
}
footer {
  margin-top: auto;
  border-top: 1px solid #8294ab24;
  padding-top: 14px;
  justify-content: space-between;
}
footer span:last-child {
  color: #577cf5;
}
.good {
  color: #099e79;
}
.bad {
  color: #df5050;
}
.warn {
  color: #d18d26;
}
@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .vendors {
    display: flex;
    overflow: auto;
    margin: 0;
  }
  .vendors button {
    width: auto;
  }
  aside {
    padding: 0;
    border: none;
    min-width: 0;
  }
  aside strong {
    display: none;
  }
  header {
    padding: 20px;
  }
  h1 {
    font-size: 26px;
  }
  .tools {
    gap: 8px;
  }
  .tools b {
    width: 100%;
  }
}
</style>

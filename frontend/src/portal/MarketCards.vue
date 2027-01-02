<script setup lang="ts">
import Select from '@/components/common/Select.vue'
import { computed, ref, defineAsyncComponent, watch } from 'vue'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { usePortal } from './portal'
import { useModelHealth, tone } from './modelHealth'
import { summary, categoryNames, usd } from './marketData'
import { useClipboard } from '@/composables/useClipboard'
const props = defineProps<{ groups: ModelPlazaGroup[] }>()
const { tr, auth } = usePortal()
const { copyToClipboard } = useClipboard()
const { enabled, rows, loading, failed, refresh, label } = useModelHealth()
const trial = ref('')
const ModelPlayground = defineAsyncComponent(() => import('./ModelPlayground.vue'))
const group = ref(''),
  search = ref(''),
  selectedVendors = ref<string[]>([]),
  limit = ref(24),
  sort = ref('default'),
  filter = ref('all'),
  categories = computed(() => categoryNames(tr))
const items = computed(() => {
  const map = new Map<string, { name: string; platforms: Set<string>; groups: ModelPlazaGroup[] }>()
  for (const g of props.groups)
    for (const m of g.models) {
      if (!m.name || (group.value && String(g.id) !== group.value)) continue
      const item = map.get(m.name) ?? {
        name: m.name,
        platforms: new Set<string>(),
        groups: [] as ModelPlazaGroup[],
      }
      const platform = m.platform || g.platform
      if (platform) item.platforms.add(platform)
      if (!item.groups.includes(g)) item.groups.push(g)
      map.set(m.name, item)
    }
  return [...map.values()].map((m) => {
    const groups = m.groups
    const result = summary(m.name, groups)
    const monitoring = rows.value.filter((r) => r.model === m.name)
    const ranks = { bad: 3, warn: 2, good: 1, unknown: 0 }
    const worst = monitoring.sort((a, b) => ranks[tone(b.state)] - ranks[tone(a.state)])[0]
    return {
      ...m,
      platform: [...m.platforms].join(' / '),
      groups,
      ...result,
      worst,
      monitors: monitoring.length,
    }
  })
})
const platforms = computed(() => [...new Set(items.value.flatMap((m) => [...m.platforms]))])
const tabs = computed(() => [
  { id: 'all', name: tr('全部模型', 'All models') },
  ...Object.entries(categories.value)
    .filter(([id]) => items.value.some((m) => m.categories.some((c) => c === id)))
    .map(([id, name]) => ({ id, name })),
])
type Item = (typeof items.value)[number]
function matches(m: Item, id: string) {
  return id === 'all' || m.categories.some((c) => c === id)
}
const results = computed(() => {
  const list = items.value.filter(
    (m) =>
      matches(m, filter.value) &&
      (!selectedVendors.value.length || selectedVendors.value.some((v) => m.platforms.has(v))) &&
      m.name.toLowerCase().includes(search.value.trim().toLowerCase()),
  )
  if (sort.value === 'input') list.sort((a, b) => (a.input ?? Infinity) - (b.input ?? Infinity))
  if (sort.value === 'rate')
    list.sort((a, b) => (a.offers[0]?.rate ?? Infinity) - (b.offers[0]?.rate ?? Infinity))
  return list
})
watch(() => props.groups, (groups) => {
  if (group.value && !groups.some((g) => String(g.id) === group.value)) group.value = ''
})
watch(group, () => {
  limit.value = 24
  selectedVendors.value = []
  filter.value = 'all'
})
function reset() {
  search.value = ''
  selectedVendors.value = []
  group.value = ''
  filter.value = 'all'
  limit.value = 24
  sort.value = 'default'
}
</script>
<template>
  <ModelPlayground v-if="trial && auth.isAuthenticated" :initial-model="trial" @close="trial = ''" />
  <div class="market">
    <aside>
      <div class="line">
        <strong>{{ tr('筛选', 'Filters') }}</strong
        ><button @click="reset">{{ tr('重置', 'Reset') }}</button>
      </div>
      <details open class="group-list">
        <summary>{{ tr('分组', 'Groups') }}</summary>
        <label :class="{ chosen: !group }">
          <input type="radio" v-model="group" value="" name="market-group" />
          {{ tr('全部分组', 'All groups') }}
        </label>
        <label v-for="g in groups" :key="g.id" :class="{ chosen: group === String(g.id) }">
          <input type="radio" v-model="group" :value="String(g.id)" name="market-group" />
          <span>{{ g.name }}</span>
          <small>×{{ g.user_rate_multiplier ?? g.rate_multiplier }}</small>
        </label>
      </details>
      <details open>
        <summary>{{ tr('厂商', 'Providers') }}</summary>
        <label v-for="p in platforms" :key="p"
          ><input type="checkbox" v-model="selectedVendors" :value="p" /><PlatformIcon
            :platform="p"
            size="sm"
          />{{ p }}<small>{{ items.filter((x) => x.platforms.has(p)).length }}</small></label
        >
      </details>
    </aside>
    <section class="min-w-0">
      <header class="line">
        <h1>
          {{ tr('模型市场', 'Model market') }}
          <small>{{ results.length }} {{ tr('个模型', 'models') }}</small>
        </h1>
        <input
          type="search"
          v-model="search"
          :aria-label="tr('搜索模型', 'Search models')"
          :placeholder="tr('搜索模型名称或 ID', 'Search models')"
        /><Select
          v-model="sort"
          :aria-label="tr('排序', 'Sort')"
          :options="[
            { value: 'default', label: tr('默认排序', 'Default sort') },
            { value: 'input', label: tr('输入价格升序', 'Input price') },
            { value: 'rate', label: tr('倍率升序', 'Multiplier') },
          ]"
        />
      </header>
      <nav :aria-label="tr('模型分类', 'Model category')">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :aria-pressed="filter === tab.id"
          @click="filter = tab.id"
        >
          {{ tab.name }} <small>{{ items.filter((m) => matches(m, tab.id)).length }}</small>
        </button>
      </nav>
      <slot />
      <p class="hint">
        {{
          tr(
            '起价按可见分组的标准时段倍率计算，单位为美元。阶梯及特殊计费见详情。',
            'Starting prices in USD across visible groups at standard rates. See details for tiered rates.',
          )
        }}
      </p>
      <button v-if="failed" @click="refresh">{{ tr('监测加载失败，重试', 'Retry monitoring') }}</button>
      <div class="grid-list">
        <article v-for="m in results.slice(0, limit)" :key="m.name">
          <div class="line top">
            <PlatformIcon v-if="m.platforms.size === 1" :platform="m.platform" size="lg" />
            <div class="min-w-0">
              <router-link class="title" :to="{ path: '/market', query: { model: m.name } }">{{
                m.name
              }}</router-link
              ><button class="copy" @click="copyToClipboard(m.name)">{{ m.name }} ⧉</button>
            </div>
          </div>
          <p class="intro">
            {{
              m.groups.find((g) => g.description)?.description ||
              m.groups.map((g) => g.name).join(' · ') ||
              m.platform
            }}
          </p>
          <div class="facts">
            <div>
              {{ tr('厂商', 'Vendor') }}<b>{{ m.platform }}</b>
            </div>
            <div>
              {{ tr('分类', 'Category') }}<b>{{ m.categories.map((c) => categories[c]).join(' / ') }}</b>
            </div>
            <div v-if="m.unit != null" class="col-span-2">
              {{ m.unitMode === 'image' ? tr('每张起价', 'From / image') : tr('每次起价', 'From / request')
              }}<b>{{ usd(m.unit) }}</b>
            </div>
            <template v-else-if="m.input != null || m.output != null">
              <div>
                {{ tr('输入 / M', 'In / M') }}<b>{{ usd(m.input) }}</b>
              </div>
              <div>
                {{ tr('输出 / M', 'Out / M') }}<b>{{ usd(m.output) }}</b>
              </div></template
            >
            <div v-else class="col-span-2">
              {{ tr('价格', 'Price') }}<b>{{ tr('查看分组报价', 'See group pricing') }}</b>
            </div>
            <div>
              {{ tr('分组', 'Groups') }}<b>{{ m.groups.length }}</b>
            </div>
            <div>
              {{ tr('倍率', 'Rate') }}<b>{{ m.rate }}</b>
            </div>
            <div class="col-span-2 status">
              <template v-if="m.worst"
                ><span :class="tone(m.worst.state)"
                  >● {{ label(m.worst.state) }} · {{ m.monitors }} {{ tr('项监测', 'monitors') }}</span
                ><span class="bars"
                  ><i
                    v-for="(point, i) in m.worst.points.slice(-26)"
                    :key="i"
                    :class="tone(point.state)" /></span></template
              ><template v-else>{{
                !auth.isAuthenticated
                  ? tr('登录查看渠道状态', 'Sign in for health')
                  : loading
                    ? tr('加载中', 'Loading')
                    : failed
                      ? tr('状态未知', 'Unknown')
                      : !enabled
                        ? tr('未启用监测', 'Monitoring off')
                        : tr('暂无监测记录', 'No monitoring')
              }}</template>
            </div>
          </div>
          <footer class="line">
            <button v-if="auth.isAuthenticated" @click="trial = m.name">
              {{ tr('试用模型', 'Try model') }}</button
            ><router-link
              v-else
              :to="{ path: '/login', query: { redirect: '/market?model=' + encodeURIComponent(m.name) } }"
              >{{ tr('登录试用', 'Sign in to try') }}</router-link
            ><router-link :to="{ path: '/market', query: { model: m.name } }">{{
              tr('渠道与价格', 'Details')
            }}</router-link>
          </footer>
        </article>
      </div>
      <div v-if="!results.length" class="py-24 text-center">
        {{ tr('暂无匹配模型', 'No matches') }}
        <button class="text-blue-500" @click="reset">{{ tr('清除筛选', 'Reset') }}</button>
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
</template>
<style scoped>
.market {
  --paper: #fff;
  --ink: #171b23;
  --muted: #6b7280;
  --edge: #e9ecf0;
  display: grid;
  grid-template-columns: 174px minmax(0, 1fr);
  gap: 30px;
  color: var(--ink);
  font-size: 13px;
  min-height: 80vh;
}
.dark .market {
  --paper: #172134;
  --ink: #f1f5ff;
  --muted: #a3b1c8;
  --edge: #27344b;
}
.line,
aside label,
nav,
.facts > div,
.bars {
  display: flex;
  align-items: center;
  gap: 10px;
}
.line {
  flex-wrap: wrap;
}
aside {
  align-self: start;
  position: sticky;
  top: 90px;
  max-height: calc(100vh - 105px);
  overflow: auto;
  padding-right: 9px;
  scrollbar-width: thin;
}
aside .line {
  justify-content: space-between;
  padding: 9px 0;
  font-size: 15px;
}
aside .line button {
  font-size: 12px;
  color: var(--muted);
}
details {
  padding: 17px 0;
  border-top: 1px solid var(--edge);
}
summary {
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 12px;
}
aside label {
  padding: 6px 0;
  color: var(--muted);
  cursor: pointer;
}
aside small {
  margin-left: auto;
}
small {
  font-weight: 400;
  color: var(--muted);
  font-size: 12px;
}
.group-list { width: 100%; }
.group-list span { overflow-wrap: anywhere; }
.group-list .chosen { color: var(--ink); font-weight: 600; }
aside input[type='radio'],
input[type='checkbox'] {
  accent-color: var(--ink);
  flex: none;
  width: 14px;
  height: 14px;
  cursor: pointer;
}
details button,
footer button,
header button,
input[type='search'],
footer a {
  background: var(--paper);
  border: 1px solid var(--edge);
  border-radius: 8px;
  padding: 8px 13px;
}
details button {
  font-size: 12px;
  padding: 5px 8px;
}
details button[aria-pressed='true'],
footer a:last-child {
  background: var(--ink);
  color: var(--paper);
}

input[type='search'] {
  flex: 1 1 170px;
  max-width: 320px;
  min-width: 0;
}
h1 {
  font-size: 20px;
  font-weight: 650;
  margin-right: auto;
}
nav {
  gap: 24px;
  overflow: auto;
  white-space: nowrap;
  margin-top: 8px;
  scrollbar-width: none;
}
nav button {
  color: var(--muted);
  padding: 13px 0;
  border-bottom: 2px solid transparent;
}
nav button[aria-pressed='true'] {
  color: var(--ink);
  border-color: currentColor;
  font-weight: 600;
}
.hint {
  font-size: 12px;
  color: var(--muted);
  margin: 12px 0 18px;
}
.grid-list {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 328px), 1fr));
  gap: 14px;
}
.grid-list article {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 20px;
  background: var(--paper);
  border: 1px solid var(--edge);
  border-radius: 17px;
  box-shadow: 0 4px 15px #27365304;
  transition: 0.2s;
  min-width: 0;
}
.grid-list article:hover {
  border-color: #94aaff;
  box-shadow: 0 8px 24px #4562ba12;
}
.top {
  flex-wrap: nowrap;
}
.top > svg {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  padding: 5px;
  border: 1px solid var(--edge);
}
.title {
  font-size: 16px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.title:after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 17px;
}
.copy,
footer button,
footer a {
  position: relative;
}
.copy {
  display: block;
  color: var(--muted);
  font-size: 11px;
  font-family: monospace;
  max-width: 100%;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
.intro {
  font-size: 13px;
  color: var(--muted);
  margin: 14px 0;
  line-height: 20px;
  height: 40px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 14px 12px;
  background: #899db00d;
  border-radius: 10px;
  gap: 12px 18px;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 16px;
}
.facts > div {
  justify-content: space-between;
  gap: 5px;
  flex-wrap: wrap;
}
.facts b {
  font-weight: 500;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.status {
  border-top: 1px solid var(--edge);
  padding-top: 10px;
}
.bars {
  gap: 2px;
}
.bars i {
  width: 4px;
  height: 12px;
  border-radius: 1px;
  background: currentColor;
}
.good {
  color: #10ad86;
}
.bad {
  color: #de4e53;
}
.warn {
  color: #dd932d;
}
.unknown {
  color: #acb5c3;
}
footer {
  justify-content: flex-end;
  margin-top: auto;
}
footer button,
footer a {
  font-size: 12px;
  padding: 6px 11px;
}
@media (max-width: 820px) {
  .market {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  aside {
    position: static;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    max-height: none;
    width: 100%;
    padding: 0;
  }
  aside .line {
    width: 100%;
    padding: 0;
  }
  details {
    padding: 0;
    border: 0;
    max-width: 100%;
  }
  summary {
    font-size: 12px;
    margin: 0 0 5px;
  }
  details[open] label {
    max-width: 100%;
    display: inline-flex;
    padding: 4px;
    gap: 5px;
    font-size: 12px;
  }
  details[open] {
    width: 100%;
  }
  h1 {
    width: 100%;
  }
  input[type='search'],
  header button {
    font-size: 12px;
    padding: 7px 10px;
  }
  input[type='search'] {
    flex-basis: 125px;
  }
  .grid-list {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
  }
  nav {
    gap: 15px;
  }
}
</style>

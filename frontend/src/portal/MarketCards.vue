<script setup lang="ts">
import Select from '@/components/common/Select.vue'
import { computed, ref, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { getModelsByPlatform } from '@/composables/useModelWhitelist'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import BaseDialog from '@/components/common/BaseDialog.vue'
import ModelDetail from './ModelDetail.vue'
import { usePortal } from './portal'
import { useModelHealth, tone } from './modelHealth'
import { summary, capability, size, usd } from './marketData'
import { useClipboard } from '@/composables/useClipboard'
const props = defineProps<{ groups: ModelPlazaGroup[]; reference?: boolean }>()
defineEmits<{ table: [] }>()
const { tr, app, auth, docs } = usePortal()
const { copyToClipboard } = useClipboard()
const { enabled, rows, loading, failed, refresh, label } = useModelHealth()
const route = useRoute()
const trial = ref('')
const ModelPlayground = defineAsyncComponent(() => import('./ModelPlayground.vue'))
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
const catalog = Object.keys(vendors)
  .flatMap((platform) =>
    getModelsByPlatform(platform).map((name, position) => ({ name, platform, position })),
  )
  .sort((a, b) => a.position - b.position)
const group = ref(''),
  search = ref(''),
  selectedVendors = ref<string[]>([]),
  limit = ref(24),
  sort = ref('default'),
  context = ref(0),
  filter = ref('all'),
  selected = ref<string[]>([]),
  compare = ref(false),
  media = ref('')
const items = computed(() => {
  const map = new Map<string, { name: string; platform: string; groups: ModelPlazaGroup[] }>()
  if (props.reference) {
    for (const { model: name, platform } of rows.value) map.set(name, { name, platform, groups: [] })
    for (const { name, platform } of catalog)
      if (!map.has(name)) map.set(name, { name, platform, groups: [] })
  } else
    for (const g of props.groups)
      for (const m of g.models) {
        const item = map.get(m.name) ?? {
          name: m.name,
          platform: m.platform || g.platform,
          groups: [] as ModelPlazaGroup[],
        }
        item.groups.push(g)
        map.set(m.name, item)
      }
  return [...map.values()]
    .map((m) => {
      const groups = group.value ? m.groups.filter((g) => String(g.id) === group.value) : m.groups
      const result = summary(m.name, groups)
      const monitoring = rows.value.filter((r) => r.model === m.name)
      const ranks = { bad: 3, warn: 2, good: 1, unknown: 0 }
      const worst = monitoring.sort((a, b) => ranks[tone(b.state)] - ranks[tone(a.state)])[0]
      return { ...m, groups, ...result, worst, monitors: monitoring.length }
    })
    .sort(
      (a, b) =>
        Number(!!b.worst) - Number(!!a.worst) || Number(!!b.meta.context) - Number(!!a.meta.context),
    )
})
const platforms = computed(() => [...new Set(items.value.map((m) => m.platform))])
const modes = computed(() => [...new Set(items.value.flatMap((m) => m.meta.media ?? []))])
const current = computed(() => items.value.find((m) => m.name === route.query.model))
const comparisons = computed(() => items.value.filter((m) => selected.value.includes(m.name)))
const tabs = computed(() => [
  { id: 'all', name: tr('全部模型', 'All models') },
  ...(enabled.value ? [{ id: 'monitored', name: tr('已监测', 'Monitored') }] : []),
  ...(props.reference
    ? []
    : [
        { id: 'multi', name: tr('多分组', 'Multiple groups') },
        { id: 'discount', name: tr('倍率低于 1', 'Below 1×') },
      ]),
  { id: 'reason', name: tr('推理', 'Reasoning') },
  { id: 'vision', name: tr('视觉理解', 'Vision') },
  { id: 'tools', name: tr('工具调用', 'Tools') },
])
type Item = (typeof items.value)[number]
function matches(m: Item, id: string) {
  switch (id) {
    case 'multi':
      return m.groups.length > 1
    case 'discount':
      return m.offers.some((o) => o.rate < 1)
    case 'monitored':
      return !!m.worst
    case 'reason':
      return m.meta.reason
    case 'vision':
      return m.meta.vision
    case 'tools':
      return m.meta.tools
    default:
      return true
  }
}
const results = computed(() => {
  const list = items.value.filter(
    (m) =>
      matches(m, filter.value) &&
      (!selectedVendors.value.length || selectedVendors.value.includes(m.platform)) &&
      (!media.value || m.meta.media?.includes(media.value)) &&
      (!context.value || (m.meta.context ?? 0) >= context.value) &&
      (!group.value || m.groups.some((g) => String(g.id) === group.value)) &&
      m.name.toLowerCase().includes(search.value.trim().toLowerCase()),
  )
  if (sort.value === 'context') list.sort((a, b) => (b.meta.context ?? 0) - (a.meta.context ?? 0))
  if (sort.value === 'input') list.sort((a, b) => (a.input ?? Infinity) - (b.input ?? Infinity))
  if (sort.value === 'rate')
    list.sort((a, b) => (a.offers[0]?.rate ?? Infinity) - (b.offers[0]?.rate ?? Infinity))
  if (sort.value === 'default' && props.reference) {
    const seen = new Map<string, number>()
    return list
      .map((item) => {
        const count = seen.get(item.platform) ?? 0
        seen.set(item.platform, count + 1)
        return { item, count }
      })
      .sort(
        (a, b) =>
          Number(!!b.item.worst) - Number(!!a.item.worst) ||
          Number(!!b.item.meta.context) - Number(!!a.item.meta.context) ||
          a.count - b.count,
      )
      .map((entry) => entry.item)
  }
  return list
})
function reset() {
  search.value = ''
  selectedVendors.value = []
  group.value = ''
  media.value = ''
  context.value = 0
  filter.value = 'all'
  limit.value = 24
  sort.value = 'default'
}
function display(name: string) {
  return name
    .replace(/^gpt-/, 'GPT-')
    .replace(/^claude-/, 'Claude ')
    .replace(/^gemini-/, 'Gemini ')
    .replace(/^deepseek-/, 'DeepSeek ')
}
const mediaName = (key: string) =>
  (
    ({
      text: tr('文本', 'Text'),
      image: tr('图像', 'Image'),
      audio: tr('音频', 'Audio'),
      video: tr('视频', 'Video'),
    }) as Record<string, string>
  )[key] || key
</script>
<template>
  <ModelPlayground v-if="trial && auth.isAuthenticated" :initial-model="trial" @close="trial = ''" />
  <ModelDetail
    v-if="reference && current"
    :groups="[]"
    :name="current.name"
    :platform="current.platform"
    :suggestions="
      items
        .filter((x) => x.platform === current?.platform && x.name !== current?.name)
        .slice(0, 6)
        .map((x) => x.name)
    "
  />
  <div v-else class="market">
    <aside>
      <div class="line">
        <strong>{{ tr('筛选', 'Filters') }}</strong
        ><button @click="reset">{{ tr('重置', 'Reset') }}</button>
      </div>
      <details v-if="modes.length" open>
        <summary>{{ tr('输入模态', 'Input types') }}</summary>
        <label v-for="key in modes" :key="key"
          ><input type="checkbox" :checked="media === key" @change="media = media === key ? '' : key" />{{
            mediaName(key)
          }}</label
        >
      </details>
      <details open>
        <summary>{{ tr('最大输入', 'Input limit') }}</summary>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="n in [64000, 128000, 256000, 1000000]"
            :key="n"
            :aria-pressed="context === n"
            @click="context = context === n ? 0 : n"
          >
            ≥ {{ size(n) }}
          </button>
        </div>
      </details>
      <details open>
        <summary>{{ tr('厂商', 'Providers') }}</summary>
        <label v-for="p in platforms" :key="p"
          ><input type="checkbox" v-model="selectedVendors" :value="p" /><PlatformIcon
            :platform="p"
            size="sm"
          />{{ vendors[p] || p }}<small>{{ items.filter((x) => x.platform === p).length }}</small></label
        >
      </details>
      <Select
        v-if="groups.length"
        class="max-w-[230px]"
        v-model="group"
        :aria-label="tr('计费分组', 'Group')"
        :options="[
          { value: '', label: tr('全部分组', 'All groups') },
          ...groups.map((g) => ({
            value: String(g.id),
            label: g.name + ' · ×' + (g.user_rate_multiplier ?? g.rate_multiplier),
          })),
        ]"
      />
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
            { value: 'context', label: tr('最大输入降序', 'Input limit') },
            ...(reference ? [] : [{ value: 'rate', label: tr('倍率升序', 'Multiplier') }]),
          ]"
        /><button v-if="!reference" @click="$emit('table')">{{ tr('分组价目表', 'Group pricing') }}</button
        ><button class="black" @click="compare = true">
          ⇄ {{ tr('对比', 'Compare') }} {{ selected.length || '' }}
        </button>
      </header>
      <nav>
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
          reference
            ? tr(
                '参考目录 · 基础价格来自项目内置目录，单位为美元 / 百万 Token。可调用模型以密钥分组为准。',
                'Reference only · Base prices per million tokens in USD. Check access with your key.',
              )
            : tr(
                '各项起价分别取自可见分组，按标准时段倍率计算。阶梯及特殊计费见详情。',
                'Minimum prices by column across visible groups. See details for tiered rates.',
              )
        }}
      </p>
      <button v-if="failed" @click="refresh">{{ tr('监测加载失败，重试', 'Retry monitoring') }}</button>
      <div class="grid-list">
        <div
          class="spotlight"
          v-if="
            !search &&
            filter === 'all' &&
            !selectedVendors.length &&
            !group &&
            !media &&
            !context &&
            sort === 'default' &&
            results.length >= 4
          "
        >
          <div class="orbit"></div>
          <div class="orbit second"></div>
          <span>{{ app.siteName }} / {{ reference ? 'DEVELOPER GUIDE' : 'PRICING' }}</span>
          <h2>
            {{
              reference
                ? tr('从模型到第一次调用', 'Make your first call')
                : tr('同一模型，不同计费方案', 'One model, multiple rates')
            }}
          </h2>
          <p>
            {{
              reference
                ? tr(
                    '先确认密钥分组支持的模型，再用代码示例发起请求。',
                    'Check model access for your key and try a code sample.',
                  )
                : tr(
                    '选择一个模型，输入预计用量，对比分组倍率和费用。',
                    'Pick a model and compare group costs for your workload.',
                  )
            }}
          </p>
          <a v-if="reference" :href="docs">{{ tr('打开接入指南', 'Read the guide') }} ↗</a
          ><button v-else @click="$emit('table')">{{ tr('查看分组报价', 'Group pricing') }} →</button>
        </div>
        <article v-for="m in results.slice(0, limit)" :key="m.name">
          <div class="line top">
            <PlatformIcon
              :platform="m.platform"
              size="lg"
              :style="{
                color: (
                  {
                    anthropic: '#c26542',
                    deepseek: '#416aff',
                    gemini: '#3775ed',
                    qwen: '#7853ee',
                    zhipu: '#246deb',
                  } as Record<string, string>
                )[m.platform],
              }"
            />
            <div class="min-w-0">
              <router-link class="title" :to="{ path: '/market', query: { model: m.name } }">{{
                display(m.name)
              }}</router-link
              ><button class="copy" @click="copyToClipboard(m.name)">{{ m.name }} ⧉</button>
            </div>
            <label class="check"
              ><input
                type="checkbox"
                v-model="selected"
                :value="m.name"
                :disabled="selected.length >= 4 && !selected.includes(m.name)"
                :aria-label="tr('加入对比 ', 'Compare ') + m.name"
            /></label>
          </div>
          <p class="intro">
            {{
              m.groups.find((g) => g.description)?.description ||
              capability(m.meta, tr) ||
              m.groups.map((g) => g.name).join(' · ') ||
              vendors[m.platform] ||
              m.platform
            }}
          </p>
          <div class="facts">
            <div>
              {{ tr('厂商', 'Vendor') }}<b>{{ vendors[m.platform] || m.platform }}</b>
            </div>
            <div>
              {{ tr('最大输入', 'Input limit') }}<b>{{ size(m.meta.context) }}</b>
            </div>
            <div>
              {{ tr('输入 / M', 'In / M') }}<b>{{ usd(m.input) }}</b>
            </div>
            <div>
              {{ tr('输出 / M', 'Out / M') }}<b>{{ usd(m.output) }}</b>
            </div>
            <div v-if="!reference">
              {{ tr('分组', 'Groups') }}<b>{{ m.groups.length }}</b>
            </div>
            <div v-if="!reference">
              {{ tr('倍率', 'Rate') }}<b>{{ m.rate }}</b>
            </div>
            <div v-else-if="m.meta.media?.length" class="col-span-2">
              {{ tr('输入类型', 'Inputs') }}<b>{{ m.meta.media.map(mediaName).join(' / ') }}</b>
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
            ><router-link :to="{ path: '/market', query: { model: m.name } }"
              >{{ tr('渠道与价格', 'Details') }} ↗</router-link
            >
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
    <BaseDialog
      :show="compare"
      :title="tr('模型对比', 'Compare models')"
      width="wide"
      @close="compare = false"
      ><p v-if="!comparisons.length">
        {{
          tr(
            '勾选模型卡片右上角的复选框，最多可对比 4 个模型。',
            'Select up to four models using the checkboxes on the cards.',
          )
        }}
      </p>
      <div v-else class="overflow-x-auto">
        <table class="w-full whitespace-nowrap text-left text-sm">
          <tbody>
            <tr
              v-for="(key, i) in [
                tr('模型', 'Model'),
                tr('输入 / M', 'Input'),
                tr('输出 / M', 'Output'),
                tr('最大输入', 'Input limit'),
                tr('生效倍率', 'Rates'),
                tr('分组', 'Groups'),
                tr('监测状态', 'Health'),
              ]"
              :key="key"
            >
              <th>{{ key }}</th>
              <td v-for="m in comparisons" :key="m.name">
                {{
                  [
                    m.name,
                    usd(m.input),
                    usd(m.output),
                    size(m.meta.context),
                    m.rate,
                    m.groups.map((g) => g.name).join(' · ') || '—',
                    m.worst ? label(m.worst.state) : '—',
                  ][i]
                }}
              </td>
            </tr>
          </tbody>
        </table>
        <p class="hint">
          {{
            reference
              ? tr('参考价 · USD', 'Reference · USD')
              : tr('标准时段起价 · USD', 'Standard rates from · USD')
          }}
        </p>
      </div></BaseDialog
    >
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
input[type='checkbox'] {
  accent-color: #171d27;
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
.black,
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
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 328px), 1fr));
  gap: 14px;
}
.spotlight {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 15px;
  background: linear-gradient(135deg, #eaf1ff, #f4f7ff 46%, #bfdafc);
  border-radius: 17px;
  padding: 26px;
  color: #102249;
}
.spotlight span {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 1.2px;
}
.spotlight h2 {
  font-weight: 650;
  font-size: 23px;
  line-height: 1.25;
  max-width: 80%;
}
.spotlight p {
  font-size: 13px;
  line-height: 1.8;
  max-width: 65%;
  color: #405782;
}
.spotlight a,
.spotlight button {
  background: white;
  color: #294cdc;
  padding: 9px 15px;
  border-radius: 9px;
}
.orbit {
  position: absolute;
  z-index: -1;
  width: 260px;
  height: 260px;
  border-radius: 50%;
  right: -120px;
  bottom: -90px;
  border: 34px solid #699af4;
  box-shadow:
    inset 8px 3px 20px #3654db,
    0 0 30px #5a83eb30;
  transform: skew(-22deg) rotate(-30deg);
}
.orbit.second {
  bottom: -50px;
  right: -108px;
  transform: skew(14deg) rotate(28deg);
  border-color: #89b7ff8a;
  box-shadow:
    inset 8px 3px 24px #244dd48c,
    0 0 22px #6185eb52;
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
.grid-list article:hover,
.grid-list article:has(.check input:checked) {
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
.check,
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
.check {
  margin-left: auto;
  align-self: flex-start;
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
td,
th {
  padding: 14px;
  border-bottom: 1px solid #8798aa24;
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
    display: inline-flex;
    padding: 4px;
    gap: 5px;
    font-size: 12px;
  }
  details[open]:last-of-type {
    white-space: nowrap;
    overflow-x: auto;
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

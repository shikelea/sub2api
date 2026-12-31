<script setup lang="ts">
import ModelChannels from './ModelChannels.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import MyModelTrend from './MyModelTrend.vue'
import { computed, defineAsyncComponent } from 'vue'
const ModelPlayground = defineAsyncComponent(() => import('./ModelPlayground.vue'))
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import OfferTable from './OfferTable.vue'
import { ref } from 'vue'
const trial = ref(false)
import { summary, capability, size, usd } from './marketData'
import type { HealthRow } from './modelHealth'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
const props = defineProps<{
  groups: ModelPlazaGroup[]
  name: string
  platform?: string
  suggestions?: string[]
}>()
const { tr, docs, auth, base, settings } = usePortal()
const { copyToClipboard } = useClipboard()
const matches = computed(() =>
  props.groups
    .map((g) => ({ ...g, models: g.models.filter((m) => m.name === props.name) }))
    .filter((g) => g.models.length),
)
const related = computed(
  () =>
    props.suggestions ??
    Array.from(
      new Set(
        props.groups
          .filter((g) => matches.value.some((m) => m.id === g.id))
          .flatMap((g) => g.models.map((m) => m.name)),
      ),
    )
      .filter((n) => n !== props.name)
      .slice(0, 8),
)
const health = ref<HealthRow[]>([])
const info = computed(() => summary(props.name, matches.value))
const overview = computed(() => [
  [tr('最大输入', 'Input limit'), size(info.value.meta.context)],
  [tr('最大输出', 'Output limit'), size(info.value.meta.max)],
  [tr('基础参考价 / M', 'Base reference / M'), usd(info.value.refIn) + ' / ' + usd(info.value.refOut)],
  ...(matches.value.length
    ? [
        [tr('分组倍率', 'Rate range'), info.value.rate],
        [tr('标准起价 / M', 'Prices from / M'), usd(info.value.input) + ' / ' + usd(info.value.output)],
      ]
    : []),
])
</script>
<template>
  <ModelPlayground
    v-if="trial && auth.isAuthenticated"
    :key="name"
    :initial-model="name"
    @close="trial = false"
  />
  <article class="detail">
    <router-link to="/market">← {{ tr('模型市场', 'Model market') }}</router-link>
    <template v-if="matches.length || platform">
      <header>
        <div class="identity">
          <PlatformIcon :platform="platform || matches[0]?.platform" size="lg" />
          <div>
            <h1>{{ name }}</h1>
            <button @click="copyToClipboard(name)">{{ name }} ⧉</button> ·
            {{ platform || matches[0]?.platform }}
          </div>
        </div>
        <a :href="docs">{{ tr('API 文档', 'API docs') }} ↗</a
        ><button
          v-if="auth.isAuthenticated"
          class="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
          @click="trial = true"
        >
          {{ tr('试用模型', 'Try model') }}</button
        ><router-link v-else :to="{ path: '/login', query: { redirect: $route.fullPath } }">{{
          tr('登录试用', 'Sign in to try')
        }}</router-link>
      </header>
      <nav>
        <a href="#overview">{{ tr('介绍', 'Overview') }}</a
        ><a v-if="matches.length" href="#offers">{{ tr('渠道与倍率', 'Pricing') }}</a
        ><a href="#channels">{{ tr('渠道状态', 'Health') }}</a
        ><a v-if="auth.isAuthenticated && !auth.isSimpleMode" href="#my-trend">{{
          tr('调用趋势', 'Usage')
        }}</a
        ><a href="#connect">{{ tr('API 接入', 'Connect') }}</a
        ><a v-if="related.length" href="#related">{{ tr('相关模型', 'Related') }}</a>
      </nav>
      <div
        v-if="settings?.subscription_enabled !== false && settings?.payment_enabled && !auth.isSimpleMode"
        class="plan-link"
      >
        <router-link to="/pricing"
          >{{
            tr('按量与订阅如何选择？查看套餐和额度', 'Compare pay-as-you-go and subscription plans')
          }}
          →</router-link
        >
      </div>
      <div class="sheet">
        <section id="overview">
          <h2>{{ tr('模型介绍', 'Model overview') }}</h2>
          <p>{{ capability(info.meta, tr) }} {{ info.meta.media?.join(' / ') }}</p>
          <p>
            {{
              matches.length
                ? tr(
                    '价格按输入 / 输出排列，单位为美元 / 百万 Token。不同分组的计费规则可能不同。',
                    'Prices are input / output in USD per million tokens. Rates vary by group.',
                  )
                : tr(
                    '项目内置参考目录 · 基础价为美元 / 百万 Token，未包含阶梯和分组倍率。本站未开放分组报价。',
                    'Reference catalog · Base prices per million tokens in USD, excluding tiers and group rates. Group pricing is private.',
                  )
            }}
          </p>
          <dl>
            <div v-for="[key, value] in overview" :key="key">
              <dt>{{ key }}</dt>
              <dd>{{ value }}</dd>
            </div>
          </dl>
        </section>
        <OfferTable v-if="matches.length" :key="name" :name="name" :groups="matches" :health="health" />
        <ModelChannels :name="name" @health="health = $event" />
        <MyModelTrend v-if="auth.isAuthenticated && !auth.isSimpleMode" id="my-trend" :model="name" />
        <section id="connect">
          <h2>
            {{ tr('API 接入', 'Connect') }}
            <router-link to="/keys" class="ml-3 text-sm font-normal"
              >{{ tr('管理密钥', 'API keys') }} ↗</router-link
            >
          </h2>
          <div class="connect">
            <span>Base URL</span><code>{{ base }}</code
            ><button @click="copyToClipboard(base)">{{ tr('复制地址', 'Copy URL') }}</button>
          </div>
          <div class="connect">
            <span>Model ID</span><code>{{ name }}</code
            ><button @click="copyToClipboard(name)">{{ tr('复制模型 ID', 'Copy model ID') }}</button>
          </div>
        </section>
        <section v-if="related.length" id="related">
          <h2>{{ tr('相关模型', 'Related models') }}</h2>
          <div class="related">
            <router-link v-for="id in related" :key="id" :to="{ path: '/market', query: { model: id } }"
              >{{ id }} ↗<small>{{ capability(summary(id, []).meta, tr) }}</small></router-link
            >
          </div>
        </section>
      </div></template
    >
    <p v-else>{{ tr('当前没有可查看的分组。', 'No groups available.') }}</p>
  </article>
</template>
<style scoped>
.plan-link {
  background: #8596ef14;
  padding: 12px 18px;
  color: #5072da;
  font-size: 13px;
  border-radius: 8px;
}
.detail {
  --paper: #fff;
  --muted: #6a7484;
  --edge: #8392a82b;
  --ink: #151921;
  max-width: 1240px;
  margin: auto;
  font-size: 14px;
  overflow-wrap: anywhere;
  color: var(--ink);
}
.dark .detail {
  --paper: #151f31;
  --muted: #abb5c8;
  --ink: #edf2ff;
}
.detail > a,
header button,
small,
p,
dt {
  color: var(--muted);
  font-size: 13px;
}
header,
nav,
.identity,
.connect {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}
header {
  margin: 24px 0 16px;
}
.identity {
  margin-right: auto;
  min-width: 0;
}
.identity > svg {
  width: 44px;
  height: 44px;
  padding: 7px;
  background: var(--paper);
  border-radius: 12px;
}
.identity > div {
  min-width: 0;
}
h1 {
  font-size: 22px;
  font-weight: 600;
  margin-bottom: 4px;
}
header a {
  padding: 9px 16px;
  border: 1px solid var(--edge);
  border-radius: 8px;
}
header a:last-child {
  background: var(--ink);
  color: var(--paper);
}
nav {
  gap: 28px;
  flex-wrap: nowrap;
  overflow: auto;
  white-space: nowrap;
}
nav a {
  padding: 14px 0;
  border-bottom: 2px solid transparent;
}
nav a:hover,
nav a:focus {
  border-color: currentColor;
}
.sheet {
  padding: 28px 0;
  position: relative;
  isolation: isolate;
}
.sheet:before {
  content: '';
  position: absolute;
  inset: 0 calc((100% - 100vw) / 2 + 10px);
  background: var(--paper);
  z-index: -1;
}
.sheet > section {
  scroll-margin-top: 125px;
  margin: 0 0 40px;
}
h2 {
  font-size: 19px;
  font-weight: 600;
  margin-bottom: 14px;
}
p {
  line-height: 1.8;
  margin-bottom: 10px;
}
dl,
.related {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 176px), 1fr));
  gap: 12px;
  margin-top: 20px;
}
dl div,
.related a {
  padding: 16px;
  border: 1px solid var(--edge);
  border-radius: 12px;
}
dd,
small {
  display: block;
  margin-top: 8px;
  font-weight: 500;
}
.related a:hover {
  border-color: #699aff;
}
.connect {
  padding: 14px 16px;
  background: #8099ba0c;
  border-radius: 8px;
  margin: 6px 0;
}
.connect span {
  width: 80px;
  color: var(--muted);
}
code {
  flex: 1;
  min-width: 100px;
}
.connect button {
  color: #527af5;
}
@media (max-width: 600px) {
  dl,
  .related {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  nav {
    gap: 18px;
  }
  .sheet {
    padding-top: 20px;
  }
  dd {
    font-size: 13px;
  }
}
</style>

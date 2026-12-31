<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClipboard } from '@/composables/useClipboard'
import Icon from '@/components/icons/Icon.vue'
import HomeSections from './HomeSections.vue'
import PortalNav from './PortalNav.vue'
import GlassArt from './GlassArt.vue'
import { usePortal } from './portal'
const { tr, settings, base, docs, market } = usePortal()
const { copied, copyToClipboard } = useClipboard()
const notice = ref(true)
const deck = ref<HTMLElement>()
const cards = computed(() => [
  { name: tr('创建 API 密钥', 'Create API keys'), url: '/keys', art: 'ice', tag: 'API KEY' },
  { name: tr('发起第一次调用', 'Your first request'), url: docs.value, art: 'code', tag: 'QUICKSTART' },
  { name: tr('查看用量趋势', 'Usage analytics'), url: '/dashboard', art: 'wave', tag: 'INSIGHTS' },
  { name: tr('充值与订阅', 'Plans and billing'), url: '/pricing', art: 'orbit', tag: 'BILLING' },
  { name: tr('查询密钥用量', 'Key usage'), url: '/key-usage', art: 'bars', tag: 'USAGE' },
  ...(market.value
    ? [{ name: tr('探索模型市场', 'Browse models'), url: '/model-plaza', art: 'ice', tag: 'MODELS' }]
    : []),
])
function scrollDeck(dir: number) {
  const el = deck.value
  if (!el) return
  const end = el.scrollWidth - el.clientWidth
  el.scrollTo({
    left:
      dir < 0 && el.scrollLeft < 2
        ? end
        : dir > 0 && el.scrollLeft >= end - 2
          ? 0
          : el.scrollLeft + dir * (el.children[0].clientWidth + 18),
    behavior: 'smooth',
  })
}
</script>
<template>
  <div class="landing">
    <div v-if="notice" class="announce">
      <a :href="docs"
        >✦
        {{
          tr(
            '初次接入？从创建密钥到发送第一条请求，查看快速入门',
            'New here? Get started with your first API request',
          )
        }}
        →</a
      ><button :aria-label="tr('关闭', 'Dismiss')" @click="notice = false">×</button>
    </div>
    <PortalNav />
    <main>
      <section class="hero">
        <h1>{{ tr('一个接口', 'One API') }}<br />{{ tr('连接多种模型', 'Multiple models') }}</h1>
        <p>
          {{
            settings?.site_subtitle && settings.site_subtitle !== 'Subscription to API Conversion Platform'
              ? settings.site_subtitle
              : tr(
                  '统一管理 API 密钥，随时查看调用与费用',
                  'Manage API keys, usage and spending in one place',
                )
          }}
        </p>
        <div class="endpoint">
          <code>{{ base }}</code
          ><button @click="copyToClipboard(base)">
            <Icon name="copy" size="sm" />{{
              copied ? tr('已复制', 'Copied') : tr('复制地址', 'Copy URL')
            }}</button
          ><a :href="docs" :aria-label="tr('快速入门', 'Get started')"
            ><Icon name="arrowRight" size="md"
          /></a>
        </div>
        <div class="protocols">
          <span
            v-for="(label, i) in [
              'Chat Completions',
              'Responses',
              'Messages',
              'Embeddings',
              'Images',
              'Audio',
            ]"
            :key="label"
            ><b>{{ ['◉', '⟡', '◍', '⧉', '◩', '≋'][i] }}</b
            >{{ label }}</span
          >
        </div>
      </section>
      <section class="library">
        <div ref="deck" class="deck">
          <a v-for="card in cards" :key="card.art + card.url" :href="card.url" :class="card.art">
            <small>{{ card.tag }}</small>
            <GlassArt v-if="card.art === 'ice'" />
            <svg v-else viewBox="0 0 320 180" aria-hidden="true">
              <g v-if="card.art === 'wave'" fill="none" stroke="#afeaff" stroke-width=".7">
                <path
                  v-for="i in 52"
                  :key="i"
                  :d="
                    'M-10 ' +
                    (45 + i * 1.8) +
                    ' Q75 ' +
                    (195 - i * 2) +
                    ' 171 ' +
                    (73 + i * 0.9) +
                    ' T340 ' +
                    (35 + i * 2.7)
                  "
                  :opacity="0.25 + i * 0.012"
                />
              </g>
              <g v-else-if="card.art === 'orbit'" transform="translate(210 78) rotate(-32)">
                <circle r="49" fill="#bec6ff" />
                <circle r="44" fill="#303370" />
                <ellipse
                  v-for="i in 15"
                  :key="i"
                  :rx="69 + i * 2"
                  :ry="10 + i"
                  fill="none"
                  stroke="#e0d9ff"
                  stroke-width=".7"
                />
                <circle cx="79" cy="-23" r="7" fill="#fff" />
              </g>
              <g v-else-if="card.art === 'code'" transform="translate(104 33) skewY(-10)">
                <rect
                  v-for="i in 4"
                  :key="i"
                  :x="i * 8"
                  :y="i * 6"
                  width="144"
                  height="86"
                  rx="9"
                  fill="#082321"
                  stroke="#71ebd9"
                  :opacity="i * 0.23"
                />
                <text x="86" y="83" fill="#bafff9" font-size="39" font-family="monospace">&lt;/&gt;</text>
              </g>
              <g v-else>
                <rect
                  v-for="i in 13"
                  :key="i"
                  :x="74 + i * 16"
                  :y="136 - i * 8"
                  width="12"
                  :height="i * 8"
                  fill="#fff"
                  :opacity="i * 0.07"
                />
              </g>
            </svg>
            <strong>{{ card.name }} <span>↗</span></strong>
          </a>
        </div>
        <div class="arrows">
          <button
            v-for="d in [-1, 1]"
            :key="d"
            :aria-label="d < 0 ? tr('上一项', 'Previous') : tr('下一项', 'Next')"
            @click="scrollDeck(d)"
          >
            {{ d < 0 ? '←' : '→' }}
          </button>
        </div>
      </section>
    </main>
    <HomeSections />
  </div>
</template>
<style scoped>
.landing {
  min-height: 100vh;
  background: white;
  color: #101320;
}
.announce {
  position: relative;
  text-align: center;
  padding: 10px 36px;
  color: white;
  background: #304dff;
  font-size: 13px;
}
.announce button {
  position: absolute;
  right: 20px;
  top: 4px;
  font-size: 20px;
}
.hero {
  position: relative;
  text-align: center;
  padding: clamp(52px, 7vh, 90px) 16px 0;
  overflow: hidden;
  background:
    radial-gradient(ellipse 33% 154% at 74% 95%, #9bc9ff 0%, transparent 80%),
    linear-gradient(115deg, #f9fafc 12%, #e6f8f6 54%, #d7efff 71%, #effaf5);
}
.hero:before {
  content: '';
  position: absolute;
  inset: -20%;
  background: repeating-linear-gradient(102deg, transparent 0 65px, #ffffff70 120px, transparent 175px);
  filter: blur(17px);
  pointer-events: none;
}
.hero > * {
  position: relative;
}
.hero h1 {
  font-size: clamp(40px, 4.3vw, 74px);
  font-weight: 500;
  line-height: 1.24;
  letter-spacing: -0.045em;
}
.hero p {
  margin: 16px auto 42px;
  font-size: 15px;
  opacity: 0.68;
}
.endpoint {
  margin: auto;
  width: min(630px, 94%);
  background: #fff;
  color: #141925;
  border-radius: 15px;
  box-shadow:
    0 0 0 5px #ffffff5e,
    0 0 28px #577eff3b,
    1px -1px 3px #4867ff8c;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px 10px 22px;
  font-size: 13px;
}
.endpoint code {
  flex: 1;
  text-align: left;
  overflow: auto;
  color: #515d75;
  white-space: nowrap;
}
.endpoint button,
.endpoint a {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 10px;
  font-weight: 600;
}
.endpoint button:hover {
  color: #304dff;
}
.endpoint a {
  border-left: 1px solid #e1e5eb;
  padding-right: 4px;
}
.protocols {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  gap: 28px;
  margin: 54px auto 23px;
  max-width: 1350px;
  opacity: 0.42;
  color: #455676;
  flex-wrap: wrap;
  font-size: 17px;
  font-weight: 600;
}
.protocols span {
  display: flex;
  align-items: center;
  gap: 8px;
}
.protocols b {
  font-size: 27px;
}
.library {
  padding: clamp(36px, 6vh, 78px) 0 28px;
}
.deck {
  display: flex;
  gap: 18px;
  overflow: auto;
  scrollbar-width: none;
  scroll-snap-type: x mandatory;
  scroll-padding: 5vw;
  padding: 0 5vw;
}
.deck a {
  position: relative;
  isolation: isolate;
  flex: 0 0 clamp(280px, 23vw, 440px);
  aspect-ratio: 1.88;
  overflow: hidden;
  border-radius: 13px;
  color: white;
  scroll-snap-align: start;
}
.deck svg {
  position: absolute;
  height: 100%;
  right: 0;
  top: 0;
  transition: transform 0.45s;
}
.deck a:hover svg {
  transform: scale(1.08);
}
.deck a:after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 47%, #061131ac);
}
.ice {
  background: linear-gradient(140deg, #d6eaff, #9eaefa 50%, #f8d4c9);
}
.ice svg {
  right: 7%;
  height: 106%;
}
.code {
  background: radial-gradient(ellipse at 15% 0, #08685f, transparent 65%), #071321;
}
.wave {
  background: radial-gradient(ellipse at 80% 0, #c6e8ff, #5652cd 41%, #091a58 80%);
}
.orbit {
  background: radial-gradient(circle at 70% 34%, #8b8be9, #171b44 55%, #090e25);
}
.bars {
  background: linear-gradient(140deg, #052664, #6a9eff);
}
.deck small,
.deck strong {
  position: absolute;
  z-index: 1;
  left: 20px;
  right: 20px;
}
.deck small {
  top: 18px;
  font-size: 10px;
  letter-spacing: 0.13em;
}
.deck strong {
  bottom: 16px;
  font-size: 17px;
  font-weight: 500;
}
.deck strong span {
  float: right;
}
.arrows {
  display: flex;
  gap: 14px;
  justify-content: center;
  margin-top: 24px;
}
.arrows button {
  width: 38px;
  height: 38px;
  border: 1px solid #8692a444;
  border-radius: 50%;
  font-size: 18px;
}
.arrows button:hover {
  background: #304dff;
  color: white;
}

.dark .landing {
  background: #101623;
  color: white;
}
.dark .hero {
  background: radial-gradient(ellipse at 72% 77%, #214786, #101724 75%);
}
.dark .hero:before {
  opacity: 0.1;
}
.dark .protocols {
  color: white;
}
@media (max-width: 720px) {
  .hero p {
    font-size: 13px;
    margin: 15px 0 30px;
  }
  .endpoint {
    padding: 8px 6px 8px 12px;
    gap: 3px;
    font-size: 11px;
  }
  .protocols {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
    font-size: 13px;
    text-align: left;
    max-width: 320px;
    margin-top: 36px;
  }
  .protocols b {
    font-size: 20px;
  }
  .announce {
    font-size: 11px;
  }
  .deck a {
    flex-basis: 78vw;
  }
}
</style>

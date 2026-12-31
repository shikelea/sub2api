<script setup lang="ts">
import { computed } from 'vue'
import { usePortal } from './portal'
import ModelMatrix from './ModelMatrix.vue'
import PlanPreview from './PlanPreview.vue'
import PortalFooter from './PortalFooter.vue'
const { tr, subtitle, market, docs, settings, auth } = usePortal()
const features = computed(() => [
  [
    tr('统一接口', 'One API'),
    tr(
      '在已有应用里配置服务地址和密钥，沿用熟悉的请求格式。',
      'Use your existing client with the service URL and key.',
    ),
    docs.value,
  ],
  [
    tr('按项目管理密钥', 'Project keys'),
    tr(
      '为不同应用分配密钥，在控制台管理访问权限。',
      'Separate applications with individual keys and access settings.',
    ),
    '/keys',
  ],
  [
    tr('核对调用记录', 'Request history'),
    tr('按日期查找请求，查看输入、输出与缓存用量。', 'Review input, output and cached tokens by date.'),
    '/usage',
  ],
  [
    tr('跟踪模型用量', 'Model insights'),
    tr('切换小时或日期视图，对比请求次数与 Token 消耗。', 'Explore hourly and daily requests and tokens.'),
    '/dashboard',
  ],
  [
    tr('管理费用与订阅', 'Billing options'),
    tr('查看账户可用的计费方式与订阅入口。', 'Explore billing options available to your account.'),
    '/pricing',
  ],
])
</script>
<template>
  <div class="lower">
    <div class="features">
      <h2>{{ tr('从接入到日常管理', 'From integration to operations') }}</h2>
      <div class="tiles">
        <a v-for="([title, desc, url], i) in features" :key="title" :href="url">
          <div class="scene" aria-hidden="true">
            <div v-if="i === 0" class="snippet">{ <em>model</em> , <em>messages</em> }</div>
            <svg v-else-if="i === 1" viewBox="0 0 280 126">
              <g v-for="j in 3" :key="j" :transform="'translate(' + j * 14 + ',' + (j * 27 - 18) + ')'">
                <rect width="208" height="31" rx="8" fill="white" stroke="#d4defb" />
                <circle cx="18" cy="16" r="6" fill="#536cff" />
                <path d="M38 16H149" stroke="#a4adce" stroke-width="5" stroke-dasharray="4 4" />
              </g>
            </svg>
            <svg v-else-if="i === 2" viewBox="0 0 280 126">
              <rect x="24" y="8" width="232" height="110" rx="12" fill="white" />
              <path d="M42 80H240M42 52H240" stroke="#e1e6fb" />
              <path
                d="M42 91L75 65 105 69 129 38 156 66 194 45 215 50 239 26"
                fill="none"
                stroke="#465aff"
                stroke-width="3"
              />
              <circle cx="239" cy="26" r="5" fill="#4355ee" />
            </svg>
            <div v-else-if="i === 3" class="bars">
              <i
                v-for="(v, j) in [22, 46, 36, 68, 40, 86, 59, 80, 100, 72, 55, 68]"
                :key="j"
                :style="{ height: v + '%' }"
              ></i>
            </div>
            <div v-else class="wallet"><div></div></div>
          </div>
          <h3>{{ title }} <span>↗</span></h3>
          <p>{{ desc }}</p></a
        >
      </div>
      <ModelMatrix v-if="market" />
      <PlanPreview
        v-if="
          auth.isAuthenticated &&
          !auth.isSimpleMode &&
          settings?.payment_enabled &&
          settings.subscription_enabled !== false
        "
      />
      <div class="guide">
        <div>
          <small>QUICKSTART</small>
          <h2>{{ tr('把模型接入你的应用', 'Connect your application') }}</h2>
          <p>
            {{
              tr(
                '从控制台创建密钥，选择分组支持的模型，再发送一条测试请求。',
                'Create a key, choose a model in your group, and send a test request.',
              )
            }}
          </p>
          <a :href="docs">{{ tr('查看接入示例', 'See examples') }} →</a>
        </div>
        <pre><span>● ● ●</span>

POST /v1/chat/completions

{
  "model": "MODEL_ID",
  "messages": [
    { "role": "user", "content": "Hello" }
  ]
}</pre>
      </div>
    </div>
    <div class="start">
      <div aria-hidden="true"><i></i><i></i><i></i></div>
      <section>
        <h2>{{ tr('开始使用 API', 'Get started') }}</h2>
        <p v-if="subtitle">{{ subtitle }}</p>
        <router-link to="/keys">{{ tr('管理密钥', 'Manage keys') }} ↗</router-link>
      </section>
    </div>
    <PortalFooter />
  </div>
</template>
<style scoped>
.features {
  max-width: 1320px;
  padding: 82px 5% 118px;
  margin: auto;
}
.lower h2 {
  font-size: clamp(24px, 2.5vw, 38px);
  font-weight: 500;
  text-align: center;
  letter-spacing: -0.03em;
}
.tiles {
  margin: 48px auto 100px;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 20px;
}
.tiles a {
  grid-column: span 2;
  overflow: hidden;
  border-radius: 20px;
  border: 1px solid #97a2bb31;
}
.tiles a:nth-child(n + 4) {
  grid-column: span 3;
}
.tiles a:hover span {
  color: #425cff;
}
.scene {
  height: 185px;
  background: linear-gradient(110deg, #dffff2, #cdeaff);
  display: grid;
  place-items: center;
}
.scene > * {
  transition: transform 0.4s;
}
.tiles a:hover .scene > * {
  transform: translateY(-5px);
}
.scene svg {
  height: 75%;
  max-width: 95%;
}
.tiles a:nth-child(even) .scene {
  background: linear-gradient(110deg, #dfefff, #c0ddff);
}
.tiles a:nth-child(3n) .scene,
.tiles a:nth-child(5) .scene {
  background: linear-gradient(110deg, #e2e1ff, #f0f6ff);
}
.tiles h3 {
  font-size: 18px;
  font-weight: 600;
  padding: 20px 22px 0;
}
.tiles span {
  float: right;
}
.tiles p,
.guide p,
.start p {
  font-size: 14px;
  opacity: 0.68;
  line-height: 1.8;
}
.tiles p {
  padding: 8px 22px 24px;
}
.snippet {
  font: 15px monospace;
  padding: 22px 18px;
  border-radius: 14px;
  background: #fff;
  color: #334769;
  box-shadow: 0 12px 28px #487aaa20;
}
.snippet em {
  color: #2a5fff;
  font-style: normal;
}
.bars {
  display: flex;
  align-items: end;
  gap: 8px;
  width: min(78%, 320px);
  height: 60%;
}
.bars i {
  flex: 1;
  background: linear-gradient(#fff, #94aeff);
  border-radius: 5px;
}
.bars i:nth-child(9) {
  background: linear-gradient(#2934db, #99c1fb);
}
.wallet {
  width: 177px;
  height: 110px;
  transform: rotate(-9deg);
  border-radius: 16px;
  background: linear-gradient(150deg, #c2daff, #5b6efc);
  box-shadow: 12px 14px 0 #fff9;
}
.wallet div {
  margin: 44px 0 0 auto;
  background: white;
  width: 58px;
  height: 24px;
  border-radius: 8px 0 0 8px;
}
.guide,
.start {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  align-items: center;
}
.guide h2,
.start h2 {
  text-align: left;
}
.guide h2 {
  margin: 15px 0;
}
.guide small {
  color: #4c66fe;
  font-weight: bold;
  letter-spacing: 0.15em;
}
.guide a,
.start a {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 10px;
  background: #14161b;
  color: white;
  margin-top: 24px;
}
.guide pre {
  padding: 34px;
  font-size: 14px;
  overflow: auto;
  line-height: 1.6;
  color: #e4f4ff;
  border-radius: 20px;
  background: radial-gradient(circle at 92% 5%, #284991, #101a35 60%);
}
.guide pre span {
  color: #91aaff;
}
.start {
  background: #899fc018;
  overflow: hidden;
  position: relative;
  padding: 50px 6%;
}
.start > div {
  display: flex;
  justify-content: center;
  transform: translateY(35%);
}
.start i {
  width: 29%;
  aspect-ratio: 1/1.38;
  border-radius: 50%;
  transform: rotate(36deg);
  margin-left: -10%;
  box-shadow:
    inset -18px 8px 26px #7ca2ff,
    inset -38px 18px 36px #bbcfff,
    6px -4px 18px #a8beff66;
}
.start i:nth-child(2) {
  transform: rotate(26deg) translateY(8%);
}
@media (max-width: 800px) {
  .tiles,
  .start,
  .guide {
    grid-template-columns: minmax(0, 1fr);
  }
  .tiles a:nth-child(n) {
    grid-column: auto;
  }
  .start > div {
    display: none;
  }
  .features {
    padding: 35px 5% 60px;
  }
  .tiles {
    margin: 26px auto 60px;
  }
  .guide pre {
    font-size: 11px;
    padding: 18px;
  }
}
</style>

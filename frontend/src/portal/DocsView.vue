<script setup lang="ts">
import PortalFooter from './PortalFooter.vue'
import { computed, ref } from 'vue'
import PortalNav from './PortalNav.vue'
import { usePortal } from './portal'
import { useClipboard } from '@/composables/useClipboard'
const { tr, base, market, docs } = usePortal()
const { copyToClipboard } = useClipboard()
const lang = ref('cURL')
function sample(index: number, curl: string) {
  const url = JSON.stringify(base.value + (index ? '/chat/completions' : '/models'))
  const payload = '{"model":"MODEL_ID","messages":[{"role":"user","content":"Hello"}]}'
  if (lang.value === 'Python')
    return [
      'import os, requests',
      '',
      'headers = {"Authorization": "Bearer " + os.environ["API_KEY"]}',
      'response = requests.' +
        (index ? 'post' : 'get') +
        '(' +
        url +
        ', headers=headers' +
        (index ? ', json=' + payload : '') +
        ', timeout=60)',
      'response.raise_for_status()',
      'print(response.json())',
    ].join('\n')
  if (lang.value === 'Node.js')
    return [
      'const response = await fetch(' + url + ', {',
      '  headers: { Authorization: "Bearer " + process.env.API_KEY, "Content-Type": "application/json" },',
      ...(index ? ['  method: "POST",', '  body: JSON.stringify(' + payload + ')'] : []),
      '})',
      'console.log(await response.json())',
    ].join('\n')
  return curl
}
const examples = computed(() => [
  {
    title: tr('查看可用模型', 'List models'),
    code: "curl '" + base.value + '/models\' -H "Authorization: Bearer $API_KEY"',
  },
  {
    title: tr('发送对话请求', 'Send a chat request'),
    code: [
      "curl '" + base.value + "/chat/completions'",
      '  -H "Authorization: Bearer $API_KEY"',
      '  -H "Content-Type: application/json"',
      `  -d '{"model":"MODEL_ID","messages":[{"role":"user","content":"Hello"}]}'`,
    ].join(' ' + String.fromCharCode(92, 10)),
  },
])
</script>
<template>
  <div class="manual">
    <PortalNav />
    <main>
      <aside>
        <strong>{{ tr('开发者文档', 'Developer guide') }}</strong
        ><a href="#start">{{ tr('快速接入', 'Quickstart') }}</a
        ><a v-for="(ex, i) in examples" :key="i" :href="'#sample' + i">{{ ex.title }}</a
        ><a href="#errors">{{ tr('常见错误', 'Errors') }}</a>
      </aside>
      <article id="start">
        <small>API / QUICKSTART</small>
        <h1>{{ tr('快速接入', 'Quickstart') }}</h1>
        <p>
          {{
            tr(
              '以下示例使用兼容 OpenAI 的对话接口。先在',
              'For OpenAI-compatible chat, first create a key in',
            )
          }}
          <router-link to="/keys">{{ tr('密钥管理', 'API keys') }}</router-link>
          {{
            tr(
              '创建密钥，在本地终端将密钥保存到环境变量 API_KEY。请勿把密钥放入前端代码或公开仓库。',
              'and set API_KEY in your shell. Keep keys out of browser code and public repositories.',
            )
          }}
        </p>
        <div class="address">
          <code>{{ base }}</code
          ><button @click="copyToClipboard(base)">{{ tr('复制地址', 'Copy URL') }}</button>
        </div>
        <section v-for="(ex, i) in examples" :id="'sample' + i" :key="i">
          <h2>{{ i + 1 }}. {{ ex.title }}</h2>
          <p v-if="i">
            {{
              tr(
                '将 MODEL_ID 替换为上一步返回的、支持对话的模型 ID。',
                'Replace MODEL_ID with a chat model ID from the previous response.',
              )
            }}
          </p>
          <p v-else>
            {{ tr('返回的模型取决于密钥所属分组。', 'Available models depend on the key group.') }}
            <router-link v-if="market" to="/model-plaza"
              >{{ tr('查看模型市场', 'Browse models') }} ↗</router-link
            >
          </p>
          <div class="sample">
            <div>
              <nav>
                <button
                  v-for="l in ['cURL', 'Python', 'Node.js']"
                  :key="l"
                  :aria-pressed="lang === l"
                  @click="lang = l"
                >
                  {{ l }}
                </button>
              </nav>
              <button @click="copyToClipboard(sample(i, ex.code))">{{ tr('复制示例', 'Copy') }}</button>
            </div>
            <pre>{{ sample(i, ex.code) }}</pre>
          </div>
        </section>
        <h2 id="errors">{{ tr('常见错误', 'Errors') }}</h2>
        <p>
          401
          {{ tr('检查密钥是否有效，确认 Bearer 后有空格。', 'Check your key and the space after Bearer.') }}
        </p>
        <p>
          429
          {{ tr('检查额度与并发限制，稍后重试。', 'Check quota and concurrency limits before retrying.') }}
        </p>
        <a v-if="docs != '/docs/intro'" :href="docs">{{ tr('完整文档', 'More documentation') }} ↗</a>
      </article>
    </main>
    <PortalFooter />
  </div>
</template>
<style scoped>
nav {
  display: flex;
  gap: 18px;
}
.sample nav button[aria-pressed='true'] {
  color: white;
  border-bottom: 1px solid;
}
.manual {
  min-height: 100vh;
  background: white;
  color: #182138;
}
.dark .manual {
  background: #0f1521;
  color: #eef2ff;
}
main {
  max-width: 1160px;
  margin: auto;
  display: grid;
  grid-template-columns: 215px minmax(0, 1fr);
  gap: 6vw;
  padding: 54px 5% 90px;
}
aside {
  display: grid;
  gap: 19px;
  align-self: start;
  font-size: 14px;
  position: sticky;
  top: 94px;
}
aside a {
  opacity: 0.7;
}
article {
  min-width: 0;
}
article a,
button,
aside a:hover,
small {
  color: #456aff;
}
h1 {
  font-size: 34px;
  font-weight: 600;
  margin: 12px 0;
}
h2 {
  font-size: 20px;
  font-weight: 600;
  margin: 36px 0 12px;
}
p {
  font-size: 15px;
  line-height: 1.9;
  opacity: 0.84;
}
.address,
.sample {
  padding: 17px 20px;
  background: #8194be12;
  border: 1px solid #9198ba30;
  border-radius: 12px;
  margin-top: 18px;
  font-size: 13px;
}
.address,
.sample div {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
.sample {
  background: #141b2c;
  color: #e4edff;
}
.sample button {
  color: #a7cfff;
}
pre {
  overflow: auto;
  padding: 18px 0 6px;
  line-height: 1.8;
}
section,
h2 {
  scroll-margin-top: 130px;
}
@media (max-width: 720px) {
  aside {
    display: none;
  }
  main {
    display: block;
    padding-top: 30px;
  }
}
</style>

<script setup lang="ts">
import { computed, ref, onBeforeUnmount, nextTick, watch, onMounted } from 'vue'
import BaseDialog from '@/components/common/BaseDialog.vue'
import Select from '@/components/common/Select.vue'
import Icon from '@/components/icons/Icon.vue'
import { list } from '@/api/keys'
import type { ApiKey } from '@/types'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
import { readChat } from './chatStream'
const { tr, logo, app } = usePortal()
const { copyToClipboard } = useClipboard()
const props = defineProps<{ initialModel: string }>()
defineEmits<{ close: [] }>()
const model = ref(props.initialModel)
const keys = ref<ApiKey[]>([]),
  keyId = ref<number | undefined>(),
  models = ref<string[]>([])
const activeKey = computed(() => keys.value.find((k) => k.id === keyId.value))
const draft = ref(''),
  error = ref(''),
  busy = ref(false),
  fetching = ref(true),
  loadingModels = ref(false)
const input = ref<HTMLTextAreaElement>(),
  feed = ref<HTMLElement>()
type Message = { role: 'user' | 'assistant'; content: string; model: string; partial?: boolean }
const messages = ref<Message[]>([])
let request: AbortController | undefined
const keyLoad = new AbortController()
const examples = computed(() => [
  tr('把一段文字整理成会议纪要', 'Turn notes into minutes'),
  tr('解释一段代码的工作原理', 'Explain a code snippet'),
  tr('帮我润色一封邮件', 'Polish an email'),
])
const canSend = computed(
  () => !busy.value && !!activeKey.value && !!model.value.trim() && !!draft.value.trim(),
)
onMounted(async () => {
  try {
    for (let page = 1; ; page++) {
      const result = await list(page, 100, { status: 'active' }, { signal: keyLoad.signal })
      keys.value.push(...result.items.filter((k) => k.status === 'active'))
      if (!result.items.length || !(page < result.pages)) break
    }
  } catch {
    error.value = tr('无法加载密钥，请刷新页面。', 'Could not load keys. Refresh the page.')
  } finally {
    fetching.value = false
  }
})
watch(activeKey, async (key, _, cleanup) => {
  models.value = []
  error.value = ''
  loadingModels.value = false
  if (!key) return
  const controller = new AbortController()
  cleanup(() => controller.abort())
  loadingModels.value = true
  try {
    const response = await fetch('/v1/models', {
      headers: { Authorization: 'Bearer ' + key.key },
      signal: controller.signal,
      redirect: 'error',
      credentials: 'omit',
    })
    if (!response.ok) throw new Error()
    const data = await response.json()
    if (!controller.signal.aborted)
      models.value = (data.data ?? []).map((m: { id: string }) => m.id).filter(Boolean)
  } catch {
    if (!controller.signal.aborted)
      error.value = tr(
        '未能读取模型清单，可手动输入模型 ID。',
        'Unable to list models. Enter a model ID manually.',
      )
  } finally {
    if (!controller.signal.aborted) loadingModels.value = false
  }
})
function resize() {
  if (input.value) {
    input.value.style.height = 'auto'
    input.value.style.height = Math.min(180, input.value.scrollHeight) + 'px'
  }
}
function suggest(text: string) {
  draft.value = text + '\n'
  input.value?.focus()
  void nextTick(resize)
}
function scroll() {
  void nextTick(() => {
    if (feed.value) feed.value.scrollTop = feed.value.scrollHeight
  })
}
function startOver() {
  if (busy.value) return
  messages.value = []
  draft.value = ''
  error.value = ''
  void nextTick(resize)
}
async function send() {
  const key = activeKey.value
  if (!key || !canSend.value) return
  const id = model.value.trim(),
    prompt = draft.value.trim()
  const history = messages.value.filter((m) => !m.partial).map(({ role, content }) => ({ role, content }))
  history.push({ role: 'user', content: prompt })
  messages.value.push(
    { role: 'user', content: prompt, model: id },
    { role: 'assistant', content: '', model: id },
  )
  const answer = messages.value[messages.value.length - 1]
  busy.value = true
  draft.value = ''
  error.value = ''
  void nextTick(resize)
  scroll()
  const controller = new AbortController()
  request = controller
  try {
    const response = await fetch('/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key.key, 'Content-Type': 'application/json' },
      redirect: 'error',
      credentials: 'omit',
      signal: controller.signal,
      body: JSON.stringify({ model: id, messages: history, stream: true }),
    })
    await readChat(response, (text) => {
      const stick =
        feed.value && feed.value.scrollHeight - feed.value.scrollTop - feed.value.clientHeight < 90
      answer.content += text
      if (stick) scroll()
    })
    if (!answer.content) throw new Error('empty')
  } catch (e) {
    if (!answer.content) {
      messages.value.splice(-2)
      draft.value = prompt
      void nextTick(resize)
    } else {
      answer.partial = true
      messages.value[messages.value.length - 2].partial = true
    }
    const code = e instanceof Error ? e.message : ''
    error.value = controller.signal.aborted
      ? tr('已停止生成', 'Generation stopped')
      : code === '429'
        ? tr('请求过于频繁，请稍后再试。', 'Rate limit reached. Try again later.')
        : tr(
            '本次对话未完成，请检查分组、额度和模型是否支持 Chat Completions。',
            'Check your group, balance and Chat Completions support.',
          )
  } finally {
    busy.value = false
    request = undefined
  }
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    void send()
  }
}
onBeforeUnmount(() => {
  request?.abort()
  keyLoad.abort()
})
</script>
<template>
  <BaseDialog show width="wide" :title="tr('模型体验', 'Model playground')" @close="$emit('close')"
    ><section class="studio">
      <header>
        <div class="selectors">
          <Select
            v-model="keyId"
            :disabled="busy || fetching || !!messages.length"
            :aria-label="tr('选择密钥', 'API key')"
            :placeholder="fetching ? tr('加载中…', 'Loading…') : tr('选择 API 密钥', 'Select API key')"
            :options="
              keys.map((k) => ({
                value: k.id,
                label: k.name + (k.group?.name ? ' / ' + k.group.name : ''),
              }))
            "
          /><Select
            v-model="model"
            searchable
            creatable
            :disabled="busy || !!messages.length"
            :loading="loadingModels"
            :aria-label="tr('模型 ID', 'Model ID')"
            :placeholder="tr('选择或输入模型 ID', 'Select or enter model ID')"
            :options="models.map((value) => ({ value, label: value }))"
          />
        </div>
        <small v-if="messages.length" class="ml-auto text-neutral-500">{{
          tr('新对话可切换密钥和模型', 'Start a new chat to switch keys or models')
        }}</small>
        <button v-if="messages.length" class="new" :disabled="busy" @click="startOver">
          ＋ {{ tr('新对话', 'New chat') }}
        </button>
      </header>
      <div ref="feed" class="feed">
        <div v-if="!messages.length" class="welcome">
          <img v-if="logo" :src="logo" alt="" />
          <h1>{{ model }}</h1>
          <p v-if="!fetching && !keys.length && !error">
            {{ tr('开始前，请先创建可用的 API 密钥。', 'Create an API key to get started.') }}
            <router-link to="/keys">{{ tr('创建密钥', 'Create key') }} ↗</router-link>
          </p>
          <p v-else>
            {{
              tr(
                '选择密钥和模型，使用对应分组的额度。',
                'Choose a key and model to use your group allowance.',
              )
            }}
          </p>
          <div class="suggestions">
            <button v-for="text in examples" :key="text" @click="suggest(text)">{{ text }} ↗</button>
          </div>
        </div>
        <div v-else class="transcript" role="log">
          <article v-for="(m, i) in messages" :key="i" :class="m.role">
            <div v-if="m.role === 'assistant'" class="byline">
              <img v-if="logo" :src="logo" alt="" />{{ app.siteName }} <small>{{ m.model }}</small>
            </div>
            <p>{{ m.content || '•••' }}</p>
            <button v-if="m.content" class="copy" @click="copyToClipboard(m.content)">
              {{ tr('复制', 'Copy') }}
            </button>
          </article>
        </div>
      </div>
      <div class="compose">
        <p class="error" v-if="error" role="alert">{{ error }}</p>
        <form @submit.prevent="send">
          <textarea
            ref="input"
            v-model="draft"
            rows="2"
            :aria-label="tr('消息', 'Message')"
            :placeholder="tr('输入消息，Shift + Enter 换行', 'Message · Shift + Enter for a new line')"
            @keydown="onKey"
            @input="resize"
          />
          <div class="actions">
            <span>{{ activeKey?.group?.name || tr('仅当前页面保留对话', 'This page only') }}</span
            ><button v-if="busy" type="button" :aria-label="tr('停止', 'Stop')" @click="request?.abort()">
              ■</button
            ><button v-else :disabled="!canSend" :aria-label="tr('发送', 'Send')">
              <Icon name="arrowRight" size="md" />
            </button>
          </div>
        </form>
        <small>{{
          tr(
            '发送会按所选分组计费，并附带本次对话的历史消息。',
            'Messages include conversation history and are billed to the selected group.',
          )
        }}</small>
      </div>
    </section></BaseDialog
  >
</template>
<style scoped>
.studio {
  display: flex;
  flex-direction: column;
  height: min(620px, 70dvh);
  min-height: 350px;
  --ink: #18181b;
  --edge: #8884;
  --frame: #8881;
  --sheet: white;
  --muted: #888;
  color: var(--ink);
  font-size: 14px;
}
header,
.selectors,
.actions,
.byline,
.suggestions {
  display: flex;
  align-items: center;
  gap: 10px;
}
header,
.actions {
  justify-content: space-between;
}
header {
  flex-wrap: wrap;
}
.new,
.suggestions button {
  border: 1px solid var(--edge);
  padding: 9px 13px;
  background: var(--sheet);
  border-radius: 10px;
  font-size: 13px;
  max-width: 240px;
}
.new {
  font-weight: 550;
}
.new:hover,
.suggestions button:hover {
  background: var(--frame);
}
.feed {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: auto;
  margin: 16px 0;
}
.welcome {
  margin: auto;
  text-align: center;
  padding: 28px 0;
}
.welcome img {
  width: 48px;
  margin: 0 auto 21px;
}
.welcome h1 {
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 600;
  letter-spacing: -0.04em;
}
.welcome p {
  margin: 12px 0 28px;
  opacity: 0.72;
}
.welcome a {
  text-decoration: underline;
}
.suggestions {
  justify-content: center;
  flex-wrap: wrap;
}
.suggestions button {
  font-size: 13px;
}
.transcript,
.compose {
  width: min(100%, 800px);
  margin: 0 auto;
}
.transcript {
  padding: 20px 8px;
}
article {
  margin-bottom: 28px;
}
.byline {
  font-weight: 600;
  margin-bottom: 12px;
}
.byline img {
  width: 26px;
}
.byline small,
.copy,
.compose small,
.actions span {
  opacity: 0.57;
  font-size: 12px;
  font-weight: 400;
}
article p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.85;
  font-size: 15px;
}
.user {
  text-align: right;
}
.user p {
  background: var(--frame);
  border-radius: 18px;
  padding: 10px 17px;
  max-width: 85%;
  margin-left: auto;
  width: fit-content;
  text-align: left;
}
.copy {
  margin-top: 7px;
}
.compose small {
  display: block;
  text-align: center;
  margin: 10px auto 0;
}
.compose form {
  border: 1px solid var(--edge);
  background: var(--sheet);
  border-radius: 20px;
  padding: 17px 18px 12px;
  box-shadow: 0 6px 25px #00000008;
}
.compose form:focus-within {
  border-color: var(--muted);
}
textarea {
  width: 100%;
  border: 0;
  background: transparent;
  resize: none;
  padding: 0;
  outline: none;
  box-shadow: none;
  font-size: 15px;
  line-height: 1.6;
}
.actions button {
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--ink);
  color: var(--sheet);
  width: 36px;
  height: 36px;
}
.actions svg {
  transform: rotate(-90deg);
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
.error {
  font-size: 13px;
  margin-bottom: 12px;
  color: #c34444;
}
@media (max-width: 700px) {
  .studio {
    height: 68dvh;
  }
  .selectors {
    width: 100%;
  }
  .selectors > * {
    width: 50%;
    min-width: 0;
    max-width: none;
  }
  .new {
    margin-left: auto;
    padding: 5px 10px;
  }
  .welcome {
    padding: 8px 0;
  }
  .suggestions {
    gap: 5px;
  }
  .suggestions button {
    padding: 6px 9px;
  }
  .compose small {
    font-size: 11px;
  }
}
.dark .studio {
  --ink: white;
  --sheet: #191b21;
}
.selectors {
  flex: 1;
  min-width: 0;
}
.selectors > * {
  min-width: 0;
  flex: 1;
}
.welcome h1 {
  font-size: 22px;
  overflow-wrap: anywhere;
}
.welcome img {
  width: 38px;
  height: 38px;
}
.studio .new {
  border-radius: 8px;
  font-size: 12px;
}
</style>

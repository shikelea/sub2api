<script setup lang="ts">
import { ref } from 'vue'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
const { base, docs, tr, auth, settings } = usePortal()
const { copyToClipboard } = useClipboard()
const open = ref(false)
defineEmits<{ create: [] }>()
</script>
<template>
  <section class="mb-4 rounded-xl bg-gray-50 px-5 py-4 dark:bg-dark-800">
    <div class="flex flex-wrap items-center gap-4 text-sm">
      <button class="mr-auto font-semibold" :aria-expanded="open" @click="open = !open">
        {{ tr('接入指南', 'Quick start') }} {{ open ? '−' : '+' }}
      </button>
      <router-link v-if="!auth.isSimpleMode && settings?.subscription_enabled !== false" to="/subscriptions"
        >{{ tr('我的订阅', 'Subscriptions') }} ↗</router-link
      >
      <a :href="docs" target="_blank" rel="noopener noreferrer">{{ tr('开发文档', 'Docs') }} ↗</a>
    </div>
    <ol v-if="open" class="mt-4 grid gap-4 text-sm md:grid-cols-3">
      <li>
        <button class="font-medium hover:underline" @click="$emit('create')">
          01 {{ tr('创建密钥', 'Create a key') }} →
        </button>
        <p>
          {{
            tr(
              '选择可用分组，将密钥保存到服务端环境变量。',
              'Select a group and store the key in a server environment variable.',
            )
          }}
        </p>
      </li>
      <li>
        <button class="font-medium hover:underline" @click="copyToClipboard(base)">
          02 {{ tr('复制接口地址', 'Copy base URL') }} ⧉
        </button>
        <p class="break-all font-mono">{{ base }}</p>
      </li>
      <li>
        <router-link to="/usage" class="font-medium hover:underline" v-if="!auth.isSimpleMode"
          >03 {{ tr('查看调用记录', 'Check request logs') }} →</router-link
        ><span v-else>03 {{ tr('测试调用', 'Test a request') }}</span>
        <p>
          {{
            tr(
              '按文档发送一次请求，确认模型和返回结果。',
              'Send a request using the docs and check the model and response.',
            )
          }}
        </p>
      </li>
    </ol>
  </section>
</template>
<style scoped>
p {
  margin-top: 6px;
  opacity: 0.72;
  font-size: 13px;
}
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
const { base, tr, auth } = usePortal()
const { copyToClipboard } = useClipboard()
const open = ref(false)
defineEmits<{ create: [] }>()
</script>
<template>
  <section>
    <div class="flex items-center justify-between gap-3 text-sm">
      <button type="button" class="flex items-center gap-2 py-2 font-semibold" :aria-expanded="open" @click="open = !open">
        {{ tr('接入指南', 'Quick start') }}
        <span aria-hidden="true" class="text-lg font-normal leading-none">{{ open ? '−' : '+' }}</span>
      </button>
      <slot />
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

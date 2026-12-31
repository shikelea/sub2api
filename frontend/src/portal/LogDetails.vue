<script setup lang="ts">
import { computed } from 'vue'
import type { UsageLog } from '@/types'
import BaseDialog from '@/components/common/BaseDialog.vue'
import Icon from '@/components/icons/Icon.vue'
import { formatDateTime } from '@/utils/format'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
const props = defineProps<{ log: UsageLog }>()
defineEmits<{ close: [] }>()
const { tr } = usePortal()
const { copyToClipboard } = useClipboard()
const ms = (value: number | null) => (value == null ? '—' : value.toLocaleString() + ' ms')
const fields = computed(() => {
  const r = props.log
  return [
    [tr('请求时间', 'Time'), formatDateTime(r.created_at)],
    [tr('模型', 'Model'), r.model],
    ['API Key', r.api_key?.name],
    [tr('分组', 'Group'), r.group?.name],
    [tr('接口', 'Endpoint'), r.inbound_endpoint],
    [tr('调用类型', 'Request type'), r.request_type || (r.stream ? 'Stream' : 'Sync')],
    [tr('输入 Token', 'Input tokens'), r.input_tokens],
    [tr('输出 Token', 'Output tokens'), r.output_tokens],
    [tr('缓存读取', 'Cache read'), r.cache_read_tokens],
    [tr('缓存创建', 'Cache write'), r.cache_creation_tokens],
    [tr('首 Token 耗时', 'Time to first token'), ms(r.first_token_ms)],
    [tr('总耗时', 'Duration'), ms(r.duration_ms)],
    [tr('计费倍率', 'Multiplier'), r.rate_multiplier == null ? null : r.rate_multiplier + '×'],
    [tr('实际费用', 'Actual cost'), r.actual_cost == null ? null : '$' + r.actual_cost.toFixed(6)],
  ]
})
</script>
<template>
  <BaseDialog show :title="$t('usage.logDetails')" @close="$emit('close')"
    ><div class="rounded-lg bg-gray-50 p-4 text-xs dark:bg-dark-700">
      Request ID<button
        v-if="log.request_id"
        class="mt-2 flex w-full items-center justify-between gap-4 break-all text-left font-mono"
        @click="copyToClipboard(log.request_id)"
      >
        {{ log.request_id }}<Icon name="copy" size="sm" /></button
      ><span v-else> —</span>
    </div>
    <dl class="grid grid-cols-2 gap-x-5">
      <div
        v-for="[label, value] in fields"
        :key="String(label)"
        class="border-b border-gray-100 py-3 dark:border-dark-700"
      >
        <dt class="text-xs text-gray-500">{{ label }}</dt>
        <dd class="mt-1 break-all text-sm font-medium tabular-nums">{{ value ?? '—' }}</dd>
      </div>
    </dl></BaseDialog
  >
</template>

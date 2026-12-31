<template>
  <div class="space-y-6">
    <!-- Date Range Filter -->
    <div class="card p-4">
      <div class="flex flex-wrap items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300"
            >{{ t('dashboard.timeRange') }}:</span
          >
          <DateRangePicker
            :start-date="startDate"
            :end-date="endDate"
            @update:startDate="$emit('update:startDate', $event)"
            @update:endDate="$emit('update:endDate', $event)"
          />
        </div>
        <select
          v-if="keys.length"
          class="max-w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-dark-700 dark:bg-dark-800"
          aria-label="API Key"
          :value="keyId ?? ''"
          @change="$emit('update:keyId', Number(($event.target as HTMLSelectElement).value) || undefined)"
        >
          <option value="">{{ tr('全部密钥', 'All API keys') }}</option>
          <option v-for="key in keys" :key="key.id" :value="key.id">{{ key.name || '#' + key.id }}</option>
        </select>
        <button @click="$emit('refresh')" :disabled="loading" class="btn btn-secondary">
          {{ t('common.refresh') }}
        </button>
        <div class="ml-auto flex items-center gap-2">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300"
            >{{ t('dashboard.granularity') }}:</span
          >
          <div class="w-28">
            <Select
              :model-value="granularity"
              :options="[
                { value: 'day', label: t('dashboard.day') },
                { value: 'hour', label: t('dashboard.hour') },
              ]"
              @update:model-value="$emit('update:granularity', $event)"
            />
          </div>
        </div>
      </div>
    </div>

    <TokenUsageTrend allow-requests :trend-data="trend" :loading="loading" />
    <ModelUsageTable
      v-if="!loading"
      :models="models"
      :start-date="startDate"
      :end-date="endDate"
      :key-id="keyId"
      :granularity="granularity"
    />
  </div>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import DateRangePicker from '@/components/common/DateRangePicker.vue'
import Select from '@/components/common/Select.vue'
import TokenUsageTrend from '@/components/charts/TokenUsageTrend.vue'
import ModelUsageTable from '@/portal/ModelUsageTable.vue'
import { usePortal } from '@/portal/portal'
import type { TrendDataPoint, ModelStat } from '@/types'
defineProps<{
  loading: boolean
  startDate: string
  endDate: string
  granularity: 'day' | 'hour'
  trend: TrendDataPoint[]
  models: ModelStat[]
  keyId?: number
  keys: { id: number; name: string }[]
}>()
defineEmits(['update:startDate', 'update:endDate', 'update:granularity', 'update:keyId', 'refresh'])
const { t } = useI18n()
const { tr } = usePortal()
</script>

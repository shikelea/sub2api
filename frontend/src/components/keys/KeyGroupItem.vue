<template>
  <span class="key-group-item" :class="{ compact }">
    <span
      v-if="!compact"
      class="group-radio"
      :class="{ chosen: selected }"
      aria-hidden="true"
    />
    <span class="group-info">
      <strong :title="group.name">{{ group.name }}</strong>
      <small v-if="!compact">
        {{ group.platform
        }}<template v-if="group.subscription_type === 'subscription'">
          · {{ t('groups.subscription') }}</template
        >
      </small>
      <small v-if="!compact && group.description">{{
        group.description
      }}</small>
      <small v-if="peak">{{ peak }}</small>
    </span>
    <span v-if="rate != null" class="group-price">
      <del
        v-if="
          !compact && userRate != null && userRate !== group.rate_multiplier
        "
        >{{ group.rate_multiplier }}×</del
      >
      <b>{{ rate }}×</b>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import type { Group } from '@/types'
import { formatPeakRateWindow, serverTimezoneLabel } from '@/utils/peak-rate'

const props = defineProps<{
  group: Group
  userRate?: number
  selected?: boolean
  compact?: boolean
}>()
const { t } = useI18n()
const app = useAppStore()
const rate = computed(() => props.userRate ?? props.group.rate_multiplier)
const peak = computed(() =>
  formatPeakRateWindow(
    props.group,
    serverTimezoneLabel(app.cachedPublicSettings?.server_utc_offset),
  ),
)
</script>

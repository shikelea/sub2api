<template>
  <div class="min-h-screen bg-gray-50 dark:bg-dark-950">
    <PortalNav />
    <main class="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-12 lg:py-8">
      <MarketTabs />
      <ChannelStatusV1View v-if="isV1" />
      <ChannelStatusV2View v-else />
    </main>
    <PortalFooter />
  </div>
</template>

<script setup lang="ts">
import MarketTabs from '@/portal/MarketTabs.vue'
import PortalNav from '@/portal/PortalNav.vue'
import PortalFooter from '@/portal/PortalFooter.vue'
import { computed } from 'vue'
import { isChannelMonitorV1Mode } from '@/utils/featureFlags'
import ChannelStatusV1View from './ChannelStatusV1View.vue'
import ChannelStatusV2View from './ChannelStatusV2View.vue'

const isV1 = computed(() => isChannelMonitorV1Mode())
</script>

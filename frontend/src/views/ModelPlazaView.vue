<template>
  <!-- 后台内嵌形态:?embedded=1 且已登录,套完整后台布局 -->
  <AppLayout v-if="isEmbedded">
    <ModelPlazaContent :response="data" :loading="loading" :error="loadFailed" embedded />
  </AppLayout>

  <!-- 独立形态:自带导航条(logo/站名 + 登录/回后台) -->
  <div v-else class="min-h-screen bg-gray-50 dark:bg-dark-950">
    <PortalNav />
    <main class="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-12 lg:py-8">
      <MarketTabs v-if="route.path === '/market'" />
      <p v-if="closed" role="status" class="py-28 text-center text-sm text-gray-500">
        {{ t('modelPlaza.closed') }}
      </p>
      <ModelPlazaContent v-else :response="data" :loading="loading" :error="loadFailed" />
    </main>
    <PortalFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import MarketTabs from '@/portal/MarketTabs.vue'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
import PortalFooter from '@/portal/PortalFooter.vue'
import PortalNav from '@/portal/PortalNav.vue'
import ModelPlazaContent from '@/components/modelPlaza/ModelPlazaContent.vue'
import { getModelPlaza, type ModelPlazaResponse } from '@/api/modelPlaza'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const appStore = useAppStore()
const authStore = useAuthStore()

// embedded=1 但未登录(如转发的链接)自动降级为独立形态。
const closed = computed(
  () => route.path === '/market' && appStore.cachedPublicSettings?.model_plaza_enabled === false,
)
const isEmbedded = computed(
  () => !closed.value && route.query.embedded === '1' && authStore.isAuthenticated,
)

const data = ref<ModelPlazaResponse | null>(null)
const loading = ref(true)
const loadFailed = ref(false)

onMounted(async () => {
  // 独立形态导航条需要站点名/Logo;有 __APP_CONFIG__ 注入时同步命中缓存。
  try {
    await appStore.fetchPublicSettings()
    if (closed.value) return
    data.value = await getModelPlaza()
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
})
</script>

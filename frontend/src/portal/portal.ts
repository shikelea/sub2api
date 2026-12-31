import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore, useAuthStore } from '@/stores'
import { sanitizeUrl } from '@/utils/url'

export function usePortal() {
  const { locale } = useI18n()
  const app = useAppStore()
  const auth = useAuthStore()
  const settings = computed(() => app.cachedPublicSettings)
  const tr = (zh: string, en: string) => (locale.value.startsWith('zh') ? zh : en)
  const logo = computed(
    () => sanitizeUrl(app.siteLogo || '', { allowRelative: true, allowDataUrl: true }) || '/logo.svg',
  )
  const market = computed(
    () =>
      settings.value?.model_plaza_enabled &&
      (auth.isAuthenticated || !settings.value.model_plaza_require_auth),
  )
  const consolePath = computed(() =>
    auth.isAdmin && (auth.isSimpleMode || app.backendModeEnabled) ? '/admin/dashboard' : '/dashboard',
  )
  const endpoint = computed(() => {
    try {
      const url = new URL(settings.value?.api_base_url || location.origin, location.origin)
      if (!['http:', 'https:'].includes(url.protocol)) return location.origin
      return url.origin + url.pathname.replace(/'/g, '%27').replace(/\/+$/, '')
    } catch {
      return location.origin
    }
  })
  const base = computed(() => (endpoint.value.endsWith('/v1') ? endpoint.value : endpoint.value + '/v1'))
  const docs = computed(() => sanitizeUrl(app.docUrl || '') || '/docs/intro')
  const subtitle = computed(() => {
    const value = settings.value?.site_subtitle?.trim()
    return value && value !== 'Subscription to API Conversion Platform'
      ? value
      : tr('模型服务与开发者平台', 'AI models and developer services')
  })
  return { subtitle, tr, app, auth, logo, settings, market, consolePath, base, docs }
}

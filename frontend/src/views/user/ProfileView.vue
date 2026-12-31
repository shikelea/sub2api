<template>
  <AppLayout>
    <div data-testid="profile-shell" class="account-page">
      <nav :aria-label="t('nav.profile')">
        <button v-for="tab in tabs" :key="tab" :aria-pressed="section === tab" @click="section = tab">
          {{ t('nav.' + tab) }}
        </button>
      </nav>
      <section v-show="section === 'accountInfo'">
        <ProfileInfoCard
          :user="user"
          :linuxdo-enabled="linuxdoOAuthEnabled"
          :dingtalk-enabled="dingtalkOAuthEnabled"
          :oidc-enabled="oidcOAuthEnabled"
          :oidc-provider-name="oidcOAuthProviderName"
          :wechat-enabled="wechatOAuthEnabled"
          :wechat-open-enabled="wechatOAuthOpenEnabled"
          :wechat-mp-enabled="wechatOAuthMPEnabled"
        />
      </section>
      <section v-show="section === 'accountSecurity'" class="security space-y-5">
        <ProfilePasswordForm />
        <ProfileTotpCard />
        <ProfilePasskeyCard :enabled="passkeyEnabled" />
      </section>
      <section v-show="section === 'accountSupport'" class="space-y-5">
        <div v-if="contactInfo" class="card border-primary-200 bg-primary-50 p-6 dark:bg-primary-900/20">
          <div class="flex items-center gap-4">
            <div class="rounded-xl bg-primary-100 p-3 text-primary-600">
              <Icon name="chat" size="lg" />
            </div>
            <div>
              <h3 class="font-semibold text-primary-800 dark:text-primary-200">
                {{ t('common.contactSupport') }}
              </h3>
              <p class="text-sm font-medium">{{ contactInfo }}</p>
            </div>
          </div>
        </div>

        <ProfileBalanceNotifyCard
          v-if="user && balanceLowNotifyEnabled"
          :enabled="user.balance_notify_enabled ?? true"
          :threshold="user.balance_notify_threshold"
          :extra-emails="user.balance_notify_extra_emails ?? []"
          :system-default-threshold="systemDefaultThreshold"
          :user-email="user.email"
        />
      </section>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@/components/icons'
import AppLayout from '@/components/layout/AppLayout.vue'
import ProfileBalanceNotifyCard from '@/components/user/profile/ProfileBalanceNotifyCard.vue'
import ProfileInfoCard from '@/components/user/profile/ProfileInfoCard.vue'
import ProfilePasswordForm from '@/components/user/profile/ProfilePasswordForm.vue'
import ProfileTotpCard from '@/components/user/profile/ProfileTotpCard.vue'
import ProfilePasskeyCard from '@/components/user/profile/ProfilePasskeyCard.vue'
import { isWeChatWebOAuthEnabled } from '@/api/auth'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()
const user = computed(() => authStore.user)

const section = ref('accountInfo')
const tabs = computed(() => [
  'accountInfo',
  'accountSecurity',
  ...(contactInfo.value || balanceLowNotifyEnabled.value ? ['accountSupport'] : []),
])
const contactInfo = ref('')
const balanceLowNotifyEnabled = ref(false)
const systemDefaultThreshold = ref(0)
const linuxdoOAuthEnabled = ref(false)
const dingtalkOAuthEnabled = ref(false)
const wechatOAuthEnabled = ref(false)
const wechatOAuthOpenEnabled = ref<boolean | undefined>(undefined)
const wechatOAuthMPEnabled = ref<boolean | undefined>(undefined)
const oidcOAuthEnabled = ref(false)
const oidcOAuthProviderName = ref('OIDC')
const passkeyEnabled = ref(false)

onMounted(async () => {
  const profileRefresh = authStore.refreshUser().catch((error) => {
    console.error('Failed to refresh profile:', error)
  })

  const settingsLoad = appStore
    .fetchPublicSettings()
    .then((settings) => {
      if (!settings) {
        return
      }
      contactInfo.value = settings.contact_info || ''
      balanceLowNotifyEnabled.value = settings.balance_low_notify_enabled ?? false
      systemDefaultThreshold.value = settings.balance_low_notify_threshold ?? 0
      linuxdoOAuthEnabled.value = settings.linuxdo_oauth_enabled ?? false
      dingtalkOAuthEnabled.value = settings.dingtalk_oauth_enabled ?? false
      wechatOAuthEnabled.value = isWeChatWebOAuthEnabled(settings)
      wechatOAuthOpenEnabled.value =
        typeof settings.wechat_oauth_open_enabled === 'boolean'
          ? settings.wechat_oauth_open_enabled
          : undefined
      wechatOAuthMPEnabled.value =
        typeof settings.wechat_oauth_mp_enabled === 'boolean' ? settings.wechat_oauth_mp_enabled : undefined
      oidcOAuthEnabled.value = settings.oidc_oauth_enabled ?? false
      oidcOAuthProviderName.value = settings.oidc_oauth_provider_name || 'OIDC'
      passkeyEnabled.value = settings.passkey_enabled === true
    })
    .catch((error) => {
      console.error('Failed to load settings:', error)
    })

  await Promise.all([profileRefresh, settingsLoad])
})
</script>
<style scoped>
.account-page {
  max-width: 1020px;
  margin: 0 auto;
  padding: 8px 12px 48px;
}
.account-page nav {
  display: flex;
  gap: 30px;
  border-bottom: 1px solid var(--edge);
  margin-bottom: 24px;
  white-space: nowrap;
  overflow: auto;
}
.account-page nav button {
  padding: 12px 0 15px;
  border-bottom: 2px solid transparent;
  color: var(--muted);
  font-size: 14px;
}
.account-page nav button[aria-pressed='true'] {
  color: var(--ink);
  border-color: currentColor;
  font-weight: 600;
}
.account-page :deep(.card) {
  border: 1px solid var(--edge);
  border-radius: 14px;
  box-shadow: none;
}
.account-page :deep(.input) {
  border-radius: 9px;
  box-shadow: none;
}
.account-page :deep(.input:focus) {
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--frame);
}
.account-page :deep(.rounded-3xl),
.account-page :deep(.rounded-2xl) {
  border-radius: 11px;
}
.account-page :deep([data-testid='profile-auth-bindings-panel'] .rounded-2xl.text-sm.font-semibold) {
  color: var(--ink);
  background: var(--frame);
}
.account-page :deep(.badge-primary),
.account-page :deep(.badge-success) {
  color: var(--ink);
  background: var(--frame);
  border: 1px solid var(--edge);
}
.account-page :deep(.btn) {
  border-radius: 9px;
  box-shadow: none;
}
.account-page :deep(h3) {
  font-size: 16px;
}
.account-page :deep(.text-primary-600),
.account-page :deep(.text-primary-800) {
  color: var(--ink);
}
.account-page :deep(.bg-primary-100) {
  background: var(--frame);
}
.security :deep(form) {
  max-width: 540px;
}
.account-page :deep([data-testid='profile-overview-hero']) {
  border: none;
  border-radius: 0;
  border-bottom: 1px solid var(--edge);
}
.account-page :deep([data-testid^='profile-overview-metric']) {
  box-shadow: none;
  border-radius: 0;
  background: none;
  padding: 0 16px;
  border-left: 1px solid var(--edge);
}
.account-page :deep([data-testid^='profile-overview-metric'] p) {
  letter-spacing: 0;
  text-transform: none;
}
.account-page :deep([data-testid='profile-basics-panel'] .grid > div) {
  border: 0;
  background: var(--frame);
  padding: 22px;
}
.account-page :deep([data-testid='profile-overview-hero'] > div) {
  padding: 8px 0 26px;
}
@media (max-width: 660px) {
  .account-page {
    padding: 0;
  }
  .account-page nav {
    gap: 18px;
  }
  .account-page nav button {
    font-size: 13px;
  }
  .account-page :deep(.card) {
    padding: 16px;
  }
  .account-page :deep([data-testid='profile-overview-hero']) {
    padding: 0;
  }
  .account-page :deep([data-testid^='profile-overview-metric']) {
    padding: 0 5px;
  }
  .account-page :deep([data-testid^='profile-overview-metric'] p:last-child) {
    font-size: 14px;
  }
}
</style>

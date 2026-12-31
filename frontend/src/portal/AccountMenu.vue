<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useOnboardingStore } from '@/stores'
import { useClipboard } from '@/composables/useClipboard'
import { resolveSiteBillingMode } from '@/utils/siteBillingMode'
import Icon from '@/components/icons/Icon.vue'
import { usePortal } from './portal'
const { auth, app, settings, tr } = usePortal()
const user = computed(() => auth.user)
const payment = computed(() => settings.value?.payment_enabled && !auth.isSimpleMode)
const plans = computed(() => resolveSiteBillingMode(settings.value) === 'subscription_only')
const { copyToClipboard } = useClipboard()
const router = useRouter(),
  route = useRoute(),
  guide = useOnboardingStore()
const open = ref(false),
  box = ref<HTMLElement>(),
  trigger = ref<HTMLButtonElement>()
function outside(e: Event) {
  if (!box.value?.contains(e.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('pointerdown', outside))
onUnmounted(() => document.removeEventListener('pointerdown', outside))
watch(
  () => route.fullPath,
  () => (open.value = false),
)
function dismiss() {
  open.value = false
  trigger.value?.focus()
}
function replay() {
  open.value = false
  guide.replay()
}
async function logout() {
  open.value = false
  try {
    await auth.logout()
  } finally {
    await router.replace('/login')
  }
}
</script>
<template>
  <div
    v-if="user"
    ref="box"
    class="relative"
    @keydown.esc="dismiss"
    @focusout="$event.relatedTarget && !box?.contains($event.relatedTarget as Node) && (open = false)"
  >
    <button
      ref="trigger"
      class="portrait"
      :aria-label="tr('账户菜单', 'Account menu')"
      :aria-expanded="open"
      @click="open = !open"
    >
      <img v-if="user.avatar_url" :src="user.avatar_url" alt="" /><template v-else>{{
        (user.username || user.email || '?')[0].toUpperCase()
      }}</template>
    </button>
    <section v-if="open" class="panel bg-white text-gray-900 dark:bg-dark-800 dark:text-white">
      <div class="portrait big">
        <img v-if="user.avatar_url" :src="user.avatar_url" alt="" /><template v-else>{{
          (user.username || user.email || '?')[0].toUpperCase()
        }}</template>
      </div>
      <button class="identity" @click="copyToClipboard(user.email)">
        <b class="truncate">{{ user.email }}</b
        ><Icon name="copy" size="sm" />
      </button>
      <button class="identity opacity-60" @click="copyToClipboard(String(user.id))">
        ID {{ user.id }} <Icon name="copy" size="xs" />
      </button>
      <div class="funds">
        <div>
          {{ tr('可用余额', 'Available balance')
          }}<strong>${{ Number(user.balance || 0).toFixed(2) }}</strong
          ><small v-if="user.frozen_balance"
            >{{ $t('common.frozenBalance') }} ${{ Number(user.frozen_balance).toFixed(2) }}</small
          >
        </div>
        <router-link v-if="payment" to="/purchase" @click="open = false">{{
          plans ? tr('订阅', 'Subscribe') : tr('充值', 'Top up')
        }}</router-link>
      </div>
      <router-link v-if="payment" class="entry" to="/orders" @click="open = false"
        ><Icon name="creditCard" size="sm" />{{ $t('nav.myOrders') }}</router-link
      >
      <router-link class="entry" to="/profile" @click="open = false"
        ><Icon name="user" size="sm" />{{ tr('账户设置', 'Account settings') }}</router-link
      >
      <div v-if="app.contactInfo" class="entry break-all">
        {{ $t('common.contactSupport') }} · {{ app.contactInfo }}
      </div>
      <button
        v-if="auth.isAdmin && !auth.isSimpleMode && route.path.startsWith('/admin')"
        class="entry"
        @click="replay"
      >
        {{ $t('onboarding.restartTour') }}
      </button>
      <button class="entry justify-center border-t border-gray-200 dark:border-dark-600" @click="logout">
        {{ $t('nav.logout') }}
      </button>
    </section>
  </div>
</template>
<style scoped>
.portrait {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #191a1d;
  color: white;
  overflow: hidden;
  font-weight: 600;
  box-shadow: 0 0 0 1px #8884;
}
.portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.big {
  width: 60px;
  height: 60px;
  margin: 10px auto;
  font-size: 24px;
}
.panel {
  position: absolute;
  right: 0;
  top: calc(100% + 14px);
  width: min(292px, 92vw);
  max-height: calc(100dvh - 80px);
  overflow: auto;
  padding: 12px;
  border: 1px solid #8883;
  border-radius: 16px;
  box-shadow: 0 12px 44px #0002;
  font-size: 13px;
  font-weight: 400;
}
.identity,
.entry,
.funds {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 11px;
  border-radius: 8px;
}
.entry:hover,
.funds {
  background: #8881;
}
.identity {
  justify-content: center;
  padding: 3px;
}
.funds {
  margin: 14px 0 6px;
  justify-content: space-between;
  font-size: 12px;
  padding: 14px;
}
.funds strong {
  display: block;
  font-size: 20px;
}
.funds a {
  padding: 6px 14px;
  background: #18181b;
  color: white;
  border-radius: 6px;
}
.dark .funds a {
  background: white;
  color: black;
}
</style>

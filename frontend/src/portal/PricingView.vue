<script setup lang="ts">
import { computed } from 'vue'
import BillingHelp from './BillingHelp.vue'
import ModelMatrix from './ModelMatrix.vue'
import PlanPreview from './PlanPreview.vue'
import PortalFooter from './PortalFooter.vue'
import PortalNav from './PortalNav.vue'
import GlassArt from './GlassArt.vue'
import { usePortal } from './portal'
const { tr, auth, settings, market } = usePortal()
const payment = computed(() => settings.value?.payment_enabled === true)
const subscription = computed(() => settings.value?.subscription_enabled !== false && !auth.isSimpleMode)
const choices = computed(() => [
  ...(payment.value && !settings.value?.payment_balance_disabled
    ? [
        {
          name: tr('余额充值', 'Top up'),
          info: tr('查看支付方式、可选金额和到账余额。', 'Check payment methods and the credited balance.'),
          path: '/purchase',
          cta: tr('查看充值选项', 'View checkout'),
        },
      ]
    : []),
  ...(subscription.value
    ? [
        {
          name: tr('订阅套餐', 'Subscriptions'),
          info: tr('查看订阅分组、有效期与用量限额。', 'Review plan groups, validity and usage limits.'),
          path: payment.value ? '/purchase?tab=subscription' : '/subscriptions',
          cta: payment.value ? tr('查看可选套餐', 'View plans') : tr('我的订阅', 'My subscriptions'),
        },
      ]
    : []),
  ...(!auth.isSimpleMode
    ? [
        {
          name: tr('兑换码', 'Redeem code'),
          info: tr(
            '使用已有兑换码，查看兑换结果与历史记录。',
            'Apply a code and review your redemption history.',
          ),
          path: '/redeem',
          cta: tr('使用兑换码', 'Redeem'),
        },
      ]
    : []),
  {
    name: tr('用量与费用', 'Usage and cost'),
    info: tr('按日期和密钥查询调用记录及实际费用。', 'Filter request costs by date and API key.'),
    path: '/usage',
    cta: tr('查看明细', 'View usage'),
  },
])
</script>
<template>
  <div class="pricing">
    <PortalNav />
    <main>
      <div class="star">✦</div>
      <small>BILLING</small>
      <h1>{{ tr('充值与订阅', 'Billing and plans') }}</h1>
      <p>
        {{
          !payment
            ? tr('本站暂未开放在线支付。', 'Online payments are currently unavailable.')
            : auth.isAuthenticated
              ? tr('按账户可用的方式管理费用。', 'Manage billing options for your account.')
              : tr('登录后查看账户可用的方案和实际价格。', 'Sign in for available options and prices.')
        }}
        <router-link v-if="market" to="/model-plaza">{{ tr('模型价格', 'Model pricing') }} ↗</router-link>
      </p>
      <PlanPreview v-if="payment && auth.isAuthenticated && subscription" />
      <div class="choices">
        <router-link v-for="choice in choices" :key="choice.path" :to="choice.path"
          ><GlassArt />
          <h2>{{ choice.name }}</h2>
          <p>{{ choice.info }}</p>
          <strong>{{ choice.cta }} →</strong></router-link
        >
      </div>
      <ModelMatrix v-if="market" /><BillingHelp />
    </main>
    <PortalFooter class="text-left" />
  </div>
</template>
<style scoped>
.pricing {
  min-height: 100vh;
  background: white;
  color: #11141e;
  text-align: center;
}
.dark .pricing {
  background: #101724;
  color: #fff;
}
.star {
  font-size: 37px;
  line-height: 1;
}
main {
  max-width: 1260px;
  margin: auto;
  padding: 68px 5%;
}
small {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #6d7792;
}
h1 {
  font-size: clamp(30px, 4vw, 42px);
  margin: 20px 0 12px;
  font-weight: 500;
}
p {
  color: #69758b;
  font-size: 14px;
  line-height: 1.8;
}
.dark p {
  color: #a6b2c9;
}
p a {
  color: #476cff;
}
.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 244px), 1fr));
  gap: 18px;
  margin: 48px auto;
}
.choices a {
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: 36px 22px 24px;
  border: 1px solid #8894b127;
  border-radius: 20px;
  background: radial-gradient(ellipse at 50% 0%, #cfdcff44, transparent 52%), #90a0c610;
  transition: transform 0.25s;
}
.choices a:hover {
  transform: translateY(-4px);
}
svg {
  width: 94px;
}
.choices a:nth-child(2) svg {
  filter: hue-rotate(30deg);
  transform: scaleX(-1);
}
.choices a:nth-child(3) svg {
  filter: hue-rotate(-32deg);
}
.choices a:nth-child(4) svg {
  filter: hue-rotate(50deg);
}
h2 {
  font-size: 21px;
  font-weight: 600;
  margin: 20px 0 12px;
}
strong {
  font-weight: 500;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid #929bb54a;
  width: 100%;
  font-size: 14px;
}
.choices p {
  flex: 1;
  margin-bottom: 32px;
}
.choices a:hover strong {
  background: #161720;
  color: white;
}
</style>

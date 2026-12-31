<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { paymentAPI } from '@/api/payment'
import type { SubscriptionPlan } from '@/types/payment'
import { usePortal } from './portal'
import { currencySymbol } from '@/components/payment/currency'
import { planValiditySuffix } from '@/components/payment/validity'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
const { tr } = usePortal()
const plans = ref<SubscriptionPlan[]>([])
onMounted(async () => {
  try {
    plans.value = (await paymentAPI.getCheckoutInfo()).data.plans || []
  } catch {
    plans.value = []
  }
})
</script>
<template>
  <section v-if="plans.length" class="previews">
    <h2>{{ tr('可选套餐', 'Available plans') }}</h2>
    <p class="mb-6 text-center text-sm opacity-70">
      {{
        tr('结算币种和实付金额以支付确认页为准。', 'Check the settlement currency and total at checkout.')
      }}
    </p>
    <div>
      <article v-for="plan in plans" :key="plan.id">
        <i></i>
        <h3>{{ plan.name }}</h3>
        <strong>{{ currencySymbol(plan.currency || 'USD') }}{{ plan.price }}</strong> {{ plan.currency }} /
        {{ planValiditySuffix(plan, t) }}
        <p>{{ plan.description }}</p>
        <router-link :to="{ path: '/purchase', query: { tab: 'subscription', plan: plan.id } }"
          >{{ tr('查看方案', 'View plan') }} →</router-link
        >
        <ul>
          <li v-for="feature in plan.features" :key="feature">✓ {{ feature }}</li>
        </ul>
      </article>
    </div>
  </section>
</template>
<style scoped>
.previews {
  max-width: 1200px;
  margin: 64px auto;
}
.previews h2 {
  text-align: center;
  font-size: 27px;
  margin-bottom: 32px;
}
.previews div {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 245px), 1fr));
  gap: 16px;
}
.previews article {
  padding: 32px 22px;
  border-radius: 18px;
  border: 1px solid #8f9bb429;
  background: #909abb0d;
  text-align: center;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.previews i {
  display: block;
  margin: 0 auto 22px;
  width: 50px;
  height: 50px;
  background: radial-gradient(circle at 33% 25%, white, #7896ff 48%, #4351c7 66%, white);
  border-radius: 50%;
  box-shadow: 0 10px 18px #6f89ff47;
}
.previews h3 {
  font-size: 18px;
  font-weight: 600;
}
.previews strong {
  font-size: 32px;
  font-weight: 700;
  line-height: 2;
}
.previews p {
  opacity: 0.68;
}
.previews a {
  display: block;
  margin: 24px 0;
  padding: 12px;
  border: 1px solid #8090a445;
  border-radius: 10px;
}
.previews a:hover {
  background: #304dff;
  color: white;
}
.previews ul {
  text-align: left;
  line-height: 2;
}
</style>

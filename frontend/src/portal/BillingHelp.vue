<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePortal } from './portal'
const { tr } = usePortal()
const active = ref(0)
const sections = computed(() => [
  {
    title: tr('账户与订阅', 'Account'),
    items: [
      [
        tr('在哪里查看订阅有效期？', 'Where can I check expiry?'),
        tr(
          '在控制台打开「我的订阅」，按分组查看当前状态与到期时间。',
          'Open My subscriptions to view group status and expiry.',
        ),
      ],
      [
        tr('为什么没有显示购买按钮？', 'Why is checkout unavailable?'),
        tr(
          '可购买的方案由站点配置和账户权限决定。在线支付关闭时，请联系站点管理员。',
          'Available plans depend on site settings and access. Contact the site administrator if payments are disabled.',
        ),
      ],
    ],
  },
  {
    title: tr('计费与用量', 'Costs'),
    items: [
      [
        tr('怎样核对一次请求的费用？', 'How can I check a charge?'),
        tr(
          '在用量明细中选择日期与 API 密钥，查看对应请求的模型、Token 和实际费用。',
          'Filter usage by key and date to inspect the model, tokens and actual cost.',
        ),
      ],
      [
        tr('不同分组的价格相同吗？', 'Do groups share prices?'),
        tr(
          '分组可以有各自的倍率和计费规则，请按密钥所属分组核对。',
          'Check the rates for your key group. Pricing rules can differ.',
        ),
      ],
    ],
  },
  {
    title: tr('接入配置', 'Setup'),
    items: [
      [
        tr('如何查看密钥可用的模型？', 'Which models can I use?'),
        tr(
          '在开发者文档中复制模型列表请求示例，使用自己的密钥在本地终端运行。',
          'Copy the list models example from the docs and run it locally with your key.',
        ),
      ],
      [
        tr('更换项目需要新的密钥吗？', 'Should I create a separate key?'),
        tr(
          '建议为各项目单独创建密钥，方便核算费用和撤销访问权限。',
          'Separate keys simplify reporting and revocation.',
        ),
      ],
    ],
  },
])
</script>
<template>
  <section>
    <h2>{{ tr('常见问题', 'FAQ') }}</h2>
    <nav>
      <button v-for="(s, i) in sections" :key="i" :aria-pressed="active === i" @click="active = i">
        {{ s.title }}
      </button>
    </nav>
    <details v-for="([q, a], i) in sections[active].items" :key="q" :open="i === 0">
      <summary>{{ q }}</summary>
      <p>{{ a }}</p>
    </details>
  </section>
</template>
<style scoped>
section {
  margin: 68px auto 10px;
  text-align: left;
  max-width: 1040px;
}
h2 {
  text-align: center;
  font-size: 25px;
  margin-bottom: 28px;
}
nav {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  font-size: 14px;
}
button {
  opacity: 0.65;
  padding-bottom: 10px;
}
button[aria-pressed='true'] {
  opacity: 1;
  border-bottom: 2px solid;
}
details {
  border-bottom: 1px solid #8990aa30;
  padding: 22px 0;
  font-size: 14px;
}
summary {
  cursor: pointer;
  font-weight: 500;
  list-style: none;
}
summary:after {
  content: '+';
  float: right;
}
details[open] summary:after {
  content: '−';
}
p {
  opacity: 0.68;
  margin-top: 16px;
  line-height: 1.8;
}
</style>

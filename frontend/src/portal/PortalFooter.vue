<script setup lang="ts">
import { usePortal } from './portal'
const { app, settings, logo, tr, market, docs, consolePath } = usePortal()
</script>
<template>
  <footer class="foot">
    <div>
      <section>
        <router-link class="brand" to="/home"><img :src="logo" alt="" />{{ app.siteName }}</router-link>
        <p>{{ settings?.site_subtitle }}</p>
        <p>© {{ new Date().getFullYear() }} {{ app.siteName }}</p>
      </section>
      <section>
        <b>{{ tr('快速入口', 'Explore') }}</b
        ><router-link v-if="market" to="/model-plaza">{{ tr('模型市场', 'Models') }}</router-link
        ><router-link to="/pricing">{{ tr('充值与订阅', 'Billing') }}</router-link
        ><a :href="docs">{{ tr('开发者文档', 'Docs') }}</a>
      </section>
      <section>
        <b>{{ tr('账户服务', 'Account') }}</b
        ><router-link :to="consolePath">{{ tr('控制台', 'Console') }}</router-link
        ><router-link to="/keys">API Key</router-link
        ><router-link to="/key-usage">{{ tr('用量查询', 'Usage') }}</router-link>
      </section>
      <section
        v-if="
          settings?.contact_info ||
          (settings?.login_agreement_enabled && settings.login_agreement_documents?.length)
        "
      >
        <b>{{ tr('服务与支持', 'Support') }}</b>
        <p>{{ settings.contact_info }}</p>
        <template v-if="settings.login_agreement_enabled"
          ><router-link
            v-for="doc in settings.login_agreement_documents"
            :key="doc.id"
            :to="'/legal/' + encodeURIComponent(doc.id)"
            >{{ doc.title }}</router-link
          ></template
        >
      </section>
    </div>
  </footer>
</template>
<style scoped>
.foot {
  border-top: 1px solid #8391a323;
  padding: 60px 6%;
  background: #838ea908;
}
.foot > div {
  display: flex;
  gap: 7vw;
  flex-wrap: wrap;
  max-width: 1260px;
  margin: auto;
}
.foot section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-size: 13px;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.foot section:first-child {
  flex: 1 1 310px;
}
.foot a:not(.brand),
.foot p {
  opacity: 0.65;
}
.foot a:hover {
  color: #3d58ff;
  opacity: 1;
}
.brand {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 21px;
  font-weight: 700;
}
.brand img {
  width: 36px;
  height: 36px;
  border-radius: 10px;
}
</style>

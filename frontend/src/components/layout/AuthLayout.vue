<script setup lang="ts">
import { onMounted } from 'vue'
import GlassArt from '@/portal/GlassArt.vue'
import { usePortal } from '@/portal/portal'
const { app, logo, tr, settings } = usePortal()
onMounted(() => {
  void app.fetchPublicSettings()
})
</script>
<template>
  <main class="access">
    <router-link class="wordmark" :to="app.backendModeEnabled ? '/login' : '/home'"
      ><img :src="logo" alt="" />{{ app.siteName || 'Sub2API'
      }}<span>{{ tr('大模型服务平台', 'Model Platform') }}</span></router-link
    >
    <div class="access-body">
      <div class="visual">
        <GlassArt />
        <p>{{ settings?.site_subtitle }}</p>
      </div>
      <section>
        <slot />
        <div v-if="$slots.footer" class="mt-6 text-center text-sm"><slot name="footer" /></div>
      </section>
    </div>
    <small>© {{ new Date().getFullYear() }} {{ app.siteName }}</small>
  </main>
</template>
<style scoped>
.access {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 56px 18px;
  position: relative;
  isolation: isolate;
  background: linear-gradient(#c9e7ff, #f4f9f8 30%, #fcfdfd 72%, #edfeff);
}
.access:before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(white 1.4px, transparent 1.8px) 0 0/23px 23px;
  mask-image: linear-gradient(black, transparent 65%);
}
.wordmark {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 25px;
  font-weight: 700;
  margin-bottom: clamp(38px, 7vh, 90px);
}
.wordmark img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 10px;
}
.wordmark span {
  font-weight: 500;
  border-left: 1px solid #84899177;
  padding-left: 16px;
  font-size: 19px;
}
.access-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7%;
  width: min(1020px, 100%);
}
.visual {
  width: 43%;
  text-align: center;
  font-size: 13px;
  color: #728198;
}
.visual svg {
  width: 100%;
}
.access section {
  background: #fff;
  width: min(480px, 100%);
  min-width: 0;
  padding: 42px;
  border-radius: 22px;
  box-shadow: 0 16px 65px #233d6310;
}
.access small {
  margin-top: 48px;
  color: #818da0;
}
.access :deep(form > button.btn-primary) {
  background: #191a1d;
  color: #fff;
  box-shadow: none;
  min-height: 48px;
  border-radius: 12px;
}
.access :deep(form > button.btn-primary:hover) {
  background: #314fff;
}
.access :deep(input:not([type='checkbox'])) {
  min-height: 47px;
  border-radius: 11px;
}
.dark .access {
  background: linear-gradient(#133150, #0e1726);
}
.dark .access section {
  background: #192335;
}
.dark .access:before {
  opacity: 0.13;
}
.dark .access :deep(form > button.btn-primary) {
  background: #3855ff;
}
@media (max-width: 800px) {
  .visual {
    display: none;
  }
  .access-body {
    justify-content: center;
  }
  .access section {
    padding: 28px 22px;
  }
  .wordmark {
    font-size: 21px;
  }
  .wordmark span {
    font-size: 15px;
  }
}
</style>

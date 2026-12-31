<script setup lang="ts">
import { isChannelMonitorRouteEnabled } from '@/utils/featureFlags'
import { usePortal } from './portal'
const { auth, tr } = usePortal()
</script>
<template>
  <nav
    v-if="auth.isAuthenticated && isChannelMonitorRouteEnabled()"
    class="mb-6 flex gap-8 border-b border-gray-200 text-sm text-gray-500 dark:border-dark-700"
  >
    <router-link to="/market">{{ tr('模型目录', 'Model catalog') }}</router-link>
    <router-link to="/monitor">{{ tr('渠道状态', 'Channel status') }}</router-link>
  </nav>
</template>
<style scoped>
a {
  padding: 0 2px 13px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
a.router-link-active {
  font-weight: 600;
  color: #18181b;
  border-color: currentColor;
}
.dark a.router-link-active {
  color: white;
}
</style>

<script setup lang="ts">
import { ref } from 'vue'
import Icon from '@/components/icons/Icon.vue'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import { usePortal } from './portal'
const { tr, app, auth, logo, consolePath, docs } = usePortal()
const dark = ref(document.documentElement.classList.contains('dark'))
function toggle() {
  dark.value = document.documentElement.classList.toggle('dark')
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
</script>
<template>
  <header class="portal-nav">
    <router-link to="/home" class="brand"
      ><img :src="logo" alt="" />{{ app.siteName
      }}<span>{{ tr('大模型服务平台', 'Model Platform') }}</span></router-link
    >
    <nav>
      <router-link to="/home">{{ tr('首页', 'Home') }}</router-link>
      <router-link to="/chat">{{ tr('对话', 'Chat') }}</router-link>
      <router-link to="/market">{{ tr('模型市场', 'Models') }}</router-link>
      <router-link to="/pricing">{{ tr('充值与订阅', 'Pricing') }}</router-link>
      <a :href="docs" :class="{ 'router-link-active': $route.path === '/docs/intro' }">{{
        tr('开发者文档', 'Docs')
      }}</a>
      <router-link class="mobile-console" :to="consolePath">{{ tr('控制台', 'Console') }}</router-link>
    </nav>
    <div class="tools">
      <button :aria-label="tr('切换主题', 'Switch theme')" @click="toggle">
        <Icon :name="dark ? 'sun' : 'moon'" size="sm" />
      </button>
      <LocaleSwitcher />
      <router-link class="desk" :to="consolePath">{{ tr('控制台', 'Console') }}</router-link>
      <router-link class="login" :to="auth.isAuthenticated ? '/profile' : '/login'">{{
        auth.isAuthenticated ? auth.user?.email?.[0]?.toUpperCase() : tr('登录', 'Sign in')
      }}</router-link>
    </div>
  </header>
</template>
<style scoped>
.portal-nav,
.tools,
.brand,
nav {
  display: flex;
  align-items: center;
}
.portal-nav {
  position: sticky;
  top: 0;
  z-index: 20;
  justify-content: space-between;
  background: #f8fafd;
  color: #121622;
  padding: 0 2.5%;
  height: 64px;
  font-size: 13px;
}
.brand {
  max-width: 30%;
  overflow-wrap: anywhere;
  gap: 10px;
  font-weight: 700;
  font-size: 19px;
  letter-spacing: -0.5px;
}
.brand img {
  width: 32px;
  height: 32px;
  object-fit: contain;
  border-radius: 8px;
}
.brand span {
  font-size: 14px;
  border-left: 1px solid #8994a94a;
  padding-left: 12px;
  font-weight: 500;
  letter-spacing: 0;
}
nav {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  gap: 32px;
  white-space: nowrap;
}
nav a {
  opacity: 0.68;
  transition: opacity 0.2s;
}
nav a:hover,
nav .router-link-active {
  opacity: 1;
  font-weight: 600;
}
.tools {
  gap: 10px;
}
.tools > button,
.desk,
.login {
  border-radius: 6px;
  padding: 6px 14px;
  font-weight: 500;
}
.tools > button {
  padding: 8px;
  background: #8594b314;
}
.desk {
  border: 1px solid #8391a33d;
}
.login {
  background: #141519;
  color: #fff;
}
.login:hover,
.desk:hover {
  background: #304fff;
  color: #fff;
}
.dark .portal-nav {
  background: #131927;
  color: #f9fafc;
}
.dark .login {
  background: #364ffa;
}
@media (max-width: 1080px) {
  .brand span {
    display: none;
  }
  nav {
    gap: 18px;
  }
}
@media (max-width: 920px) {
  .portal-nav {
    height: auto;
    flex-wrap: wrap;
    padding: 12px 4% 0;
  }
  .tools {
    gap: 4px;
  }
  .desk,
  .login {
    padding: 6px 9px;
  }
  nav {
    position: static;
    transform: none;
    order: 3;
    width: 100%;
    justify-content: center;
    padding: 14px 0;
    gap: min(4vw, 22px);
    flex-wrap: wrap;
    font-size: 12px;
  }
  .brand {
    max-width: 45%;
    font-size: 16px;
    gap: 6px;
  }
  .brand img {
    width: 26px;
    height: 26px;
  }
  .tools :deep(button) {
    padding: 5px;
  }
}
.mobile-console { display: none; }
@media (max-width: 460px) {
  .mobile-console { display: inline; }
  .desk {
    display: none;
  }
}
</style>

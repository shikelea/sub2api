<script setup lang="ts">
import { ref } from 'vue'
import Icon from '@/components/icons/Icon.vue'
import { usePortal } from './portal'
const { tr } = usePortal()
const root = document.documentElement
const dark = ref(root.classList.contains('dark'))
function toggle() {
  dark.value = root.classList.toggle('dark')
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
</script>
<template>
  <button
    class="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/10"
    @click="toggle"
    :aria-label="dark ? tr('浅色模式', 'Light mode') : tr('深色模式', 'Dark mode')"
  >
    <Icon :name="dark ? 'sun' : 'moon'" size="sm" />
  </button>
</template>

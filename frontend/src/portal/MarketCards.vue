<script setup lang="ts">
import { computed } from 'vue'
import type { ModelPlazaGroup, PlazaOfficialPricing } from '@/api/modelPlaza'
import { usePortal } from './portal'
const props = defineProps<{ groups: ModelPlazaGroup[] }>()
const { tr } = usePortal()
const items = computed(() => {
  const map = new Map<
    string,
    { name: string; platform: string; groups: string[]; reference: PlazaOfficialPricing | null }
  >()
  for (const g of props.groups)
    for (const m of g.models) {
      const item = map.get(m.name) ?? {
        name: m.name,
        platform: m.platform || g.platform,
        groups: [] as string[],
        reference: m.official_pricing,
      }
      item.groups.push(g.name)
      map.set(m.name, item)
    }
  return Array.from(map.values())
})
</script>
<template>
  <div class="models">
    <router-link
      v-for="m in items"
      :key="m.name"
      :to="{ path: '/model-plaza', query: { ...$route.query, model: m.name } }"
    >
      <div>
        <span>{{ m.platform.slice(0, 1).toUpperCase() }}</span
        >{{ m.platform }}<b>↗</b>
      </div>
      <h2>{{ m.name }}</h2>
      <p>{{ m.groups.join(' · ') }}</p>
      <p
        v-if="
          m.reference?.input_price != null &&
          m.reference.output_price != null &&
          !m.reference.intervals?.length
        "
        class="mt-3"
      >
        {{ tr('官方参考价（输入 / 输出）', 'Reference (in / out)') }}<br />
        ${{ Number((m.reference.input_price * 1e6).toPrecision(6)) }} / ${{
          Number((m.reference.output_price * 1e6).toPrecision(6))
        }}
        · 1M Token
      </p>
      <small>{{ tr('分组与价格', 'Groups and pricing') }} →</small></router-link
    >
  </div>
</template>
<style scoped>
.models {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
  gap: 16px;
}
.models a {
  padding: 22px;
  border: 1px solid #8590a531;
  background: white;
  border-radius: 16px;
  transition: 0.2s;
  overflow-wrap: anywhere;
}
.dark .models a {
  background: #192232;
}
.models a:hover {
  box-shadow: 0 8px 30px #25359012;
  border-color: #aabaff;
  transform: translateY(-2px);
}
.models div,
.models p {
  font-size: 13px;
  color: #78859e;
}
.models span {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: #ebeeff;
  color: #354aff;
  font-size: 18px;
  font-weight: bold;
  margin-right: 10px;
}
.models b {
  float: right;
}
.models h2 {
  font-size: 19px;
  font-weight: 600;
  margin: 16px 0 8px;
}
.models small {
  display: block;
  margin-top: 24px;
  color: #4569ff;
}
</style>

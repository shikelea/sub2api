<script setup lang="ts">
import MyModelTrend from './MyModelTrend.vue'
import { computed } from 'vue'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import PlazaGroupSection from '@/components/modelPlaza/PlazaGroupSection.vue'
import { useClipboard } from '@/composables/useClipboard'
import { usePortal } from './portal'
const props = defineProps<{ groups: ModelPlazaGroup[]; name: string }>()
const { tr, docs, auth } = usePortal()
const { copyToClipboard } = useClipboard()
const matches = computed(() =>
  props.groups
    .map((g) => ({ ...g, models: g.models.filter((m) => m.name === props.name) }))
    .filter((g) => g.models.length),
)
const related = computed(() =>
  Array.from(
    new Set(
      props.groups
        .filter((g) => matches.value.some((m) => m.id === g.id))
        .flatMap((g) => g.models.map((m) => m.name)),
    ),
  )
    .filter((n) => n !== props.name)
    .slice(0, 8),
)
</script>
<template>
  <article class="detail">
    <router-link :to="{ path: '/model-plaza', query: { ...$route.query, model: undefined } }"
      >← {{ tr('模型市场', 'Models') }}</router-link
    >
    <template v-if="matches.length"
      ><header>
        <h1>{{ name }}</h1>
        <button @click="copyToClipboard(name)">{{ tr('复制模型 ID', 'Copy model ID') }}</button
        ><a :href="docs">{{ tr('接入文档', 'Integration guide') }} ↗</a>
      </header>
      <nav>
        <a href="#groups">{{ tr('分组与价格', 'Groups and pricing') }}</a
        ><a v-if="auth.isAuthenticated && !auth.isSimpleMode" href="#my-trend">{{
          tr('我的调用趋势', 'My usage trend')
        }}</a
        ><a v-if="related.length" href="#related">{{ tr('相关模型', 'Related models') }}</a>
      </nav>
      <div class="strip">
        {{
          tr(
            '不同分组的计费标准可能不同，请按密钥所属分组查看。',
            'Refer to the group associated with your key for pricing.',
          )
        }}
      </div>
      <div id="groups"><PlazaGroupSection v-for="g in matches" :key="g.id" :group="g" /></div>
      <MyModelTrend v-if="auth.isAuthenticated && !auth.isSimpleMode" id="my-trend" :model="name" />
      <section v-if="related.length" id="related">
        <h2>{{ tr('相关模型', 'Related models') }}</h2>
        <router-link
          v-for="id in related"
          :key="id"
          :to="{ path: '/model-plaza', query: { ...$route.query, model: id } }"
          >{{ id }} ↗</router-link
        >
      </section></template
    >
    <p v-else class="py-12">{{ tr('当前没有可查看的分组。', 'No groups available.') }}</p>
  </article>
</template>
<style scoped>
#groups,
#my-trend,
#related {
  scroll-margin-top: 130px;
}
.detail {
  font-size: 14px;
  overflow-wrap: anywhere;
}
.detail > a {
  color: #7a89a4;
}
header,
nav,
.detail > section#related {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin: 26px 0;
}
h1 {
  font-size: 25px;
  font-weight: 600;
  flex: 1 1 340px;
}
header a,
button,
section a {
  background: #8899bb19;
  border-radius: 8px;
  padding: 9px 16px;
}
header a {
  background: #17191f;
  color: white;
}
nav {
  gap: 30px;
  margin-bottom: 0;
}
nav a {
  padding: 14px 0;
  border-bottom: 2px solid transparent;
}
nav a:first-child,
nav a:hover {
  border-color: currentColor;
}
.strip {
  background: #758bfa17;
  padding: 17px 20px;
  margin-bottom: 26px;
}
#groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 22px;
}
h2 {
  font-size: 18px;
  font-weight: 600;
  width: 100%;
}
section a:hover {
  color: #4265ff;
}
</style>

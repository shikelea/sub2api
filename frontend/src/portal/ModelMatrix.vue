<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getModelPlaza, type ModelPlazaGroup } from '@/api/modelPlaza'
import { usePortal } from './portal'
const { tr } = usePortal()
const groups = ref<ModelPlazaGroup[]>([])
onMounted(async () => {
  try {
    groups.value = (await getModelPlaza()).groups.filter((g) => g.models.length).slice(0, 6)
  } catch {
    groups.value = []
  }
})
</script>
<template>
  <section v-if="groups.length" class="matrix">
    <h2>
      {{ tr('可用模型分组', 'Available model groups')
      }}<router-link to="/model-plaza">{{ tr('全部模型', 'All models') }} →</router-link>
    </h2>
    <div>
      <article v-for="group in groups" :key="group.id">
        <b>{{ group.name }}</b
        ><router-link
          v-for="model in group.models.slice(0, 4)"
          :key="model.name"
          :to="{ path: '/model-plaza', query: { model: model.name } }"
          >{{ model.name }} ↗</router-link
        >
      </article>
    </div>
  </section>
</template>
<style scoped>
.matrix {
  text-align: left;
  border: 1px solid #8091ab38;
  border-radius: 18px;
  padding: 26px;
  margin: 55px auto;
  max-width: 1200px;
}
.matrix h2 {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 10px;
  font-weight: 600;
  margin-bottom: 18px;
}
.matrix h2 a {
  font-size: 13px;
  color: #4261fc;
}
.matrix div {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 14px;
}
.matrix article {
  padding: 15px;
  border-radius: 12px;
  background: #7788ad0c;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.matrix article a {
  display: block;
  padding: 9px;
  margin-top: 10px;
  border: 1px solid #8a93ab22;
  border-radius: 8px;
}
.matrix article a:hover {
  color: #4163fe;
}
</style>

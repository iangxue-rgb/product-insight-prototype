<script setup lang="ts">
import { useRouter } from 'vue-router'
defineProps<{ code: string; title: string; description: string }>()
const router = useRouter()
</script>
<template>
  <main class="result">
    <div>
      <span>{{ code }}</span>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
      <ElButton type="primary" @click="router.push('/')">返回工作台</ElButton>
    </div>
  </main>
</template>
<style scoped>
.result {
  display: grid;
  min-height: 100vh;
  padding: 24px;
  text-align: center;
  place-items: center;
  background: var(--surface-page);
}

.result span {
  color: var(--brand-primary);
  font-size: 88px;
  font-weight: 850;
  letter-spacing: -0.08em;
}

.result h1 {
  margin: 4px 0 8px;
}

.result p {
  margin: 0 0 24px;
  color: var(--text-secondary);
}
</style>

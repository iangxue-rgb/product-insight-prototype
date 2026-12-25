<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ columns?: string }>(), {
  columns: 'minmax(240px, 1fr) 160px auto',
})
const barStyle = computed(() => ({ '--filter-columns': props.columns }))
</script>

<template>
  <section class="filter-bar panel" :style="barStyle">
    <slot />
  </section>
</template>

<style scoped>
.filter-bar {
  display: grid;
  align-items: center;
  padding: 14px;
  grid-template-columns: var(--filter-columns);
  gap: 10px;
}

@media (width <= 720px) {
  .filter-bar {
    grid-template-columns: 1fr;
  }
}
</style>

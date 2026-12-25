<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    columns?: string
    gap?: string
    padding?: string
    margin?: string
    borderBottom?: boolean
  }>(),
  {
    columns: 'repeat(4, minmax(0, 1fr))',
    gap: '10px',
    padding: '0',
    margin: '0',
    borderBottom: false,
  },
)

const gridStyle = computed(() => ({
  '--summary-columns': props.columns,
  '--summary-gap': props.gap,
  '--summary-padding': props.padding,
  '--summary-margin': props.margin,
}))
</script>

<template>
  <section class="summary-grid" :class="{ 'has-border-bottom': borderBottom }" :style="gridStyle">
    <slot />
  </section>
</template>

<style scoped>
.summary-grid {
  display: grid;
  margin: var(--summary-margin);
  padding: var(--summary-padding);
  grid-template-columns: var(--summary-columns);
  gap: var(--summary-gap);
}

.summary-grid.has-border-bottom {
  border-bottom: 1px solid var(--border-subtle);
}

@media (width <= 980px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (width <= 640px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    asideWidth?: string
    gap?: string
    topGap?: string
  }>(),
  {
    asideWidth: 'minmax(300px, 360px)',
    gap: '14px',
    topGap: '16px',
  },
)

const layoutStyle = computed(() => ({
  '--workbench-aside-width': props.asideWidth,
  '--workbench-gap': props.gap,
  '--workbench-top-gap': props.topGap,
}))
</script>

<template>
  <section class="workbench-layout" :style="layoutStyle">
    <slot name="aside" />
    <slot />
  </section>
</template>

<style scoped>
.workbench-layout {
  display: grid;
  min-width: 0;
  margin-top: var(--workbench-top-gap);
  grid-template-columns: var(--workbench-aside-width) minmax(0, 1fr);
  gap: var(--workbench-gap);
}

.workbench-layout :deep(> *) {
  min-width: 0;
}

@media (width <= 980px) {
  .workbench-layout {
    grid-template-columns: 1fr;
  }
}
</style>

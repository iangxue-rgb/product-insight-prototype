<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    value?: string | number
    variant?: 'soft' | 'panel'
    minHeight?: string
    padding?: string
  }>(),
  {
    value: '',
    variant: 'soft',
    minHeight: '74px',
    padding: '12px',
  },
)

const itemStyle = computed(() => ({
  '--summary-item-min-height': props.minHeight,
  '--summary-item-padding': props.padding,
}))
</script>

<template>
  <article class="summary-item" :class="`is-${variant}`" :style="itemStyle">
    <span>{{ label }}</span>
    <strong
      ><slot>{{ value }}</slot></strong
    >
  </article>
</template>

<style scoped>
.summary-item {
  display: flex;
  min-height: var(--summary-item-min-height);
  flex-direction: column;
  justify-content: center;
  padding: var(--summary-item-padding);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  gap: 6px;
}

.summary-item.is-soft {
  background: var(--surface-soft);
}

.summary-item.is-panel {
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
  backdrop-filter: blur(18px);
  gap: 8px;
}

.summary-item span {
  color: var(--text-tertiary);
  font-size: 12px;
}

.summary-item strong {
  color: var(--text-primary);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}
</style>

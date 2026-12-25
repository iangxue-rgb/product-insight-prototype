<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string | number
    eyebrow?: string
    padding?: string
    borderBottom?: boolean
    align?: 'center' | 'start'
  }>(),
  {
    description: '',
    eyebrow: '',
    padding: '16px',
    borderBottom: true,
    align: 'center',
  },
)

const headerStyle = computed(() => ({ '--panel-header-padding': props.padding }))
</script>

<template>
  <header class="panel-header" :class="[`is-${align}`, { 'has-border-bottom': borderBottom }]" :style="headerStyle">
    <div class="panel-header-copy">
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h2>{{ title }}</h2>
      <p v-if="description" class="description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="panel-header-actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.panel-header {
  display: flex;
  justify-content: space-between;
  padding: var(--panel-header-padding);
  gap: 14px;
}

.panel-header.is-center {
  align-items: center;
}

.panel-header.is-start {
  align-items: flex-start;
}

.panel-header.has-border-bottom {
  border-bottom: 1px solid var(--border-subtle);
}

.panel-header-copy {
  min-width: 0;
}

.panel-header h2,
.panel-header p {
  margin: 0;
}

.panel-header h2 {
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
}

.eyebrow {
  margin-bottom: 5px;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
}

.description {
  margin-top: 5px;
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.55;
}

.panel-header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

@media (width <= 720px) {
  .panel-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .panel-header-actions {
    justify-content: flex-start;
  }
}
</style>

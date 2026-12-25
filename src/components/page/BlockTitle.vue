<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string | number
    marginTop?: string
    marginBottom?: string
    padded?: boolean
    borderBottom?: boolean
  }>(),
  {
    description: '',
    marginTop: '0',
    marginBottom: '12px',
    padded: false,
    borderBottom: false,
  },
)

const titleStyle = computed(() => ({
  '--block-title-margin-top': props.marginTop,
  '--block-title-margin-bottom': props.marginBottom,
}))
</script>

<template>
  <div class="block-title" :class="{ 'is-padded': padded, 'has-border-bottom': borderBottom }" :style="titleStyle">
    <div>
      <strong>{{ title }}</strong>
      <span v-if="description">{{ description }}</span>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.block-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: var(--block-title-margin-top) 0 var(--block-title-margin-bottom);
  gap: 12px;
}

.block-title.is-padded {
  margin-bottom: 0;
  padding: 12px 14px;
}

.block-title.has-border-bottom {
  border-bottom: 1px solid var(--border-subtle);
}

.block-title > div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.block-title strong,
.block-title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.block-title span {
  color: var(--text-tertiary);
  font-size: 12px;
}
</style>

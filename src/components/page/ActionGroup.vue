<script setup lang="ts">
withDefaults(
  defineProps<{
    align?: 'start' | 'center' | 'end'
    wrap?: boolean
  }>(),
  {
    align: 'end',
    wrap: true,
  },
)
</script>

<template>
  <div class="action-group" :class="[`is-${align}`, { 'is-wrap': wrap }]">
    <slot />
  </div>
</template>

<style scoped>
.action-group {
  display: flex;
  align-items: center;
  white-space: nowrap;
  gap: 8px;
}

.action-group.is-start {
  justify-content: flex-start;
}

.action-group.is-center {
  justify-content: center;
}

.action-group.is-end {
  justify-content: flex-end;
}

.action-group.is-wrap {
  flex-wrap: wrap;
  white-space: normal;
}
</style>

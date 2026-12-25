<script setup lang="ts">
withDefaults(defineProps<{ align?: 'start' | 'center' | 'end'; wrap?: boolean }>(), {
  align: 'center',
  wrap: false,
})
</script>

<template>
  <div class="row-actions" :class="[`is-${align}`, { 'is-wrap': wrap }]">
    <slot />
  </div>
</template>

<style scoped>
.row-actions {
  display: flex;
  align-items: center;
  white-space: nowrap;
  gap: 8px;
}

.row-actions.is-start {
  justify-content: flex-start;
}

.row-actions.is-center {
  justify-content: center;
}

.row-actions.is-end {
  justify-content: flex-end;
}

.row-actions.is-wrap {
  flex-wrap: wrap;
  white-space: normal;
}

.row-actions :deep(.el-button) {
  margin-left: 0;
}
</style>

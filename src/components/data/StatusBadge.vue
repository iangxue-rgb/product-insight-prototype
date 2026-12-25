<script setup lang="ts">
const props = defineProps<{ status: 'running' | 'scheduled' | 'paused' | 'ended' }>()
const labels = { running: '进行中', scheduled: '待开始', paused: '已暂停', ended: '已结束' }
</script>
<template>
  <span class="status" :class="`is-${props.status}`"><i />{{ labels[props.status] }}</span>
</template>
<style scoped>
.status {
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 999px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 650;
  background: var(--surface-soft);
  gap: 6px;
}

.status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentcolor;
}

.is-running {
  color: #14845d;
  background: rgb(20 132 93 / 10%);
}

.is-scheduled {
  color: #4f52c9;
  background: rgb(79 82 201 / 10%);
}

.is-paused {
  color: #b26a00;
  background: rgb(178 106 0 / 10%);
}

.is-ended {
  color: var(--text-tertiary);
}
</style>

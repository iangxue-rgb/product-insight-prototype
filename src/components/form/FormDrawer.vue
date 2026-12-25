<script setup lang="ts">
const visible = defineModel<boolean>({ required: true })
defineProps<{ title: string; saving?: boolean }>()
defineEmits<{ submit: [] }>()
</script>
<template>
  <ElDrawer v-model="visible" :title="title" size="min(520px, 94vw)" destroy-on-close>
    <div class="drawer-content"><slot /></div>
    <template #footer
      ><ElButton @click="visible = false">取消</ElButton
      ><ElButton type="primary" :loading="saving" @click="$emit('submit')">保存变更</ElButton></template
    >
  </ElDrawer>
</template>
<style scoped>
.drawer-content {
  padding: 4px;
}
</style>

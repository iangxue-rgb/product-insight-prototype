<script setup lang="ts">
import { useAttrs } from 'vue'
import { useAuthStore } from '@/stores/auth'
defineOptions({ inheritAttrs: false })
const props = defineProps<{ permission: string }>()
const attrs = useAttrs()
const auth = useAuthStore()
</script>
<template>
  <ElButton v-if="auth.can(props.permission)" v-bind="attrs"><slot /></ElButton>
</template>

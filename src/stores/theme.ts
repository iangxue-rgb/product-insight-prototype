import { useDark, useToggle } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const prefix = import.meta.env.VITE_STORAGE_PREFIX ?? 'admin'
  const isDark = useDark({ storageKey: `${prefix}-color-scheme` })
  const toggleDark = useToggle(isDark)
  const label = computed(() => (isDark.value ? '切换亮色模式' : '切换暗色模式'))
  return { isDark, label, toggleDark }
})

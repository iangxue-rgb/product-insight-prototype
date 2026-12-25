import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { isNotifiedError } from '@/services/http'
import { settingsApi } from '@/services/settings-api'
import type { SystemSettingItem } from '@/types/settings'

export const useSystemSettingsStore = defineStore('system-settings', () => {
  const items = ref<SystemSettingItem[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const settingsMap = computed(() => new Map(items.value.map((item) => [item.settingKey, item])))

  async function loadRuntime(): Promise<void> {
    loading.value = true
    try {
      const data = await settingsApi.getRuntimeSettings()
      items.value = data.settings ?? []
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  async function loadAdmin(): Promise<void> {
    loading.value = true
    try {
      const data = await settingsApi.getAdminSettings()
      items.value = data.settings ?? []
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  async function ensureRuntimeLoaded(): Promise<void> {
    if (loaded.value || loading.value) return
    try {
      await loadRuntime()
    } catch (error) {
      if (!isNotifiedError(error)) console.warn('system settings load failed', error)
      loaded.value = true
    }
  }

  async function save(settings: Array<{ settingKey: string; settingValue: string | number | boolean }>): Promise<void> {
    await settingsApi.saveSettings(settings)
    await loadAdmin()
  }

  function getString(key: string, fallback = ''): string {
    const value = settingsMap.value.get(key)?.settingValue
    return value == null || value === '' ? fallback : value
  }

  function getBoolean(key: string, fallback = false): boolean {
    const value = settingsMap.value.get(key)?.settingValue
    if (value == null || value === '') return fallback
    return value === 'true' || value === '1'
  }

  function getNumber(key: string, fallback: number): number {
    const value = Number(settingsMap.value.get(key)?.settingValue)
    return Number.isFinite(value) ? value : fallback
  }

  return {
    items,
    loading,
    loaded,
    loadRuntime,
    loadAdmin,
    ensureRuntimeLoaded,
    save,
    getString,
    getBoolean,
    getNumber,
  }
})
